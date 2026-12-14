import { useEffect, useRef } from 'react';
import Plate from './Plate.jsx';

// The hero: scrolling walks the visitor through palace arches toward the feast.
const ARCH = 'M0 0H1000V1000H0Z M150 1000V470C150 340 250 330 300 270C350 215 450 205 500 120C550 205 650 215 700 270C750 330 850 340 850 470V1000Z';
const LINE = 'M150 1000V470C150 340 250 330 300 270C350 215 450 205 500 120C550 205 650 215 700 270C750 330 850 340 850 470V1000';

export default function Gateway({ count, dishes }) {
  const found = ['Thalis', 'Curries', 'Biryani'].map((c) => dishes.find((d) => d.category === c));
  const ref = useRef(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight)));
      el.style.setProperty('--p', matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : p);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    update();
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section className="gateway" ref={ref}>
      <div className="stage">
        <div className="feast">
          {found.every(Boolean) && found.map((d) => <Plate key={d.id} dish={d} />)}
        </div>
        {[3, 2, 1, 0].map((i) => (
          <svg key={i} className="arch" style={{ '--i': i }} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
            <path d={ARCH} fillRule="evenodd" /><path className="trim" d={LINE} /><path className="trim inner" d={LINE} />
          </svg>
        ))}
        <div className="welcome">
          <h1>Desi Dhaba</h1>
          <p>A desi dhaba kitchen with {count || 'over 1,000'} dishes, cooked when you order.</p>
          <a className="btn" href="#menu">Order from the menu</a>
        </div>
      </div>
    </section>
  );
}
