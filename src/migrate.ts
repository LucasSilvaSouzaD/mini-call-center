import { config } from './config.js';
import { createPool } from './infra/db.js';
import { migrate, resetDatabase } from './infra/migrations.js';

const pool = createPool(config.databaseUrl);
try {
  if (process.argv.includes('--reset')) {
    const { hostname } = new URL(config.databaseUrl);
    if (!['localhost', '127.0.0.1'].includes(hostname)) {
      throw new Error(`Refusing to reset a database on "${hostname}"`);
    }
    await resetDatabase(pool);
    console.log('Banco limpo / Database cleared');
  }
  const applied = await migrate(pool);
  console.log(applied.length ? `Criado / Applied: ${applied.join(', ')}` : 'Nada a fazer / Nothing to apply');
} finally {
  await pool.end();
}
