import { useState, type FormEvent } from 'react';
import { api, type Booking, type Master } from './api';

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [list, setList] = useState<Booking[]>([]);
  const [err, setErr] = useState('');
  const [svc, setSvc] = useState({ name: '', price: 1000, durationMin: 60 });
  const [slot, setSlot] = useState({ masterId: 'm1', start: '' });
  const [masters, setMasters] = useState<Master[]>([]);

  const load = async () => {
    setErr('');
    try {
      setList(await api<Booking[]>('/api/admin/bookings', { admin: token }));
      setMasters(await api<Master[]>('/api/masters'));
    } catch (e) { setErr((e as Error).message); }
  };
  const cancel = async (id: string) => {
    try { await api(`/api/admin/bookings/${id}/cancel`, { method: 'POST', admin: token }); load(); }
    catch (e) { setErr((e as Error).message); }
  };
  const addService = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api('/api/admin/services', { method: 'POST', admin: token, body: JSON.stringify(svc) }); alert('Услуга добавлена'); }
    catch (e) { setErr((e as Error).message); }
  };
  const addSlot = async (e: FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api('/api/admin/slots', { method: 'POST', admin: token,
        body: JSON.stringify({ ...slot, start: new Date(slot.start).toISOString() }) });
      alert('Слот добавлен');
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <input type="password" placeholder="Токен админа" value={token} onChange={e => setToken(e.target.value)} />
      <button onClick={load}>Войти / обновить</button>
      {err && <p style={{ color: 'crimson' }}>{err}</p>}
      <table border={1} cellPadding={4}>
        <thead><tr><th>Клиент</th><th>Телефон</th><th>Услуга</th><th>Время</th><th>Статус</th><th /></tr></thead>
        <tbody>{list.map(b => (
          <tr key={b.id}><td>{b.client.name}</td><td>{b.client.phone}</td><td>{b.service.name}</td>
            <td>{new Date(b.slot.start).toLocaleString('ru-RU')}</td><td>{b.status}</td>
            <td>{b.status === 'active' && <button onClick={() => cancel(b.id)}>Отменить</button>}</td></tr>
        ))}</tbody>
      </table>
      <form onSubmit={addService} style={{ display: 'flex', gap: 6 }}>
        <input placeholder="Название" value={svc.name} onChange={e => setSvc({ ...svc, name: e.target.value })} />
        <input type="number" value={svc.price} onChange={e => setSvc({ ...svc, price: +e.target.value })} />
        <input type="number" value={svc.durationMin} onChange={e => setSvc({ ...svc, durationMin: +e.target.value })} />
        <button>+ Услуга</button>
      </form>
      <form onSubmit={addSlot} style={{ display: 'flex', gap: 6 }}>
        <select value={slot.masterId} onChange={e => setSlot({ ...slot, masterId: e.target.value })}>
          {(masters.length ? masters : [{ id: 'm1', name: 'Анна' }]).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input type="datetime-local" required value={slot.start} onChange={e => setSlot({ ...slot, start: e.target.value })} />
        <button>+ Слот</button>
      </form>
    </div>
  );
}