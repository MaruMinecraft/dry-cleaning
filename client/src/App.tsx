import { useState } from 'react';
import BookingPage from './BookingPage';
import AdminPage from './AdminPage';

export default function App() {
  const [tab, setTab] = useState<'client' | 'admin'>('client');
  return (
    <>
      <header className="header">
        <div className="container">
          <h1 className="logo">
            🧺 Химчистка
            <small>Онлайн‑запись без звонков</small>
          </h1>
          <nav className="tabs">
            <button className={`tab ${tab === 'client' ? 'active' : ''}`} onClick={() => setTab('client')}>
              Записаться
            </button>
            <button className={`tab ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>
              Администратор
            </button>
          </nav>
        </div>
      </header>
      <main className="container">
        {tab === 'client' ? <BookingPage /> : <AdminPage />}
      </main>
    </>
  );
}