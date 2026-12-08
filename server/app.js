import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const bookingSchema = z.object({
  name: z.string().trim().min(2, 'Имя от 2 символов').max(60),
  phone: z.string().transform(s => s.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^\+?\d{10,15}$/, 'Некорректный телефон')),
  serviceId: z.string().min(1),
  slotId: z.string().min(1),
});
const serviceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  price: z.number().int().positive(),
  durationMin: z.number().int().min(10).max(480),
});
const slotSchema = z.object({
  masterId: z.string().min(1),
  start: z.string().datetime(),
});

class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}

export function createApp(store, adminToken = process.env.ADMIN_TOKEN || 'admin123', staticDir = null) {
  const { db, save } = store;
  const app = express();
  app.use(cors());
  app.use(express.json());

  const parse = (schema, body) => {
    const r = schema.safeParse(body);
    if (!r.success) throw new HttpError(400, 'Ошибка валидации',
      r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`));
    return r.data;
  };
  const isBusy = id => db.bookings.some(b => b.slotId === id && b.status === 'active');
  const admin = (req, _res, next) =>
    req.header('x-admin-token') === adminToken ? next() : next(new HttpError(401, 'Нет доступа'));
  const view = b => ({
    ...b,
    client: db.clients.find(c => c.id === b.clientId),
    service: db.services.find(s => s.id === b.serviceId),
    slot: db.slots.find(s => s.id === b.slotId),
  });

  app.get('/api/services', (_q, res) => res.json(db.services));
  app.get('/api/masters', (_q, res) => res.json(db.masters));

  app.get('/api/slots', (req, res) => {
    const { date, masterId } = req.query;
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'date в формате YYYY-MM-DD');
    const list = db.slots
      .filter(s => (!masterId || s.masterId === masterId))
      .filter(s => !date || s.start.slice(0, 10) === date || new Date(s.start).toLocaleDateString('sv') === date)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map(s => ({ ...s, busy: isBusy(s.id) }));
    res.json(list);
  });

  app.post('/api/bookings', (req, res) => {
    const d = parse(bookingSchema, req.body);
    if (!db.services.some(s => s.id === d.serviceId)) throw new HttpError(404, 'Услуга не найдена');
    const slot = db.slots.find(s => s.id === d.slotId);
    if (!slot) throw new HttpError(404, 'Слот не найден');
    if (new Date(slot.start) < new Date()) throw new HttpError(400, 'Слот в прошлом');
    if (isBusy(slot.id)) throw new HttpError(409, 'Слот уже занят');
    let client = db.clients.find(c => c.phone === d.phone);
    if (!client) { client = { id: randomUUID(), name: d.name, phone: d.phone }; db.clients.push(client); }
    const booking = { id: randomUUID(), clientId: client.id, serviceId: d.serviceId,
      slotId: slot.id, status: 'active', createdAt: new Date().toISOString() };
    db.bookings.push(booking);
    save();
    res.status(201).json(view(booking));
  });

  app.get('/api/bookings', (req, res) => {
    const phone = String(req.query.phone || '').replace(/[\s()-]/g, '');
    if (!/^\+?\d{10,15}$/.test(phone)) throw new HttpError(400, 'Некорректный телефон');
    const c = db.clients.find(x => x.phone === phone);
    res.json(c ? db.bookings.filter(b => b.clientId === c.id).map(view) : []);
  });

  const cancel = (req, res) => {
    const b = db.bookings.find(x => x.id === req.params.id);
    if (!b) throw new HttpError(404, 'Запись не найдена');
    if (b.status === 'cancelled') throw new HttpError(409, 'Запись уже отменена');
    b.status = 'cancelled'; save();
    res.json(view(b));
  };
  app.post('/api/bookings/:id/cancel', cancel);

  app.get('/api/admin/bookings', admin, (_q, res) => res.json(db.bookings.map(view)));
  app.post('/api/admin/bookings/:id/cancel', admin, cancel);
  app.post('/api/admin/services', admin, (req, res) => {
    const s = { id: randomUUID(), ...parse(serviceSchema, req.body) };
    db.services.push(s); save(); res.status(201).json(s);
  });
  app.post('/api/admin/slots', admin, (req, res) => {
    const d = parse(slotSchema, req.body);
    if (!db.masters.some(m => m.id === d.masterId)) throw new HttpError(404, 'Специалист не найден');
    const t = new Date(d.start).toISOString();
    if (db.slots.some(s => s.masterId === d.masterId && s.start === t))
      throw new HttpError(409, 'Такой слот уже существует');
    const s = { id: randomUUID(), masterId: d.masterId, start: t };
    db.slots.push(s); save(); res.status(201).json(s);
  });

    app.get('/api/health', (_q, res) => res.json({ ok: true }));

    if (staticDir && fs.existsSync(staticDir)) {
        app.use(express.static(staticDir));
        app.use((req, res, next) =>
            req.method === 'GET' && !req.path.startsWith('/api')
                ? res.sendFile(path.join(staticDir, 'index.html'))
                : next());
    }

  app.use((_q, _s, next) => next(new HttpError(404, 'Маршрут не найден')));
  app.use((err, _q, res, _n) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON' });
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Внутренняя ошибка' : err.message, details: err.details });
  });
  return app;
}