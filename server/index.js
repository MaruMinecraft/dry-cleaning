import path from 'node:path';
import { createApp } from './app.js';
import { createStore } from './store.js';

const isProd = process.env.NODE_ENV === 'production';
const token = process.env.ADMIN_TOKEN || 'admin123';
if (isProd && token === 'admin123') {
  console.error('ADMIN_TOKEN не задан: в production нужен свой токен');
  process.exit(1);
}

const dataFile = process.env.DATA_FILE || path.resolve(import.meta.dirname, 'data/db.json');
const staticDir = path.resolve(import.meta.dirname, '../client/dist');
const port = process.env.PORT || 3001;

createApp(createStore(dataFile), token, staticDir)
  .listen(port, '0.0.0.0', () => console.log(`App: http://localhost:${port}`));