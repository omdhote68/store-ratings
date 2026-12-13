import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { Rating } from '../ratings/rating.entity';
import { Store } from '../stores/store.entity';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';
import { databaseOptions } from './options';

/** Demo data only. Every account uses the password below. */
const PASSWORD = 'Password@123';

async function main() {
  const db = await new DataSource(databaseOptions()).initialize();
  const users = db.getRepository(User);

  if (await users.count()) {
    console.log('Users already exist, skipping seed');
    return db.destroy();
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const add = (name: string, email: string, address: string, role: Role) =>
    users.save({ name, email, address, role, passwordHash });

  await add('System Administrator One', 'admin@example.com', '1 Admin Road, Pune', Role.ADMIN);
  const owner1 = await add('Rajesh Kumar Store Owner', 'owner1@example.com', '12 MG Road, Pune', Role.STORE_OWNER);
  const owner2 = await add('Priya Sharma Store Owner', 'owner2@example.com', '44 FC Road, Pune', Role.STORE_OWNER);
  const user1 = await add('Ananya Deshpande Customer', 'user1@example.com', '7 Baner Road, Pune', Role.USER);
  const user2 = await add('Vikram Malhotra Customer', 'user2@example.com', '19 Aundh Road, Pune', Role.USER);

  const [s1, s2] = await db.getRepository(Store).save([
    { name: 'Green Valley Grocery Mart', email: 'greenvalley@example.com', address: '12 MG Road, Pune', ownerId: owner1.id },
    { name: 'Sunrise Electronics and Appliances', email: 'sunrise@example.com', address: '44 FC Road, Pune', ownerId: owner2.id },
    { name: 'The Corner Book and Stationery', email: 'cornerbooks@example.com', address: '3 Camp Street, Pune', ownerId: null },
  ]);

  await db.getRepository(Rating).save([
    { userId: user1.id, storeId: s1.id, value: 5 },
    { userId: user2.id, storeId: s1.id, value: 4 },
    { userId: user1.id, storeId: s2.id, value: 3 },
  ]);

  console.log(`Seeded demo data. Sign in as admin@example.com / ${PASSWORD}`);
  await db.destroy();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
