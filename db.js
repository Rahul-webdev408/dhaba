// Where orders are kept: MongoDB when MONGODB_URI is set (hosting), otherwise a local file.
import fs from 'node:fs';
import path from 'node:path';

export async function openStore(file) {
  if (process.env.MONGODB_URI) {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
    await client.connect();
    const collection = client.db('desidhaba').collection('orders');
    const orders = await collection.find({}, { projection: { _id: 0 } }).sort({ createdAt: 1 }).toArray();
    console.log(`Orders are saved in MongoDB (${orders.length} loaded).`);
    return { orders, save: (order) => collection.replaceOne({ id: order.id }, order, { upsert: true }) };
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const orders = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  console.log('Orders are saved in data/orders.json on this computer.');
  return {
    orders,
    async save() {
      fs.writeFileSync(file + '.tmp', JSON.stringify(orders, null, 2));
      fs.renameSync(file + '.tmp', file);
    },
  };
}
