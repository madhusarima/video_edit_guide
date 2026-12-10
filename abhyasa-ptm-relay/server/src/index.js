import { loadConfig } from './config.js';
import { openDb } from './db/connection.js';
import { createApp } from './app.js';

const cfg = loadConfig();
const db = openDb(cfg.databasePath);
const { http } = createApp(db, cfg);
http.listen(cfg.port, cfg.host, () => console.log(`PTM relay on http://${cfg.host}:${cfg.port}`));

const stop = () => { http.close(); db.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
