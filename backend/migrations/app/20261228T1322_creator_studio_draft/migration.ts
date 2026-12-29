#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/a0700e0db85fbc224c14efcb5b9829f1bdaa7df5bf2256dde040adab39f475da/contract';
import startContract from '../../snapshots/a0700e0db85fbc224c14efcb5b9829f1bdaa7df5bf2256dde040adab39f475da/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ee1e5e7396bcd65c86a65d8ba78f1a1d821310af1fe6afd25113604e24ce6f40/contract';
import endContract from '../../snapshots/ee1e5e7396bcd65c86a65d8ba78f1a1d821310af1fe6afd25113604e24ce6f40/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'PostModerationStatus',
        value: 'Draft',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
