import { useEffect, useRef, useState } from 'react';
import { api, rupees, store, ThemeToggle } from './shared.jsx';

const NEXT = { new: ['preparing', 'Accept order'], preparing: ['ready', 'Mark ready'], ready: ['completed', 'Complete'] };
const time = (s) => new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

let audio;
const chime = () => {
  if (!audio) return;
  audio.resume();
  [660, 880, 1320].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.18;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + 0.5);
  });
};
const unlockSound = () => { audio ||= new AudioContext(); audio.resume(); };

function Details({ order }) {
  const c = order.customer;
  return (
    <>
      <p>{c.name} · <a href={`tel:${c.phone}`}>{c.phone}</a><br />
        {c.type}{c.table && `, table ${c.table}`} · {time(order.createdAt)}</p>
      {c.address && <p>Deliver to: {c.address}</p>}
      {c.note && <p className="note">Note: {c.note}</p>}
      <table>
        <thead><tr><th>Dish</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>{order.items.map((l) => <tr key={l.id}><td>{l.name}</td><td>{l.qty}</td><td>{rupees(l.price)}</td><td>{rupees(l.amount)}</td></tr>)}</tbody>
        <tfoot>
          <tr><td colSpan="3">Subtotal</td><td>{rupees(order.subtotal)}</td></tr>
          <tr><td colSpan="3">GST 5%</td><td>{rupees(order.tax)}</td></tr>
          <tr className="total"><td colSpan="3">Total</td><td>{rupees(order.total)}</td></tr>
        </tfoot>
      </table>
    </>
  );
}

function Login({ onKey }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    unlockSound();
    try { onKey((await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) })).key); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="login">
      <form className="modal" onSubmit={submit}>
        <h1>Desi Dhaba admin</h1>
        <input type="password" required autoFocus placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn">Sign in</button>
      </form>
      <ThemeToggle />
    </div>
  );
}

export default function Admin() {
  const [key, setKey] = useState(() => store.get('adminKey', ''));
  const [orders, setOrders] = useState([]);
  const [popups, setPopups] = useState([]); // ids waiting to be shown
  const [filter, setFilter] = useState('active');
  const [online, setOnline] = useState(false);
  const [error, setError] = useState('');
  const seen = useRef(new Set());

  const signOut = () => { store.set('adminKey', ''); setKey(''); };
  const signIn = (k) => { store.set('adminKey', k); setKey(k); };

  const announce = (list) => {
    const fresh = list.filter((o) => o.status === 'new' && !seen.current.has(o.id));
    if (!fresh.length) return;
    fresh.forEach((o) => seen.current.add(o.id));
    setPopups((p) => [...p, ...fresh.map((o) => o.id)]);
    chime();
  };
  const upsert = (order) => setOrders((list) => list.some((o) => o.id === order.id)
    ? list.map((o) => (o.id === order.id ? order : o)) : [order, ...list]);

  useEffect(() => {
    if (!key) return;
    addEventListener('pointerdown', unlockSound, { once: true });
    const load = () => api('/api/admin/orders', { headers: { 'x-admin-key': key } })
      .then((list) => { setOrders(list); announce([...list].reverse()); })
      .catch((e) => e.status === 401 && signOut());
    const stream = new EventSource(`/api/admin/stream?key=${key}`);
    // Reloading on every (re)connect catches orders placed while we were offline.
    stream.onopen = () => { setOnline(true); load(); };
    stream.onerror = () => { setOnline(false); load(); };
    stream.addEventListener('order', (e) => { const o = JSON.parse(e.data); upsert(o); announce([o]); });
    stream.addEventListener('update', (e) => upsert(JSON.parse(e.data)));
    return () => stream.close();
  }, [key]);

  const pending = orders.filter((o) => o.status === 'new').length;
  useEffect(() => { document.title = pending ? `(${pending}) New orders | Admin` : 'Desi Dhaba admin'; }, [pending]);

  if (!key) return <Login onKey={signIn} />;

  const setStatus = async (id, status) => {
    setError('');
    try {
      upsert(await api(`/api/admin/orders/${id}`, { method: 'PATCH', headers: { 'x-admin-key': key }, body: JSON.stringify({ status }) }));
      setPopups((p) => p.filter((x) => x !== id));
    } catch (e) { if (e.status === 401) signOut(); else setError(e.message); }
  };

  const actions = (o) => NEXT[o.status] && <div className="actions">
    <button className="btn" onClick={() => setStatus(o.id, NEXT[o.status][0])}>{NEXT[o.status][1]}</button>
    <button className="btn ghost" onClick={() => confirm(`${o.status === 'new' ? 'Reject' : 'Cancel'} token ${o.token}?`) && setStatus(o.id, o.status === 'new' ? 'rejected' : 'cancelled')}>
      {o.status === 'new' ? 'Reject order' : 'Cancel order'}
    </button>
  </div>;

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const todays = orders.filter((o) => o.date === today && !['rejected', 'cancelled'].includes(o.status));
  const shown = orders.filter((o) => filter === 'all' || (filter === 'active' ? NEXT[o.status] : o.status === filter));
  const popup = orders.find((o) => o.id === popups[0] && o.status === 'new');
  // Drop popups already handled from another screen.
  if (popups.length && orders.length && !popup) setTimeout(() => setPopups((p) => p.slice(1)));

  return (
    <div className="admin">
      <nav>
        <span className="brand">Desi Dhaba admin</span>
        <span className={online ? 'live on' : 'live'}>{online ? 'Live' : 'Reconnecting'}</span>
        <ThemeToggle />
        <button className="btn ghost" onClick={signOut}>Sign out</button>
      </nav>
      <div className="stats">
        <div><b>{todays.length}</b>orders today</div>
        <div><b>{pending}</b>waiting to be accepted</div>
        <div><b>{rupees(todays.reduce((n, o) => n + o.total, 0))}</b>order value today</div>
      </div>
      <div className="tabs">
        {['active', 'new', 'preparing', 'ready', 'completed', 'rejected', 'cancelled', 'all'].map((f) =>
          <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!shown.length && <p className="count">No orders here yet. New orders appear automatically.</p>}
      <div className="orders">
        {shown.map((o) => (
          <article key={o.id} className={`order ${o.status}`}>
            <header><h2>Token {o.token}</h2><span className="badge">{o.status}</span></header>
            <Details order={o} />
            {actions(o)}
          </article>
        ))}
      </div>
      {popup && (
        <div className="shade center">
          <div className="modal popup" role="alertdialog" aria-label="New order">
            <p>New order{popups.length > 1 && `, ${popups.length - 1} more waiting`}</p>
            <div className="token">{popup.token}</div>
            <Details order={popup} />
            {actions(popup)}
            <button className="btn ghost" onClick={() => setPopups((p) => p.slice(1))}>Decide later</button>
          </div>
        </div>
      )}
    </div>
  );
}
