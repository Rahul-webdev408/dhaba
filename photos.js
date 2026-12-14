// Real dish photos from Wikipedia / Wikimedia Commons (free-licence images only).
// They are looked up once and remembered in data/photos.json.
import fs from 'node:fs';

// Dish base name -> Wikipedia article title
const TITLES = {
  'Paneer Bites': 'Paneer', 'Corn Balls': 'Croquette', 'Veg Cutlet': 'Cutlet', 'Mushroom Fry': 'Mushroom', 'Potato Wedges': 'Potato wedges',
  'Soya Chaap': 'Textured vegetable protein', 'Chicken Wings': 'Buffalo wing', 'Chicken Popcorn': 'Popcorn chicken', 'Fish Fingers': 'Fish finger', 'Prawn Fry': 'Fried prawn',
  'Paneer Tikka': 'Paneer tikka', 'Aloo Tikka': 'Aloo tikki',
  'Broccoli Tikka': 'Broccoli', 'Chicken Tikka': 'Chicken tikka', 'Seekh Kebab': 'Seekh kebab', 'Fish Tikka': 'Fish tikka', 
  'Paneer': 'Shahi paneer', 'Mixed Vegetable': 'Curry', 'Mushroom': 'Mushroom', 'Malai Kofta': 'Malai kofta', 'Chole': 'Chana masala', 'Dal': 'Dal',
  'Chicken': 'Butter chicken', 'Mutton': 'Rogan josh', 'Fish Curry': 'Fish curry', 'Egg Curry': 'Egg curry',
  
  'Chicken Biryani': 'Hyderabadi biryani', 'Mutton Biryani': 'Biryani', 'Egg Biryani': 'Biryani', 'Prawn Biryani': 'Biryani',
  'Naan': 'Naan', 'Tandoori Roti': 'Tandoori roti', 'Kulcha': 'Kulcha', 'Laccha Paratha': 'Paratha', 'Missi Roti': 'Roti', 'Rumali Roti': 'Rumali roti',
  'Khamiri Roti': 'Chapati', 'Sheermal': 'Sheermal', 'Bhatura': 'Bhatura', 'Puri': 'Puri (food)',
  'Dosa': 'Dosa (food)', 'Idli': 'Idli', 'Uttapam': 'Uttapam', 'Vada': 'Vada (food)', 'Appam': 'Appam', 'Upma': 'Upma',
  'Paniyaram': 'Paniyaram', 'Pesarattu': 'Pesarattu', 'Adai': 'Adai', 'Neer Dosa': 'Neer dosa',
  'Veg Noodles': 'Chow mein', 'Veg Fried Rice': 'Fried rice', 'Gobi': 'Gobi Manchurian', 'Baby Corn': 'Baby corn',
  'Chicken Noodles': 'Hakka noodles', 'Chicken Fried Rice': 'Chinese fried rice', 
  'Veg Thali': 'Thali', 'Jain Thali': 'Thali', 'Paneer Thali': 'Thali', 'Mini Thali': 'Thali', 'Deluxe Thali': 'Thali',
  'Festive Thali': 'Thali', 'Satvik Thali': 'Thali', 'Chicken Thali': 'Thali', 'Mutton Thali': 'Thali', 'Fish Thali': 'Thali',
  'Gulab Jamun': 'Gulab jamun', 'Rasmalai': 'Ras malai', 'Kulfi': 'Kulfi', 'Kheer': 'Kheer', 'Phirni': 'Phirni', 'Halwa': 'Halva',
  'Rabri': 'Rabri', 'Barfi': 'Barfi', 'Falooda': 'Falooda', 'Shrikhand': 'Shrikhand',
  'Lassi': 'Lassi', 'Chaas': 'Chaas', 'Thandai': 'Thandai', 'Sharbat': 'Sharbat', 'Milkshake': 'Milkshake',
  'Cooler': 'Lemonade', 'Soda': 'Nimbu pani', 'Iced Tea': 'Iced tea', 'Smoothie': 'Smoothie', 'Mojito': 'Mojito',
};

let photos = {}; // article title -> { image, credit }

async function lookup(titles) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageimages',
    piprop: 'thumbnail|name', pithumbsize: '500', pilicense: 'free', pilimit: '50', titles: titles.join('|'),
  });
  const res = await fetch('https://en.wikipedia.org/w/api.php?' + params, {
    headers: { 'User-Agent': 'DesiDhabaDemo/1.0 (student project)' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error('Wikipedia answered ' + res.status);
  const { query } = await res.json();
  // Wikipedia may rename or redirect a title, so follow the chain back to ours.
  const renames = new Map([...(query.normalized || []), ...(query.redirects || [])].map((r) => [r.from, r.to]));
  const pages = new Map(query.pages.map((p) => [p.title, p]));
  for (const title of titles) {
    let t = title;
    for (let i = 0; i < 3 && renames.has(t); i++) t = renames.get(t);
    const p = pages.get(t);
    if (p?.thumbnail) photos[title] = { image: p.thumbnail.source, credit: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.pageimage) };
  }
}

export async function loadPhotos(cacheFile) {
  try { photos = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { photos = {}; }
  const missing = [...new Set(Object.values(TITLES))].filter((t) => !photos[t]);
  try {
    for (let i = 0; i < missing.length; i += 40) await lookup(missing.slice(i, i + 40));
  } catch (e) {
    console.log('Could not load some photos (' + e.message + '). Those dishes will show drawings.');
  }
  if (Object.keys(photos).length) fs.writeFileSync(cacheFile, JSON.stringify(photos, null, 2));
  console.log(`Dish photos ready: ${Object.keys(photos).length}`);
}

export const withPhoto = (dish) => ({ ...dish, ...photos[TITLES[dish.base]] });
export const credits = () => Object.entries(photos);
