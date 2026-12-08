import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { createStore } from '../store.js';

const store = createStore(null);
const server = createApp(store, 'tok').listen(0);
const base = `http://localhost:${server.address().port}`;
const api = (p, o = {}) => fetch(base + p, {
  ...o, headers: { 'content-type': 'application/json', ...o.headers },
  body: o.body && JSON.stringify(o.body) });
const free = () => store.db.slots.find(s => !store.db.bookings.some(b => b.slotId === s.id && b.status === 'active'));
const valid = () => ({ name: 'Иван', phone: '+31 612 345 678', serviceId: 's1', slotId: free().id });
test.after(() => server.close());

test('T1 список услуг', async () => {
  const r = await api('/api/services'); assert.equal(r.status, 200);
  assert.ok((await r.json()).length >= 3);
});
test('T2 создание записи', async () => {
  const r = await api('/api/bookings', { method: 'POST', body: valid() });
  assert.equal(r.status, 201); assert.equal((await r.json()).status, 'active');
});
test('T3 двойная запись -> 409', async () => {
  const body = valid(); await api('/api/bookings', { method: 'POST', body });
  const r = await api('/api/bookings', { method: 'POST', body }); assert.equal(r.status, 409);
});
test('T4 пустое имя -> 400', async () => {
  const r = await api('/api/bookings', { method: 'POST', body: { ...valid(), name: '' } });
  assert.equal(r.status, 400);
});
test('T5 телефон с буквами -> 400', async () => {
  const r = await api('/api/bookings', { method: 'POST', body: { ...valid(), phone: 'abc' } });
  assert.equal(r.status, 400);
});
test('T6 несуществующая услуга -> 404', async () => {
  const r = await api('/api/bookings', { method: 'POST', body: { ...valid(), serviceId: 'x' } });
  assert.equal(r.status, 404);
});
test('T7 отмена освобождает слот', async () => {
  const body = valid();
  const b = await (await api('/api/bookings', { method: 'POST', body })).json();
  assert.equal((await api(`/api/bookings/${b.id}/cancel`, { method: 'POST' })).status, 200);
  assert.equal((await api('/api/bookings', { method: 'POST', body })).status, 201);
});
test('T8 повторная отмена -> 409', async () => {
  const b = await (await api('/api/bookings', { method: 'POST', body: valid() })).json();
  await api(`/api/bookings/${b.id}/cancel`, { method: 'POST' });
  assert.equal((await api(`/api/bookings/${b.id}/cancel`, { method: 'POST' })).status, 409);
});
test('T9 админ без токена -> 401, с токеном -> 200', async () => {
  assert.equal((await api('/api/admin/bookings')).status, 401);
  assert.equal((await api('/api/admin/bookings', { headers: { 'x-admin-token': 'tok' } })).status, 200);
});
test('T10 слот в прошлом -> 400, битый JSON -> 400', async () => {
  const past = { id: 'past', masterId: 'm1', start: new Date(Date.now() - 864e5).toISOString() };
  store.db.slots.push(past);
  const r = await api('/api/bookings', { method: 'POST', body: { ...valid(), slotId: 'past' } });
  assert.equal(r.status, 400);
  const bad = await fetch(base + '/api/bookings', { method: 'POST',
    headers: { 'content-type': 'application/json' }, body: '{oops' });
  assert.equal(bad.status, 400);
});