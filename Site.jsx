import { useEffect, useRef, useState } from 'react';
import { api, rupees, store, ThemeToggle } from './shared.jsx';
import Plate from './Plate.jsx';
import Gateway from './Gateway.jsx';

// Tilts cards up out of the table as they scroll into view.
function Reveal({ children, delay }) {
  const ref = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div className="reveal" ref={ref} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

// A 3D ring of signature dishes that turns as the page scrolls.
function Ring({ dishes, onAdd }) {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const turn = () => ref.current?.style.setProperty('--turn', `${scrollY * -0.12}deg`);
    addEventListener('scroll', turn, { passive: true });
    turn();
    return () => removeEventListener('scroll', turn);
  }, []);
  return (
    <section className="signatures">
      <h2>From the dhaba kitchen</h2>
      <div className="ring-view">
        <div className="ring" ref={ref}>
          {dishes.map((d, i) => (
            <button key={d.id} className="ring-item" style={{ '--a': `${(360 / dishes.length) * i}deg` }} onClick={() => onAdd(d)} aria-label={`Add ${d.name} to cart`}>
              <Plate dish={d} /><strong>{d.name}</strong><span>{rupees(d.price)} · Add</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Menu({ onAdd, onCount }) {
  const [filters, setFilters] = useState({ category: '', q: '', diet: '', sort: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, categories: [] });
  const [state, setState] = useState('loading');

  useEffect(() => {
    let live = true;
    setState('loading');
    const timer = setTimeout(() => {
      api('/api/menu?' + new URLSearchParams({ ...filters, page }))
        .then((r) => {
          if (!live) return;
          setData((old) => ({ ...r, items: page === 1 ? r.items : [...old.items, ...r.items] }));
          onCount(r.catalogue.toLocaleString('en-IN'));
          setState('ok');
        })
        .catch(() => live && setState('error'));
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [filters, page]);

  const change = (patch) => { setFilters({ ...filters, ...patch }); setPage(1); };

  return (
    <section className="menu" id="menu">
      <h2>The menu</h2>
      <div className="filters">
        <input type="search" placeholder="Search paneer, biryani, lassi" aria-label="Search dishes" value={filters.q} onChange={(e) => change({ q: e.target.value })} />
        <select aria-label="Diet" value={filters.diet} onChange={(e) => change({ diet: e.target.value })}>
          <option value="">Veg and non-veg</option><option value="veg">Veg only</option><option value="nonveg">Non-veg only</option>
        </select>
        <select aria-label="Sort" value={filters.sort} onChange={(e) => change({ sort: e.target.value })}>
          <option value="">Most popular</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name</option>
        </select>
      </div>
      <div className="tabs">
        {['', ...data.categories].map((c) =>
          <button key={c} className={filters.category === c ? 'on' : ''} onClick={() => change({ category: c })}>{c || 'All'}</button>)}
      </div>
      <p className="count" aria-live="polite">
        {state === 'error' ? 'The menu did not load. Check that the server is running, then refresh.' : `${data.total.toLocaleString('en-IN')} dishes`}
      </p>
      <div className="grid">
        {data.items.map((d, i) => (
          <Reveal key={d.id} delay={(i % 4) * 70}>
            <article className="card">
              <Plate dish={d} />
              <h3><i className={d.veg ? 'mark veg' : 'mark'} title={d.veg ? 'Vegetarian' : 'Non-vegetarian'} />{d.name}</h3>
              <p>{d.description} {d.spice > 0 && <span title={`Spice level ${d.spice} of 3`}>{'🌶'.repeat(d.spice)}</span>}</p>
              <footer><b>{rupees(d.price)}</b><button className="btn" onClick={() => onAdd(d)}>Add</button></footer>
            </article>
          </Reveal>
        ))}
      </div>
      {state === 'ok' && !data.total && <p className="count">No dishes match. Try a shorter search or another category.</p>}
      {data.items.length < data.total && <button className="btn more" disabled={state === 'loading'} onClick={() => setPage(page + 1)}>Show more dishes</button>}
    </section>
  );
}

function Cart({ cart, setCart, close, onOrdered }) {
  const [form, setForm] = useState({ name: '', phone: '', type: 'Dine in', table: '', address: '', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const subtotal = cart.reduce((n, l) => n + l.price * l.qty, 0);
  const tax = Math.round(subtotal * 0.05);
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const setQty = (id, qty) => setCart(cart.map((l) => (l.id === id ? { ...l, qty: Math.min(20, qty) } : l)).filter((l) => l.qty > 0));

  const place = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const order = await api('/api/orders', { method: 'POST', body: JSON.stringify({ items: cart.map(({ id, qty }) => ({ id, qty })), customer: form }) });
      setCart([]);
      onOrdered(order);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="shade" onClick={close}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Your cart">
        <header><h2>Your cart</h2><button className="btn ghost" onClick={close}>Close</button></header>
        {!cart.length && <p>Your cart is empty. Add a dish from the menu.</p>}
        {cart.map((l) => (
          <div className="line" key={l.id}>
            <span>{l.name}<small>{rupees(l.price)}</small></span>
            <div className="qty">
              <button aria-label={`Remove one ${l.name}`} onClick={() => setQty(l.id, l.qty - 1)}>−</button>{l.qty}
              <button aria-label={`Add one ${l.name}`} onClick={() => setQty(l.id, l.qty + 1)}>+</button>
            </div>
            <b>{rupees(l.price * l.qty)}</b>
          </div>
        ))}
        {cart.length > 0 && <form onSubmit={place}>
          <dl className="bill">
            <dt>Subtotal</dt><dd>{rupees(subtotal)}</dd><dt>GST 5%</dt><dd>{rupees(tax)}</dd>
            <dt className="total">To pay</dt><dd className="total">{rupees(subtotal + tax)}</dd>
          </dl>
          <input required placeholder="Your name" aria-label="Your name" {...field('name')} />
          <input required type="tel" placeholder="Phone number" aria-label="Phone number" {...field('phone')} />
          <select aria-label="Order type" {...field('type')}><option>Dine in</option><option>Takeaway</option><option>Delivery</option></select>
          {form.type === 'Dine in' && <input placeholder="Table number" aria-label="Table number" {...field('table')} />}
          {form.type === 'Delivery' && <textarea required placeholder="Delivery address" aria-label="Delivery address" {...field('address')} />}
          <textarea placeholder="Cooking notes, e.g. less spicy" aria-label="Cooking notes" {...field('note')} />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Placing order' : 'Place order'}</button>
          <small>Pay at the counter or on delivery.</small>
        </form>}
      </aside>
    </div>
  );
}

const STATUS_TEXT = {
  new: 'Waiting for the restaurant to accept',
  preparing: 'Accepted. Your food is being prepared.',
  ready: 'Your food is ready',
  completed: 'Order completed',
  rejected: 'The restaurant rejected this order. Please speak to our staff.',
  cancelled: 'This order was cancelled. Please speak to our staff.',
};
const STEPS = [['new', 'Placed'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['completed', 'Completed']];
const FINAL = ['completed', 'rejected', 'cancelled'];

function Progress({ status }) {
  const at = STEPS.findIndex(([s]) => s === status);
  return (
    <div aria-live="polite">
      {at >= 0 && <ol className="steps">
        {STEPS.map(([s, label], i) => <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{label}</li>)}
      </ol>}
      <p className={at < 0 ? 'status error' : 'status'}>{STATUS_TEXT[status]}</p>
    </div>
  );
}

function Receipt({ order, close }) {
  return (
    <div className="shade center">
      <div className="modal" role="dialog" aria-label="Order placed">
        <p>Your token number</p>
        <div className="token">{order.token}</div>
        <p>{order.items.length} {order.items.length === 1 ? 'dish' : 'dishes'}, {rupees(order.total)}</p>
        <Progress status={order.status} />
        <p>You can check this any time under My orders.</p>
        <button className="btn" onClick={close}>Back to the menu</button>
      </div>
    </div>
  );
}

function MyOrders({ orders, close }) {
  return (
    <div className="shade" onClick={close}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="My orders">
        <header><h2>My orders</h2><button className="btn ghost" onClick={close}>Close</button></header>
        {!orders.length && <p>You have no orders yet. Add a dish from the menu.</p>}
        {orders.map((o) => (
          <article className="my-order" key={o.id}>
            <h3>Token {o.token}</h3>
            <small>{new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · {rupees(o.total)}</small>
            <p>{o.items.map((l) => `${l.qty} × ${l.name}`).join(', ')}</p>
            <Progress status={o.status} />
          </article>
        ))}
      </aside>
    </div>
  );
}

// Remembers this browser's orders and checks their status every few seconds.
function useMyOrders(onChange) {
  const [orders, setOrders] = useState(() => store.get('myOrders', []));
  const latest = useRef(orders);
  latest.current = orders;
  useEffect(() => store.set('myOrders', orders), [orders]);
  useEffect(() => {
    const check = () => latest.current.filter((o) => !FINAL.includes(o.status)).forEach((o) =>
      api(`/api/orders/${o.id}`).then((fresh) => {
        const old = latest.current.find((x) => x.id === o.id);
        if (!old || old.status === fresh.status) return;
        latest.current = latest.current.map((x) => (x.id === o.id ? fresh : x));
        setOrders(latest.current);
        onChange(fresh);
      }).catch(() => {}));
    check();
    const t = setInterval(check, 3000);
    return () => clearInterval(t);
  }, []);
  const add = (order) => setOrders((list) => [order, ...list].slice(0, 10));
  return [orders, add];
}

export default function Site() {
  const [cart, setCart] = useState(() => store.get('cart', []));
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [showOrders, setShowOrders] = useState(false);
  const [count, setCount] = useState('');
  const [signatures, setSignatures] = useState([]);
  const [toast, setToast] = useState('');
  const [myOrders, addOrder] = useMyOrders((o) => setToast(`Token ${o.token}: ${STATUS_TEXT[o.status]}`));
  const order = myOrders.find((o) => o.id === orderId);
  const active = myOrders.filter((o) => !FINAL.includes(o.status)).length;

  useEffect(() => store.set('cart', cart), [cart]);
  useEffect(() => {
    // One favourite from each category.
    const names = ['Curries', 'Biryani', 'Tandoor', 'Thalis', 'Desserts', 'South Indian', 'Beverages', 'Starters', 'Breads', 'Indo-Chinese'];
    Promise.all(names.map((category) => api('/api/menu?' + new URLSearchParams({ category, limit: 1 }))))
      .then((r) => setSignatures(r.map((x) => x.items[0]))).catch(() => {});
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); } }, [toast]);

  const add = (d) => {
    setCart((c) => c.some((l) => l.id === d.id)
      ? c.map((l) => (l.id === d.id ? { ...l, qty: Math.min(20, l.qty + 1) } : l))
      : [...c, { id: d.id, name: d.name, price: d.price, qty: 1 }]);
    setToast(`Added ${d.name}`);
  };
  const items = cart.reduce((n, l) => n + l.qty, 0);

  return (
    <>
      <nav>
        <a className="brand" href="#top">Desi Dhaba</a>
        <a className="navlink" href="#menu">Menu</a>
        <a className="navlink" href="#visit">Visit</a>
        <ThemeToggle />
        <button className="btn ghost" onClick={() => setShowOrders(true)}>My orders{active > 0 && ` (${active})`}</button>
        <button className="btn" onClick={() => setOpen(true)}>Cart ({items})</button>
      </nav>
      <main id="top">
        <Gateway count={count} dishes={signatures} />
        {signatures.length > 0 && <Ring dishes={signatures} onAdd={add} />}
        <Menu onAdd={add} onCount={setCount} />
      </main>
      <footer className="visit" id="visit">
        <h2>Visit the dhaba</h2>
        <p>Open every day, 11 am to 11 pm.<br />Your address and phone number go here.</p>
        <p><a href="/admin">Staff sign in</a> · <a href="/api/credits" target="_blank" rel="noreferrer">Photo credits</a></p>
      </footer>
      {toast && <div className="toast" role="status">{toast}</div>}
      {open && <Cart cart={cart} setCart={setCart} close={() => setOpen(false)} onOrdered={(o) => { setOpen(false); addOrder(o); setOrderId(o.id); }} />}
      {showOrders && <MyOrders orders={myOrders} close={() => setShowOrders(false)} />}
      {order && <Receipt order={order} close={() => setOrderId(null)} />}
    </>
  );
}
