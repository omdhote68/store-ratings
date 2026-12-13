import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveUserNameLimits1700000000001 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE users ALTER COLUMN name TYPE TEXT`);
    await q.query(`ALTER TABLE users DROP CONSTRAINT users_name_check`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE users ALTER COLUMN name TYPE VARCHAR(60)`);
    await q.query(`ALTER TABLE users ADD CONSTRAINT users_name_check CHECK (char_length(name) >= 20)`);
  }
}
