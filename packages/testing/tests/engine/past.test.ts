import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compareSimulations, decodeSimulationResponse } from '@soroscope/core';
import type { LiveLedgerEntry } from '@soroscope/dev';
import { describe, expect, it } from 'vitest';
import { entryKey, runPastFork, type ForkRecording, type PastFork } from '../../src';

// fork-mainnet-protocol-30.json was recorded live from MAINNET on 2026-12-03: calls at three
// ledgers, each with the exact entries it touched, read at that moment.
// fork-mainnet-past-ledgers.json was recorded days later by
// packages/test-utils/scripts/record-past-fork.mjs: `forkAt` went back to the same ledgers and
// rebuilt the state from that day's state and the ledgers' metadata, without reading the first
// file. The two were made independently, so agreeing is evidence, not an echo.
const fixtures = resolve(__dirname, '../fixtures');
const then = JSON.parse(
  readFileSync(resolve(fixtures, 'fork-mainnet-protocol-30.json'), 'utf8'),
) as ForkRecording;
const past = JSON.parse(
  readFileSync(resolve(fixtures, 'fork-mainnet-past-ledgers.json'), 'utf8'),
) as {
  provenance: { against: string; recordedAt: string };
  forks: (PastFork & { todayEntries: LiveLedgerEntry[] })[];
};

const callsAt = (ledger: number) => then.calls.filter((c) => c.ledger === ledger);
const settingId = (e: { xdr: string }): number => Buffer.from(e.xdr, 'base64').readInt32BE(4);

it('was rebuilt later, against the recording it is checked with', () => {
  expect(past.provenance.against).toBe('fork-mainnet-protocol-30.json');
  expect(Date.parse(past.provenance.recordedAt)).toBeGreaterThan(Date.parse('2026-12-04'));
  expect(past.forks.map((f) => f.ledger)).toEqual([...new Set(then.calls.map((c) => c.ledger))]);
});

describe.each(past.forks.map((f) => [f.ledger, f] as const))(
  'forking mainnet at ledger %i',
  (_, fork) => {
    const calls = callsAt(fork.ledger);

    it('has the ledger, protocol and close time of the time', () => {
      expect(fork.protocolVersion).toBe(then.protocolVersion);
      for (const c of calls) expect(fork.closeTime).toBe(c.closeTime);
    });

    it('rebuilt every entry the calls touched, byte for byte as it was read then', () => {
      const recorded = new Map(calls.flatMap((c) => c.entries).map((e) => [entryKey(e), e]));
      expect(fork.entries.map(entryKey).sort()).toEqual([...recorded.keys()].sort());
      for (const e of fork.entries) {
        const r = recorded.get(entryKey(e))!;
        expect(e.xdr).toBe(r.xdr);
        expect(e.lastModifiedLedgerSeq).toBe(r.lastModifiedLedgerSeq);
        expect(e.extXdr).toBe(r.extXdr);
        // A TTL the metadata did not show is today's, and the fork says so.
        if (!fork.ttlFromToday.includes(entryKey(e))) {
          expect(e.liveUntilLedgerSeq).toBe(r.liveUntilLedgerSeq);
        }
      }
      expect(fork.absent).toEqual([]);
      expect(fork.assumedAbsent).toEqual([]);
    });

    it('has the network settings of the time, except the two the metadata cannot show', () => {
      expect(fork.settingsFromToday).toEqual([12, 13]);
      expect(fork.configEntries.map(settingId)).toEqual(then.configEntries.map(settingId));
      for (const [i, e] of fork.configEntries.entries()) {
        if (fork.settingsFromToday.includes(settingId(e))) continue;
        expect(e).toEqual(then.configEntries[i]);
      }
    });

    const results = runPastFork(fork);
    for (const [i, r] of results.entries()) {
      it(`${r.call.fn}: gives the network's own answer from then`, () => {
        expect(r.local.report.ok).toBe(true);
        expect(
          compareSimulations(decodeSimulationResponse(calls[i]!.live), r.local.report),
        ).toEqual([]);
      });
    }
  },
);

describe('a ledger whose state has changed since', () => {
  const fork = past.forks.find((f) => f.calls.some((c) => c.fn === 'router_get_amounts_out'))!;
  const live = callsAt(fork.ledger)[0]!.live;

  it('needed the ledger metadata: an entry it touches changed after the ledger', () => {
    expect(fork.todayEntries.some((e) => e.lastModifiedLedgerSeq > fork.ledger)).toBe(true);
    expect(fork.ledgersRead).toBeGreaterThan(1);
  });

  it("has teeth: on today's state instead, the answer from then is not reproduced", () => {
    const today = new Map(fork.todayEntries.map((e) => [entryKey(e), e]));
    const onToday: PastFork = {
      ...fork,
      entries: fork.entries.map((e) => today.get(entryKey(e)) ?? e),
    };
    const fields = compareSimulations(
      decodeSimulationResponse(live),
      runPastFork(onToday)[0]!.local.report,
    ).map((d) => d.field);
    expect(fields).toContain('returnValue');
  });
});

describe('carrying state from one call to the next', () => {
  const fork = past.forks.find((f) => f.calls.some((c) => c.fn === 'transfer'))!;
  const transfer = fork.calls.find((c) => c.fn === 'transfer')!;
  const usdc = transfer.contractId;
  // The holder's USDC balance (balance is called on two tokens: XLM, then USDC).
  const balance = fork.calls.find((c) => c.fn === 'balance' && c.contractId === usdc)!;
  const sequence: PastFork = { ...fork, calls: [transfer, balance] };

  const amount = (r: ReturnType<typeof runPastFork>[number]): bigint => {
    const v = r.local.report.returnValue;
    if (v?.type !== 'i128') throw new Error(`expected an i128 balance, got ${v?.type}`);
    return v.value;
  };

  it("keeps a transfer's writes for the next call", () => {
    const [sent, after] = runPastFork(sequence, { carryState: true });
    expect(sent!.local.committed).toBe(true);
    const [, untouched] = runPastFork(sequence);
    // The transfer moves 1 stroop of USDC away from the holder.
    expect(amount(untouched!) - amount(after!)).toBe(1n);
  });

  it('without carryState, each call sees the ledger as it was', () => {
    const [, untouched] = runPastFork(sequence);
    const original = runPastFork({ ...fork, calls: [balance] })[0]!;
    expect(amount(untouched!)).toBe(amount(original));
    expect(untouched!.local.committed).toBe(false);
  });
});
