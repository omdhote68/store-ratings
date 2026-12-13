import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './options';

async function main() {
  const db = await new DataSource(databaseOptions()).initialize();
  const applied = await db.runMigrations();
  console.log(applied.length ? `Applied: ${applied.map((m) => m.name).join(', ')}` : 'Database is up to date');
  await db.destroy();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
