import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { RpcClient, compareSimulations, decodeSimulationResponse } from '@soroscope/core';
import { friendbotUrlFor, fundWithFriendbot, sendInvocation } from '@soroscope/invoke';
import { Contract, Keypair, Networks, nativeToScVal, xdr } from '@stellar/stellar-sdk';
import { beforeAll, describe, expect, it } from 'vitest';
import { entryKey, forkAt, recordFork, runPastFork, type ForkCall } from '../../src';

// Real testnet, real deployed fixture contract (see packages/test-utils/scripts/deploy-fixture-contract.mjs).
const FIXTURE = JSON.parse(
  readFileSync(resolve(__dirname, '../../../test-utils/fixtures/fixture-contract.json'), 'utf8'),
) as { contractId: string };
const PASS = Networks.TESTNET;
// One provider: a recording reads the simulation and the entries at the same ledger.
const rpc = new RpcClient({ url: 'https://soroban-testnet.stellar.org', timeoutMs: 60_000 });
const signer = Keypair.random();
// A key of our own, so nothing else writes it while the test runs.
const KEY = `past_${Date.now().toString(36)}`;

const put = (val: number) =>
  sendInvocation({
    rpc,
    signer,
    networkPassphrase: PASS,
    build: (b) =>
      b.addOperation(
        new Contract(FIXTURE.contractId).call(
          'put',
          xdr.ScVal.scvSymbol(KEY),
          nativeToScVal(BigInt(val), { type: 'i128' }),
        ),
      ),
  });

const get: ForkCall = {
  contractId: FIXTURE.contractId,
  fn: 'get',
  args: [xdr.ScVal.scvSymbol(KEY).toXDR('base64')],
};

const valueOf = (v: unknown): bigint => {
  const s = v as { type: string; value: bigint } | null;
  if (s?.type !== 'i128') throw new Error(`expected an i128, got ${JSON.stringify(s)}`);
  return s.value;
};

describe('forking testnet at a ledger whose state has since been overwritten', () => {
  let recording: Awaited<ReturnType<typeof recordFork>>;

  beforeAll(async () => {
    await fundWithFriendbot(friendbotUrlFor(PASS)!, signer.publicKey());
    await put(1);
    // The network's own answer and state at this ledger: the value is 1.
    recording = await recordFork({ rpc, networkPassphrase: PASS, source: signer.publicKey() }, [
      get,
    ]);
    // Then overwrite it, so the entry today is not the one at that ledger.
    await put(2);
  }, 240_000);

  it('rebuilds the old value from the ledger metadata and gives the answer from then', async () => {
    const then = recording.calls[0]!;
    expect(valueOf(decodeSimulationResponse(then.live).returnValue)).toBe(1n);

    const fork = await forkAt(
      { rpc, networkPassphrase: PASS, source: signer.publicKey(), ledger: then.ledger },
      [get],
    );
    // The stored value changed after the ledger, so it had to come from the metadata.
    expect(fork.ledgersRead).toBeGreaterThan(1);
    const recorded = new Map(then.entries.map((e) => [entryKey(e), e]));
    expect(fork.entries.map(entryKey).sort()).toEqual([...recorded.keys()].sort());
    for (const e of fork.entries) {
      expect(e.xdr).toBe(recorded.get(entryKey(e))!.xdr);
      expect(e.lastModifiedLedgerSeq).toBe(recorded.get(entryKey(e))!.lastModifiedLedgerSeq);
    }

    const [result] = runPastFork(fork);
    expect(valueOf(result!.local.report.returnValue)).toBe(1n);
    expect(compareSimulations(decodeSimulationResponse(then.live), result!.local.report)).toEqual(
      [],
    );
  });

  it('while the network today answers with the new value', async () => {
    const now = await recordFork({ rpc, networkPassphrase: PASS, source: signer.publicKey() }, [
      get,
    ]);
    expect(valueOf(decodeSimulationResponse(now.calls[0]!.live).returnValue)).toBe(2n);
  });
});
