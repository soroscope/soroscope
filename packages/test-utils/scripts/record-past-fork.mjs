#!/usr/bin/env node
// Records the evidence that @soroscope/testing can fork MAINNET at a past ledger.
//
// fork-mainnet-protocol-30.json holds calls recorded live at three ledgers, with the
// exact entries each touched, read at the time. This script goes back to those ledgers
// later: `forkAt` rebuilds the same entries from today's state and the ledgers'
// metadata, without using the old recording. The engine test then requires the rebuilt
// entries to equal the ones read at the time, and the calls run on them to give the
// network's own answer from then.
//
// It also records today's value of the same entries, so the test can show that running
// on today's state instead gives a different answer (the comparison has teeth).
//
// Must run while the provider still holds the ledgers between then and now (its
// getLedgers reach; `soroscope probe` shows it). Read-only: no key or funds are used.
//
// Needs: network access and `pnpm --filter @soroscope/core --filter @soroscope/testing build`.
// Usage: node packages/test-utils/scripts/record-past-fork.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const packages = resolve(here, '../..');
const RPC = 'https://mainnet.sorobanrpc.com';
const AGAINST = 'fork-mainnet-protocol-30.json';

const require = createRequire(resolve(packages, 'testing/package.json'));
const sdk = require('@stellar/stellar-sdk');
const { RpcClient, compareSimulations, decodeSimulationResponse } = await import(
  resolve(packages, 'core/dist/index.js')
);
const { forkAt, runPastFork } = await import(resolve(packages, 'testing/dist/index.js'));

const fixtures = resolve(packages, 'testing/tests/fixtures');
const recording = JSON.parse(readFileSync(resolve(fixtures, AGAINST), 'utf8'));
const rpc = new RpcClient({ url: RPC, timeoutMs: 120000 });

const byLedger = new Map();
for (const c of recording.calls) {
  if (!byLedger.has(c.ledger)) byLedger.set(c.ledger, []);
  byLedger.get(c.ledger).push(c);
}

const forks = [];
for (const [ledger, calls] of byLedger) {
  const started = Date.now();
  const fork = await forkAt(
    {
      rpc,
      networkPassphrase: recording.networkPassphrase,
      source: recording.source,
      ledger,
      maxLedgers: 400,
    },
    calls.map((c) => ({ contractId: c.contractId, fn: c.fn, args: c.args })),
  );
  // Today's value of the same entries: the keys the recorded calls touched.
  const keys = [
    ...new Set(
      calls.flatMap((c) => {
        const { footprint } = sdk.xdr.SorobanTransactionData.fromXDR(
          c.live.transactionData,
          'base64',
        ).resources;
        return [...footprint.readOnly, ...footprint.readWrite].map((k) => k.toXDR('base64'));
      }),
    ),
  ];
  const today = await rpc.call('getLedgerEntries', { keys });
  const results = runPastFork(fork);
  results.forEach((r, i) => {
    const d = compareSimulations(decodeSimulationResponse(calls[i].live), r.local.report);
    console.log(
      `  ledger ${ledger} ${r.call.fn.padEnd(24)} ${d.length === 0 ? 'identical to the answer from then' : 'DIFFERS ' + JSON.stringify(d.map((x) => x.field))}`,
    );
  });
  console.log(
    `ledger ${ledger}: ${fork.entries.length} entries rebuilt from ${fork.ledgersRead} ledgers in ${Math.round((Date.now() - started) / 1000)}s`,
  );
  forks.push({ ...fork, todayEntries: today.entries ?? [] });
}

const out = resolve(fixtures, 'fork-mainnet-past-ledgers.json');
writeFileSync(
  out,
  `${JSON.stringify(
    {
      provenance: {
        tool: 'packages/test-utils/scripts/record-past-fork.mjs',
        recordedAt: new Date().toISOString(),
        node: process.version,
        endpoint: RPC,
        method: 'getLedgerEntries + getLedgers (ledger metadata) + simulateTransaction',
        network: 'mainnet',
        against: AGAINST,
        note: `State at past ledgers rebuilt from today's state and ledger metadata, without reading ${AGAINST}. todayEntries is the same entries' value when this was recorded.`,
      },
      forks,
    },
    null,
    2,
  )}\n`,
);
console.log(`wrote ${forks.length} forks to ${out}`);
