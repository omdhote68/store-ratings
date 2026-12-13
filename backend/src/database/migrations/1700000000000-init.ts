import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1700000000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE user_role AS ENUM ('ADMIN', 'USER', 'STORE_OWNER')`);

    await q.query(`
      CREATE TABLE users (
        id            SERIAL PRIMARY KEY,
        name          VARCHAR(60)  NOT NULL CHECK (char_length(name) >= 20),
        email         VARCHAR(254) NOT NULL,
        password_hash VARCHAR(72)  NOT NULL,
        address       VARCHAR(400) NOT NULL,
        role          user_role    NOT NULL DEFAULT 'USER',
        token_version INTEGER      NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
        updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE UNIQUE INDEX users_email_unique ON users (lower(email))`);
    await q.query(`CREATE INDEX users_role_idx ON users (role)`);
    await q.query(`CREATE INDEX users_name_idx ON users (name)`);

    await q.query(`
      CREATE TABLE stores (
        id         SERIAL PRIMARY KEY,
        name       VARCHAR(60)  NOT NULL CHECK (char_length(name) >= 20),
        email      VARCHAR(254) NOT NULL,
        address    VARCHAR(400) NOT NULL,
        owner_id   INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ  NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE UNIQUE INDEX stores_email_unique ON stores (lower(email))`);
    await q.query(`CREATE INDEX stores_name_idx ON stores (name)`);

    await q.query(`
      CREATE TABLE ratings (
        id         SERIAL PRIMARY KEY,
        user_id    INTEGER     NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
        store_id   INTEGER     NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        value      SMALLINT    NOT NULL CHECK (value BETWEEN 1 AND 5),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT ratings_user_store_unique UNIQUE (user_id, store_id)
      )`);
    await q.query(`CREATE INDEX ratings_store_idx ON ratings (store_id)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE ratings`);
    await q.query(`DROP TABLE stores`);
    await q.query(`DROP TABLE users`);
    await q.query(`DROP TYPE user_role`);
  }
}
