import { buildSeedDatabase } from './seed.ts';
import { db } from './store.ts';
import { logger } from '../utils/logger.ts';

const seeded = buildSeedDatabase();
db.reset(seeded);
logger.info('Force-seeded Kestrel Goods database', {
  users: seeded.users.length,
  categories: seeded.categories.length,
  products: seeded.products.length,
  orders: seeded.orders.length,
});
console.log('Seeded 3 users, 3 categories, 32 products, 3 coupons, 6 orders, and 4 reviews.');
