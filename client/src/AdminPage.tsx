import { useState, type FormEvent } from 'react';
import { api, type Booking, type Master } from './api';

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [logged, setLogged] = useState(false);
  const [list, setList] = useState<Booking[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [svc, setSvc] = useState({ name: '', price: 1000, durationMin: 60 });
  const [slot, setSlot] = useState({ masterId: 'm1', start: '' });

  const load = async (t = token) => {
    setErr('');
    try {
      setList(await api<Booking[]>('/api/admin/bookings', { admin: t }));
      setMasters(await api<Master[]>('/api/masters'));
      setLogged(true);
    } catch (e) { setLogged(false); setErr((e as Error).message); }
  };

  const cancel = async (id: string) => {
    try { await api(`/api/admin/bookings/${id}/cancel`, { method: 'POST', admin: token }); load(); }
    catch (e) { setErr((e as Error).message); }
  };

  const addService = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setOk('');
    try {
      await api('/api/admin/services', { method: 'POST', admin: token, body: JSON.stringify(svc) });
      setOk('Услуга добавлена'); setSvc({ name: '', price: 1000, durationMin: 60 });
    } catch (e) { setErr((e as Error).message); }
  };

  const addSlot = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setOk('');
    try {
      await api('/api/admin/slots', { method: 'POST', admin: token,
        body: JSON.stringify({ ...slot, start: new Date(slot.start).toISOString() }) });
      setOk('Слот добавлен');
    } catch (e) { setErr((e as Error).message); }
  };

  const active = list.filter(b => b.status === 'active').length;

  if (!logged) {
    return (
      <section className="card" style={{ maxWidth: 420, margin: '0 auto' }}>
        <h2>🔐 Вход администратора</h2>
        <div className="field">
          <label>Токен доступа</label>
          <input type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="admin123" />
        </div>
        <button className="btn block" onClick={() => load()}>Войти</button>
        {err && <div className="alert error">{err}</div>}
      </section>
    );
  }

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{list.length}</b><span>всего записей</span></div>
        <div className="stat"><b>{active}</b><span>активных</span></div>
        <div className="stat"><b>{list.length - active}</b><span>отменённых</span></div>
      </div>

      {err && <div className="alert error" style={{ marginBottom: 16 }}>{err}</div>}
      {ok && <div className="alert success" style={{ marginBottom: 16 }}>{ok}</div>}

      <section className="card">
        <h2>📅 Все записи <button className="btn ghost" style={{ marginLeft: 'auto' }} onClick={() => load()}>Обновить</button></h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Клиент</th><th>Телефон</th><th>Услуга</th><th>Время</th><th>Статус</th><th /></tr>
            </thead>
            <tbody>
              {list.map(b => (
                <tr key={b.id}>
                  <td>{b.client.name}</td>
                  <td>{b.client.phone}</td>
                  <td>{b.service.name}</td>
                  <td>{new Date(b.slot.start).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td><span className={`badge ${b.status}`}>{b.status === 'active' ? 'Активна' : 'Отменена'}</span></td>
                  <td>{b.status === 'active' && <button className="btn danger" onClick={() => cancel(b.id)}>Отменить</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && <div className="empty">Записей пока нет</div>}
        </div>
      </section>

      <div className="row">
        <section className="card">
          <h2>➕ Новая услуга</h2>
          <form onSubmit={addService}>
            <div className="field"><label>Название</label>
              <input value={svc.name} onChange={e => setSvc({ ...svc, name: e.target.value })} required /></div>
            <div className="row">
              <div className="field"><label>Цена, ₽</label>
                <input type="number" value={svc.price} onChange={e => setSvc({ ...svc, price: +e.target.value })} /></div>
              <div className="field"><label>Длительность, мин</label>
                <input type="number" value={svc.durationMin} onChange={e => setSvc({ ...svc, durationMin: +e.target.value })} /></div>
            </div>
            <button className="btn block">Добавить услугу</button>
          </form>
        </section>

        <section className="card">
          <h2>🕒 Новый слот</h2>
          <form onSubmit={addSlot}>
            <div className="field"><label>Специалист</label>
              <select value={slot.masterId} onChange={e => setSlot({ ...slot, masterId: e.target.value })}>
                {masters.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select></div>
            <div className="field"><label>Дата и время</label>
              <input type="datetime-local" required value={slot.start}
                onChange={e => setSlot({ ...slot, start: e.target.value })} /></div>
            <button className="btn block">Добавить слот</button>
          </form>
        </section>
      </div>
    </>
  );
}