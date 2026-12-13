import { DataSourceOptions } from 'typeorm';
import { env } from '../config/env';
import { Rating } from '../ratings/rating.entity';
import { Store } from '../stores/store.entity';
import { User } from '../users/user.entity';
import { Init1700000000000 } from './migrations/1700000000000-init';
import { RemoveUserNameLimits1700000000001 } from './migrations/1700000000001-remove-user-name-limits';

export const databaseOptions = (): DataSourceOptions => ({
  type: 'postgres',
  url: env.databaseUrl,
  entities: [User, Store, Rating],
  migrations: [Init1700000000000, RemoveUserNameLimits1700000000001],
  synchronize: false,
});
