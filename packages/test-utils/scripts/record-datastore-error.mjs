#!/usr/bin/env node
// Records what SDF testnet RPC answers to a getLedgers older than its window
// when its datastore backend cannot be built. Seen from 2026-11-11. It is a
// provider fault that may be fixed at any time, so this script refuses to
// overwrite the fixture with a different answer, and it is kept apart from
// record-rpc.mjs.
//
// Usage: node scripts/record-datastore-error.mjs
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../../core/tests/fixtures/rpc-datastore-error.json');
const url = 'https://soroban-testnet.stellar.org';

const post = (method, params) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, ...(params ? { params } : {}) }),
    signal: AbortSignal.timeout(30000),
  });

const health = (await (await post('getHealth')).json()).result;
const params = { startLedger: health.oldestLedger - 100000, pagination: { limit: 1 } };
const capturedAtMs = Date.now();
const res = await post('getLedgers', params);
const bodyText = await res.text();

if (!bodyText.includes('error fetching ledgers from datastore')) {
  console.error(`${url} no longer answers with a datastore error; fixture left as it is.`);
  console.error(bodyText.slice(0, 300));
  process.exit(1);
}

const sample = {
  label: 'getLedgers below the window, datastore backend fails',
  url,
  request: { jsonrpc: '2.0', id: 1, method: 'getLedgers', params },
  httpStatus: res.status,
  headers: { 'content-type': res.headers.get('content-type') },
  bodyText,
  capturedAtMs,
};
const provenance = {
  tool: 'packages/test-utils/scripts/record-datastore-error.mjs',
  node: process.version,
  recordedAt: new Date().toISOString(),
};
writeFileSync(out, JSON.stringify({ provenance, samples: [sample] }, null, 2) + '\n');
console.log(`wrote ${out}`);
