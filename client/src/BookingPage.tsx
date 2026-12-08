import { useEffect, useState, type FormEvent } from 'react';
import { api, type Service, type Master, type Slot, type Booking } from './api';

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

  const loadMine = () =>
    api<Booking[]>('/api/bookings?phone=' + encodeURIComponent(phone))
      .then(setMine).catch(e => setErr(e.message));

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(''); setMsg('');
    if (!serviceId || !slotId) return setErr('Выберите услугу и время');
    try {
      await api('/api/bookings', { method: 'POST', body: JSON.stringify({ name, phone, serviceId, slotId }) });
      setMsg('Запись создана!'); setSlotId(''); loadSlots(); loadMine();
    } catch (e) { setErr((e as Error).message); loadSlots(); }
  }

  async function cancel(id: string) {
    setErr('');
    try { await api(`/api/bookings/${id}/cancel`, { method: 'POST' }); loadMine(); loadSlots(); }
    catch (e) { setErr((e as Error).message); }
  }

  const fmt = (s: string) => new Date(s).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
      <select value={serviceId} onChange={e => setServiceId(e.target.value)}>
        <option value="">— услуга —</option>
        {services.map(s => <option key={s.id} value={s.id}>{s.name} — {s.price} ₽</option>)}
      </select>
      <select value={masterId} onChange={e => setMasterId(e.target.value)}>
        <option value="">— любой специалист —</option>
        {masters.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <input type="date" value={date} onChange={e => setDate(e.target.value)} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {slots.map(s => (
          <button type="button" key={s.id} disabled={s.busy}
            onClick={() => setSlotId(s.id)}
            style={{ background: slotId === s.id ? '#9cf' : undefined }}>
            {fmt(s.start)} {s.busy && '(занято)'}
          </button>
        ))}
      </div>
      <input placeholder="Имя" value={name} onChange={e => setName(e.target.value)} required minLength={2} />
      <input placeholder="Телефон +31612345678" value={phone} onChange={e => setPhone(e.target.value)} required />
      <button>Записаться</button>
      {msg && <p style={{ color: 'green' }}>{msg}</p>}
      {err && <p style={{ color: 'crimson' }}>{err}</p>}
      <hr />
      <button type="button" onClick={loadMine}>Мои записи (по телефону)</button>
      <ul>
        {mine.map(b => (
          <li key={b.id}>{b.service.name}, {fmt(b.slot.start)} — {b.status}
            {b.status === 'active' && <button type="button" onClick={() => cancel(b.id)}>Отменить</button>}
          </li>
        ))}
      </ul>
    </form>
  );
}