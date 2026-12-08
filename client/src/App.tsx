import { useState } from 'react';
import BookingPage from './BookingPage';
import AdminPage from './AdminPage';

export default function App() {
  const [tab, setTab] = useState<'client' | 'admin'>('client');
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16, fontFamily: 'sans-serif' }}>
      <h1>Химчистка</h1>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => setTab('client')} disabled={tab === 'client'}>Записаться</button>
        <button onClick={() => setTab('admin')} disabled={tab === 'admin'}>Администратор</button>
      </nav>
      {tab === 'client' ? <BookingPage /> : <AdminPage />}
    </div>
  );
}