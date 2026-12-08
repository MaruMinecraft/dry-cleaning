import path from 'node:path';
import { createApp } from './app.js';
import { createStore } from './store.js';
const store = createStore(path.resolve('data/db.json'));
const port = process.env.PORT || 3001;
createApp(store).listen(port, () => console.log(`API: http://localhost:${port}`));