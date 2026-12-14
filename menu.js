// Sample catalogue: 10 categories x 120 dishes = 1200 dummy products.
// Each entry is [styles, bases]. Bases ending in * are non-vegetarian.
const CATEGORIES = {
  Starters: [
    'Crispy,Peri Peri,Malai,Hariyali,Chilli Garlic,Achari,Pepper,Honey Chilli,Lemon,Schezwan,Cheese,Masala',
    'Paneer Bites,Corn Balls,Veg Cutlet,Mushroom Fry,Potato Wedges,Soya Chaap,Chicken Wings*,Chicken Popcorn*,Fish Fingers*,Prawn Fry*', 180],
  Tandoor: [
    'Afghani,Banjara,Kalmi,Lahori,Nawabi,Peshawari,Reshmi,Shahi,Kesari,Angara,Pahadi,Makhmali',
    'Paneer Tikka,Mushroom Tikka,Soya Tikka,Gobi Tikka,Aloo Tikka,Broccoli Tikka,Chicken Tikka*,Seekh Kebab*,Fish Tikka*,Tandoori Prawns*', 260],
  Curries: [
    'Shahi,Kadai,Handi,Lababdar,Rogani,Kolhapuri,Mughlai,Makhani,Awadhi,Rajasthani,Malabari,Dhaba Style',
    'Paneer,Mixed Vegetable,Mushroom,Malai Kofta,Chole,Dal,Chicken*,Mutton*,Fish Curry*,Egg Curry*', 240],
  Biryani: [
    'Hyderabadi,Lucknowi,Kolkata,Malabar,Ambur,Sindhi,Bombay,Dum,Zafrani,Handi,Darbari,Thalassery',
    'Veg Biryani,Paneer Biryani,Mushroom Biryani,Jackfruit Biryani,Soya Biryani,Kofta Biryani,Chicken Biryani*,Mutton Biryani*,Egg Biryani*,Prawn Biryani*', 250],
  Breads: [
    'Butter,Garlic,Cheese,Chilli,Ajwain,Pudina,Kalonji,Amritsari,Kashmiri,Onion,Methi,Desi Ghee',
    'Naan,Tandoori Roti,Kulcha,Laccha Paratha,Missi Roti,Rumali Roti,Khamiri Roti,Sheermal,Bhatura,Puri', 40],
  'South Indian': [
    'Plain,Masala,Ghee Roast,Mysore,Podi,Onion,Paneer,Cheese,Set,Rava,Mini,Benne',
    'Dosa,Idli,Uttapam,Vada,Appam,Upma,Paniyaram,Pesarattu,Adai,Neer Dosa', 110],
  'Indo-Chinese': [
    'Schezwan,Hakka,Manchurian,Chilli Garlic,Singapore,Burnt Garlic,Hot Pot,Kung Pao,Black Pepper,Sweet and Sour,Hunan,Triple',
    'Veg Noodles,Veg Fried Rice,Paneer,Mushroom,Gobi,Baby Corn,Chicken Noodles*,Chicken Fried Rice*,Chicken*,Prawns*', 190],
  Thalis: [
    'Maharaja,Maharani,Nawabi,Rajputana,Punjabi,Gujarati,Marwari,Bengali,Kashmiri,Awadhi,Deccan,Mewari',
    'Veg Thali,Jain Thali,Paneer Thali,Mini Thali,Deluxe Thali,Festive Thali,Satvik Thali,Chicken Thali*,Mutton Thali*,Fish Thali*', 320],
  Desserts: [
    'Kesar,Pista,Rose,Malai,Shahi,Chocolate,Mango,Anjeer,Badam,Coconut,Elaichi,Gulkand',
    'Gulab Jamun,Rasmalai,Kulfi,Kheer,Phirni,Halwa,Rabri,Barfi,Falooda,Shrikhand', 110],
  Beverages: [
    'Kesar,Rose,Mango,Mint,Masala,Elaichi,Badam,Lemon,Jamun,Saffron Pista,Ginger,Paan',
    'Lassi,Chaas,Thandai,Sharbat,Milkshake,Cooler,Soda,Iced Tea,Smoothie,Mojito', 70],
};

export const categories = Object.keys(CATEGORIES);
export const products = [];

let id = 1;
for (const [category, [styles, bases, price]] of Object.entries(CATEGORIES)) {
  bases.split(',').forEach((raw, b) => {
    const veg = !raw.endsWith('*');
    const base = raw.replace('*', '');
    styles.split(',').forEach((style, s) => {
      const name = `${style} ${base}`;
      products.push({
        id: id++, name, base, category, veg,
        price: Math.round((price * (1 + ((b * 7 + s * 3) % 11) / 20) + (veg ? 0 : 60)) / 5) * 5 - 1,
        description: `${base} in our ${style.toLowerCase()} preparation, made fresh to order.`,
        spice: ['Desserts', 'Beverages', 'Breads'].includes(category) ? 0 : 1 + ((b + s) % 3),
        popularity: (id * 137) % 1000,
      });
    });
  });
}
export const byId = new Map(products.map((p) => [p.id, p]));
