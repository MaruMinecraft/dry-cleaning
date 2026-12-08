import { useEffect, useState, type FormEvent } from 'react';
import { api, type Service, type Master, type Slot, type Booking } from './api';

const fmtTime = (s: string) => new Date(s).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const fmtDay = (s: string) => new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', weekday: 'short' });
const fmtFull = (s: string) => `${fmtDay(s)}, ${fmtTime(s)}`;

export default function BookingPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [masterId, setMasterId] = useState('');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotId, setSlotId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [mine, setMine] = useState<Booking[]>([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    api<Service[]>('/api/services').then(setServices).catch(e => setErr(e.message));
    api<Master[]>('/api/masters').then(setMasters).catch(e => setErr(e.message));
  }, []);

  const loadSlots = () => {
    const q = new URLSearchParams();
    if (date) q.set('date', date);
    if (masterId) q.set('masterId', masterId);
    api<Slot[]>('/api/slots?' + q).then(setSlots).catch(e => setErr(e.message));
  };
  useEffect(loadSlots, [date, masterId]);

  const loadMine = () => {
    setErr('');
    api<Booking[]>('/api/bookings?phone=' + encodeURIComponent(phone))
      .then(r => { setMine(r); setSearched(true); })
      .catch(e => setErr(e.message));
  };

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(''); setMsg('');
    if (!serviceId) return setErr('Выберите услугу');
    if (!slotId) return setErr('Выберите время');
    try {
      await api('/api/bookings', { method: 'POST', body: JSON.stringify({ name, phone, serviceId, slotId }) });
      setMsg('Запись создана! Ждём вас в химчистке.');
      setSlotId(''); loadSlots(); loadMine();
    } catch (e) { setErr((e as Error).message); loadSlots(); }
  }

  async function cancel(id: string) {
    setErr('');
    try { await api(`/api/bookings/${id}/cancel`, { method: 'POST' }); loadMine(); loadSlots(); }
    catch (e) { setErr((e as Error).message); }
  }

  const masterName = (id: string) => masters.find(m => m.id === id)?.name ?? '';

  return (
    <div className="layout">
      <form onSubmit={submit}>
        <section className="card">
          <h2><span className="step">1</span> Выберите услугу</h2>
          <div className="services">
            {services.map(s => (
              <button type="button" key={s.id}
                className={`service ${serviceId === s.id ? 'selected' : ''}`}
                onClick={() => setServiceId(s.id)}>
                <b>{s.name}</b>
                <span>{s.price} ₽ · {s.durationMin} мин</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2><span className="step">2</span> Специалист и дата</h2>
          <div className="row">
            <div>
              <label>Специалист</label>
              <select value={masterId} onChange={e => setMasterId(e.target.value)}>
                <option value="">Любой</option>
                {masters.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label>Дата</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
          </div>
        </section>

        <section className="card">
          <h2><span className="step">3</span> Свободное время</h2>
          {slots.length === 0 && <div className="empty">Нет слотов по выбранным условиям</div>}
          <div className="slots">
            {slots.map(s => (
              <button type="button" key={s.id} disabled={s.busy}
                className={`slot ${slotId === s.id ? 'selected' : ''}`}
                onClick={() => setSlotId(s.id)}>
                {fmtTime(s.start)}
                <small>{fmtDay(s.start)} · {masterName(s.masterId)}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h2><span className="step">4</span> Ваши данные</h2>
          <div className="row">
            <div className="field">
              <label>Имя</label>
              <input value={name} onChange={e => setName(e.target.value)} required minLength={2} placeholder="Иван" />
            </div>
            <div className="field">
              <label>Телефон</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} required placeholder="+31612345678" />
            </div>
          </div>
          <button className="btn block">Записаться</button>
          {msg && <div className="alert success">{msg}</div>}
          {err && <div className="alert error">{err}</div>}
        </section>
      </form>

      <aside className="card">
        <h2>📋 Мои записи</h2>
        <p style={{ color: 'var(--muted)', fontSize: '.9rem', marginTop: 0 }}>
          Введите телефон в форме и нажмите кнопку.
        </p>
        <button type="button" className="btn ghost block" onClick={loadMine}>Показать мои записи</button>
        <div style={{ marginTop: 14 }}>
          {searched && mine.length === 0 && <div className="empty">Записей пока нет</div>}
          {mine.map(b => (
            <div className="booking-item" key={b.id}>
              <div className="top">
                <b>{b.service.name}</b>
                <span className={`badge ${b.status}`}>{b.status === 'active' ? 'Активна' : 'Отменена'}</span>
              </div>
              <div className="meta">{fmtFull(b.slot.start)}</div>
              {b.status === 'active' && (
                <button type="button" className="btn danger" onClick={() => cancel(b.id)}>Отменить</button>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}