import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { products, categories, byId } from './menu.js';
import { loadPhotos, withPhoto, credits } from './photos.js';
import { openStore } from './db.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.join(root, 'data', 'orders.json');
const PORT = process.env.PORT || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'dhaba123';
// The default password is public, so never use it on a hosted copy.
if (process.env.RENDER && !process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_PASSWORD in the Render dashboard.');
const STATUSES = ['new', 'preparing', 'ready', 'completed', 'rejected', 'cancelled'];

if (process.env.RENDER && !process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in the Render dashboard, or orders will be lost.');
const { orders, save } = await openStore(dataFile);

const sessions = new Set();
const listeners = new Set();
const broadcast = (event, data) => {
  for (const res of listeners) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
};
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const text = (v, max) => String(v ?? '').trim().slice(0, max);

const app = express();
app.use(express.json({ limit: '50kb' }));

app.get('/api/menu', (req, res) => {
  const { category, q, diet, sort } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit) || 24));
  const term = text(q, 60).toLowerCase();
  const list = products.filter((p) =>
    (!category || p.category === category) &&
    (!term || p.name.toLowerCase().includes(term)) &&
    (!diet || (diet === 'veg') === p.veg));
  const sorters = {
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list.sort(sorters[sort] || ((a, b) => b.popularity - a.popularity));
  res.json({ total: list.length, catalogue: products.length, categories, items: list.slice((page - 1) * limit, page * limit).map(withPhoto) });
});

app.get('/api/credits', (req, res) => {
  const rows = credits().map(([title, p]) => `<li><a href="${p.credit}">${title}</a></li>`).join('');
  res.send(`<!doctype html><meta charset="utf-8"><title>Photo credits</title><h1>Photo credits</h1><p>Photos from Wikimedia Commons. Each link shows the author and licence.</p><ul>${rows}</ul>`);
});

app.post('/api/orders', async (req, res) => {
  const { items, customer = {} } = req.body || {};
  if (!Array.isArray(items) || !items.length || items.length > 50) return res.status(400).json({ error: 'Your cart is empty or too large.' });
  const lines = [];
  for (const it of items) {
    const p = byId.get(Number(it?.id));
    const qty = Number(it?.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({ error: 'A cart item is not valid.' });
    lines.push({ id: p.id, name: p.name, veg: p.veg, price: p.price, qty, amount: p.price * qty });
  }
  const c = {
    name: text(customer.name, 60),
    phone: text(customer.phone, 15),
    type: ['Dine in', 'Takeaway', 'Delivery'].includes(customer.type) ? customer.type : 'Dine in',
    table: text(customer.table, 10),
    address: text(customer.address, 200),
    note: text(customer.note, 200),
  };
  if (!c.name) return res.status(400).json({ error: 'Enter your name.' });
  if (!/^[+\d][\d\s-]{7,14}$/.test(c.phone)) return res.status(400).json({ error: 'Enter a valid phone number.' });
  if (c.type === 'Delivery' && !c.address) return res.status(400).json({ error: 'Enter a delivery address.' });

  // Prices always come from the server, never from the browser.
  const date = today();
  const subtotal = lines.reduce((n, l) => n + l.amount, 0);
  const tax = Math.round(subtotal * 0.05);
  const order = {
    id: crypto.randomUUID(),
    token: 101 + orders.filter((o) => o.date === date).length,
    date, createdAt: new Date().toISOString(), status: 'new',
    items: lines, customer: c, subtotal, tax, total: subtotal + tax,
  };
  orders.push(order); // added first, so the next order gets the next token
  try {
    await save(order);
  } catch (e) {
    orders.splice(orders.indexOf(order), 1);
    console.error('Order not saved:', e.message);
    return res.status(503).json({ error: 'The order was not saved. Please try again.' });
  }
  broadcast('order', order);
  res.status(201).json(order);
});

// The customer follows their own order using its unguessable id.
app.get('/api/orders/:id', (req, res) => {
  const o = orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  const { id, token, status, total, createdAt } = o;
  res.json({ id, token, status, total, createdAt, items: o.items.map(({ name, qty }) => ({ name, qty })) });
});

let failures = [];
app.post('/api/admin/login', (req, res) => {
  failures = failures.filter((t) => Date.now() - t < 60_000);
  if (failures.length >= 10) return res.status(429).json({ error: 'Too many attempts. Wait a minute.' });
  const hash = (s) => crypto.createHash('sha256').update(String(s)).digest();
  if (!crypto.timingSafeEqual(hash(req.body?.password), hash(ADMIN_PASSWORD))) {
    failures.push(Date.now());
    return res.status(401).json({ error: 'Wrong password.' });
  }
  const key = crypto.randomBytes(24).toString('hex');
  sessions.add(key);
  res.json({ key });
});

const auth = (req, res, next) => {
  const key = req.get('x-admin-key') || req.query.key;
  if (!sessions.has(key)) return res.status(401).json({ error: 'Please sign in again.' });
  next();
};
app.get('/api/admin/orders', auth, (req, res) => res.json([...orders].reverse()));
app.patch('/api/admin/orders/:id', auth, async (req, res) => {
  const o = orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  if (!STATUSES.includes(req.body?.status)) return res.status(400).json({ error: 'Unknown status.' });
  const before = o.status;
  o.status = req.body.status;
  try {
    await save(o);
  } catch (e) {
    o.status = before;
    console.error('Status not saved:', e.message);
    return res.status(503).json({ error: 'The status was not saved. Please try again.' });
  }
  broadcast('update', o);
  res.json(o);
});
app.get('/api/admin/stream', auth, (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.write('retry: 2000\n\n');
  listeners.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  req.on('close', () => { clearInterval(ping); listeners.delete(res); });
});

const dist = path.join(root, 'dist');
app.use(express.static(dist));
app.get(['/', '/admin'], (req, res) => res.sendFile(path.join(dist, 'index.html')));

await loadPhotos(path.join(root, 'data', 'photos.json'));
app.listen(PORT, (error) => {
  if (error) throw error; // for example, the port is already in use
  console.log(`Desi Dhaba: http://localhost:${PORT}  |  Admin: http://localhost:${PORT}/admin  |  ${products.length} dishes`);
  if (!process.env.ADMIN_PASSWORD) console.log('Using the default admin password "dhaba123". Set ADMIN_PASSWORD before going live.');
});
