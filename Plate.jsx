// Shows the dish photo. The SVG drawing below is used if there is no photo or it fails to load.
import { useState } from 'react';
const PALETTES = {
  Starters: ['#d98a2b', '#b8621b', '#e7ad45'], Tandoor: ['#c2451e', '#8f2a12', '#e06a2c'],
  Curries: ['#c8561b', '#8a3414', '#d9901f'], Biryani: ['#e8b84a', '#f3dc9a', '#d98a2b'],
  Breads: ['#e3b873', '#d9a75c', '#ecc98e'], 'South Indian': ['#d9a041', '#f1e2bd', '#c47f2c'],
  'Indo-Chinese': ['#e2a63a', '#b5461f', '#e9c46a'], Thalis: ['#c8561b', '#5d7f2f', '#e8b84a'],
  Desserts: ['#8c3b1a', '#f0d9a8', '#d76b85'], Beverages: ['#e9a13b', '#d9667f', '#f1e6c8'],
};

export default function Plate({ dish }) {
  const [failed, setFailed] = useState(false);
  if (dish.image && !failed) {
    return <img className="plate photo" src={dish.image} alt={dish.name} loading="lazy" onError={() => setFailed(true)} />;
  }
  return <Drawing dish={dish} />;
}

function Drawing({ dish }) {
  let seed = dish.id * 9301 + 49297;
  const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const colors = PALETTES[dish.category];
  const main = colors[dish.id % 3];
  const at = (radius) => {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * radius;
    return [100 + Math.cos(a) * r, 100 + Math.sin(a) * r];
  };
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const garnish = many(14, (i) => {
    const [x, y] = at(46);
    return <ellipse key={'g' + i} cx={x} cy={y} rx="4" ry="1.8" fill={i % 4 ? '#4f8a3c' : '#c22f3e'} transform={`rotate(${rand() * 180} ${x} ${y})`} />;
  });

  let food;
  switch (dish.category) {
    case 'Curries':
      food = <>
        <circle cx="100" cy="100" r="62" fill={main} />
        {many(8, (i) => { const [x, y] = at(40); return <rect key={i} x={x - 9} y={y - 9} width="18" height="18" rx="5" fill={dish.veg ? '#f4e3b8' : '#9a4a22'} transform={`rotate(${rand() * 90} ${x} ${y})`} />; })}
        <path d="M70 92c14-22 48-18 52 2s-24 28-34 14 8-24 18-14" fill="none" stroke="#fdf3dc" strokeWidth="4" strokeLinecap="round" />
      </>;
      break;
    case 'Biryani':
      food = <>
        <circle cx="100" cy="100" r="60" fill={main} />
        {many(160, (i) => { const [x, y] = at(56); return <ellipse key={i} cx={x} cy={y} rx="4.5" ry="1.4" fill={['#fff3d1', '#f2c14e', '#e58b2a'][i % 3]} transform={`rotate(${rand() * 180} ${x} ${y})`} />; })}
        {many(5, (i) => { const [x, y] = at(34); return <circle key={'p' + i} cx={x} cy={y} r="10" fill={dish.veg ? '#c8641f' : '#7d3514'} />; })}
      </>;
      break;
    case 'Breads':
      food = many(3, (i) => <g key={i} transform={`translate(${(i - 1) * 16} ${(i - 1) * -10})`}>
        <ellipse cx="100" cy="102" rx="48" ry="42" fill={colors[i]} stroke="#a8742f" strokeWidth="2" />
        {many(9, (j) => { const [x, y] = at(30); return <ellipse key={j} cx={x} cy={y} rx={3 + rand() * 6} ry={2 + rand() * 4} fill="#8b521f" opacity=".55" />; })}
      </g>);
      break;
    case 'South Indian':
      food = <>
        <path d="M38 128 118 40q22 8 34 30z" fill={main} stroke="#a4661d" strokeWidth="3" />
        <path d="M62 112 122 52M80 110l52-44" stroke="#f1cd7a" strokeWidth="3" />
        <circle cx="128" cy="126" r="21" fill="#f4efe0" /><circle cx="86" cy="146" r="17" fill="#6f9440" />
      </>;
      break;
    case 'Indo-Chinese':
      food = <>
        <circle cx="100" cy="100" r="58" fill={colors[1]} />
        {many(34, (i) => { const [x, y] = at(42); return <path key={i} d={`M${x - 16} ${y}q8 ${-14 + rand() * 28} 16 0t16 0`} fill="none" stroke={colors[i % 2 ? 0 : 2]} strokeWidth="4" strokeLinecap="round" />; })}
      </>;
      break;
    case 'Thalis':
      food = <>
        <circle cx="100" cy="100" r="68" fill="#b9913f" />
        {many(6, (i) => { const a = (i / 6) * Math.PI * 2; return <g key={i}><circle cx={100 + Math.cos(a) * 46} cy={100 + Math.sin(a) * 46} r="18" fill="#e9d194" /><circle cx={100 + Math.cos(a) * 46} cy={100 + Math.sin(a) * 46} r="14" fill={['#c8561b', '#5d7f2f', '#e8b84a', '#fbf4de', '#8a3414', '#d9667f'][(i + dish.id) % 6]} /></g>; })}
        <circle cx="100" cy="100" r="22" fill="#fbf4de" />
      </>;
      break;
    case 'Beverages':
      food = <>
        <circle cx="100" cy="100" r="54" fill="#cfe3e6" opacity=".5" /><circle cx="100" cy="100" r="46" fill={main} />
        {many(4, (i) => { const [x, y] = at(24); return <rect key={i} x={x - 9} y={y - 9} width="18" height="18" rx="4" fill="#fff" opacity=".5" transform={`rotate(${rand() * 90} ${x} ${y})`} />; })}
        <path d="M100 100 152 44" stroke="#8e1f3f" strokeWidth="8" strokeLinecap="round" />
      </>;
      break;
    default: {
      const spots = [[76, 76], [122, 74], [100, 108], [68, 120], [132, 118], [100, 58], [100, 142]];
      food = spots.slice(0, 5 + (dish.id % 3)).map(([x, y], i) => <g key={i}>
        <circle cx={x} cy={y} r="19" fill={colors[i % 3]} />
        <circle cx={x - 5} cy={y - 6} r="6" fill="#fff" opacity=".22" />
        {dish.category === 'Tandoor' && <path d={`M${x - 11} ${y + 3}l20 -10M${x - 7} ${y + 11}l20 -10`} stroke="#3d160a" strokeWidth="3" opacity=".65" />}
      </g>);
    }
  }

  return (
    <svg className="plate" viewBox="0 0 200 200" role="img" aria-label={`Illustration of ${dish.name}`}>
      <circle cx="100" cy="100" r="96" fill="#c9a24b" />
      <circle cx="100" cy="100" r="90" fill="#f7f2e8" />
      <circle cx="100" cy="100" r="80" fill="none" stroke="#c9a24b" strokeWidth="1.5" strokeDasharray="2 6" />
      {food}
      {!['Beverages', 'Breads', 'Desserts'].includes(dish.category) && garnish}
    </svg>
  );
}
