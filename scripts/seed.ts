import { config } from '../src/config.js';
import { createPool } from '../src/infra/db.js';
import { seedCalls } from '../tests/support/seed.js';

// npm run db:seed              100 mil chamadas / 100,000 calls
// npm run db:seed -- 1000000   quantas quiser / as many as you want
const amount = Number(process.argv[2] ?? 100_000);
if (!Number.isInteger(amount) || amount < 1) throw new Error('The amount must be a positive integer');

const pool = createPool(config.databaseUrl);
try {
  await seedCalls(pool, amount);
  console.log(`${amount.toLocaleString('en-US')} chamadas criadas / calls inserted`);
} finally {
  await pool.end();
}
