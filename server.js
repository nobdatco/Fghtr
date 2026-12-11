import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 8080);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || process.env.ADMIN_SECRET_PASSWORD;
const CONFIG_PATH = path.join(__dirname, 'data', 'admin-config.json');
const sessions = new Map();

const defaultConfig = {
  gameTitle: 'Istrit Payter',
  subtitle: 'Street fighter showdown',
  accentColor: '#40ff00',
  showTouchControls: true,
  showPlayerTwoControls: false,
  controlOpacity: 0.72,
  controlScale: 1,
  characters: [
    { id: 'malupiton', name: 'Malupiton', enabled: true, health: 100, speed: 1, notes: '' },
    { id: 'ken', name: 'Ken', enabled: true, health: 100, speed: 1, notes: '' }
  ],
  customData: {}
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname, { index: 'index.html' }));

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + 1000 * 60 * 60 * 8);
  return token;
}

function getSession(req) {
  const token = req.get('x-admin-session');
  const expires = token && sessions.get(token);
  if (!expires || expires < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return token;
}

function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: 'ADMIN_PASSWORD is not configured on the server.' });
  if (!getSession(req)) return res.status(401).json({ error: 'Admin login required.' });
  next();
}

async function readConfig() {
  try {
    return JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  } catch {
    await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
    await fs.writeFile(CONFIG_PATH, JSON.stringify(defaultConfig, null, 2));
    return structuredClone(defaultConfig);
  }
}

app.get('/api/game-config', async (_req, res) => {
  res.json(await readConfig());
});

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: 'Set ADMIN_PASSWORD before using the admin page.' });
  if (!safeEqual(req.body?.password || '', ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Incorrect password.' });
  }
  res.json({ session: createSession() });
});

app.post('/api/admin/logout', (req, res) => {
  const token = req.get('x-admin-session');
  if (token) sessions.delete(token);
  res.status(204).end();
});

app.get('/api/admin/config', requireAdmin, async (_req, res) => {
  res.json(await readConfig());
});

app.put('/api/admin/config', requireAdmin, async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Configuration must be a JSON object.' });
  }
  const serialized = JSON.stringify(req.body, null, 2);
  if (serialized.length > 1024 * 1024) return res.status(413).json({ error: 'Configuration is too large.' });
  await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
  await fs.writeFile(CONFIG_PATH, `${serialized}\n`, 'utf8');
  res.json({ ok: true, config: req.body });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const clients = new Set();
wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('message', (msg) => {
    for (const client of clients) {
      if (client !== ws && client.readyState === 1) client.send(msg.toString());
    }
  });
  ws.on('close', () => clients.delete(ws));
  ws.on('error', () => clients.delete(ws));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Istrit Payter running on http://0.0.0.0:${PORT}`);
  if (!ADMIN_PASSWORD) console.warn('Admin page disabled until ADMIN_PASSWORD is set.');
});
