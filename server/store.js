import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

function seed() {
  const masters = [{ id: 'm1', name: 'Анна' }, { id: 'm2', name: 'Игорь' }];
  const services = [
    { id: 's1', name: 'Чистка пальто', price: 1500, durationMin: 60 },
    { id: 's2', name: 'Чистка ковра', price: 2500, durationMin: 60 },
    { id: 's3', name: 'Чистка костюма', price: 1200, durationMin: 60 },
  ];
  const slots = [];
  for (let d = 1; d <= 7; d++)
    for (const m of masters)
      for (let h = 10; h < 18; h++) {
        const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, 0, 0, 0);
        slots.push({ id: randomUUID(), masterId: m.id, start: t.toISOString() });
      }
  return { clients: [], services, masters, slots, bookings: [] };
}

export function createStore(file) {
  let db;
  if (file && fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, 'utf8'));
  else db = seed();
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(db, null, 2));
  };
  save();
  return { db, save };
}