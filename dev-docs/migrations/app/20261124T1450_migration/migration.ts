#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3a4af187cfbc2f5c9921cb5133bd6d6a565d6271c6dce1107af0451caf967cf0/contract';
import startContract from '../../snapshots/3a4af187cfbc2f5c9921cb5133bd6d6a565d6271c6dce1107af0451caf967cf0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/3ab876b570367ba534b5da46b29b6ee8396c2f3baff9bf13c4542522f52408ef/contract';
import endContract from '../../snapshots/3ab876b570367ba534b5da46b29b6ee8396c2f3baff9bf13c4542522f52408ef/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Media',
        columns: [
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mimeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ownerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('size', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('storageKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('avatarId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Media',
        constraint: 'Media_storageKey_key',
        columns: ['storageKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_avatarId_key',
        columns: ['avatarId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Media',
        index: 'Media_ownerId_idx_e2d0c1ef',
        columns: ['ownerId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Media',
        foreignKey: {
          name: 'Media_ownerId_fkey',
          columns: ['ownerId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'User',
        foreignKey: {
          name: 'User_avatarId_fkey',
          columns: ['avatarId'],
          references: { schema: 'public', table: 'Media', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
