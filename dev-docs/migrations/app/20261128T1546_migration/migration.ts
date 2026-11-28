#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/21a5aa622371ef8d21b402cc35d9e2a6c7b2092714e78ee1d36ab77962ab3012/contract';
import endContract from '../../snapshots/21a5aa622371ef8d21b402cc35d9e2a6c7b2092714e78ee1d36ab77962ab3012/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/3ab876b570367ba534b5da46b29b6ee8396c2f3baff9bf13c4542522f52408ef/contract';
import startContract from '../../snapshots/3ab876b570367ba534b5da46b29b6ee8396c2f3baff9bf13c4542522f52408ef/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'UserOrganizations',
        constraint: 'UserOrganizations_role_check_8ddc8756',
      }),
      this.setDefault({
        schema: 'public',
        table: 'UserOrganizations',
        column: col('role', 'text', {
          default: lit('invited'),
          codecRef: { codecId: 'pg/text@1' },
        }),
        operationClass: 'widening',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'UserOrganizations',
        constraint: 'UserOrganizations_role_check_785ad40c',
        expression: sql`"role" IN ('owner', 'editor', 'contributor', 'viewer', 'invited')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
