import fs from 'fs';
import path from 'path';
import type { StoreDatabase } from '../types/index.ts';
import { logger } from '../utils/logger.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function createEmptyDb(): StoreDatabase {
  return {
    users: [],
    categories: [],
    products: [],
    carts: [],
    orders: [],
    reviews: [],
    coupons: [],
    wishlists: [],
    processedWebhooks: [],
  };
}

class TransactionalStore {
  private db: StoreDatabase = createEmptyDb();
  private initialized = false;
  private txChain: Promise<unknown> = Promise.resolve();

  private ensureDir(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  public init(): void {
    if (this.initialized) return;
    this.ensureDir();
    if (fs.existsSync(STORE_FILE)) {
      try {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
        this.db = {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          categories: Array.isArray(parsed.categories) ? parsed.categories : [],
          products: Array.isArray(parsed.products) ? parsed.products : [],
          carts: Array.isArray(parsed.carts) ? parsed.carts : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
          coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
          wishlists: Array.isArray(parsed.wishlists) ? parsed.wishlists : [],
          processedWebhooks: Array.isArray(parsed.processedWebhooks) ? parsed.processedWebhooks : [],
        };
      } catch (err) {
        logger.error('Failed to read store.json, starting clean', {
          error: err instanceof Error ? err.message : String(err),
        });
        this.db = createEmptyDb();
      }
    } else {
      this.db = createEmptyDb();
      this.persist(this.db);
    }
    this.initialized = true;
  }

  private persist(data: StoreDatabase): void {
    this.ensureDir();
    const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  }

  /**
   * Returns a read-only snapshot clone so callers cannot mutate state outside a transaction.
   */
  public read(): StoreDatabase {
    this.init();
    return structuredClone(this.db);
  }

  /**
   * Serializes mutations inside an async mutex transaction with rollback on error.
   * Guarantees strict consistency (e.g. concurrent checkout for the last unit of stock).
   */
  public withTransaction<T>(fn: (draft: StoreDatabase) => T | Promise<T>): Promise<T> {
    this.init();
    const run = async (): Promise<T> => {
      const workingCopy = structuredClone(this.db);
      const result = await fn(workingCopy);
      this.persist(workingCopy);
      this.db = workingCopy;
      return result;
    };

    const next = this.txChain.then(run, run);
    this.txChain = next.catch(() => undefined);
    return next;
  }

  public isEmpty(): boolean {
    this.init();
    return this.db.users.length === 0 && this.db.products.length === 0;
  }

  public reset(nextDb: StoreDatabase): void {
    this.ensureDir();
    this.persist(nextDb);
    this.db = structuredClone(nextDb);
    this.initialized = true;
  }
}

export const db = new TransactionalStore();
