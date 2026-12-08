# @soroscope/testing

Run contract calls against **live network state** on the in-process engine, and check the engine against the network.

| Status | |
|---|---|
| Maturity | **preview**: calls are recorded against a live network and replayed offline; a past ledger can be forked while the provider holds the ledgers in between |
| Published | no (private on purpose: it stays in preview until the engine is checked on more than the recorded calls) |

## How it works

```ts
import { recordFork, replayFork } from '@soroscope/testing';

// Once, with a network: ask Stellar RPC to simulate each call (which tells us what it touches),
// then read exactly those ledger entries at the same ledger.
const recording = await recordFork({ rpc, networkPassphrase, source: 'G...' }, [
  { contractId: USDC, fn: 'transfer', args: [from, to, amount] },
]);

// Any time, with no network: run the call on the engine against that exact state.
for (const r of replayFork(recording)) {
  r.differences; // [] when the engine gave the network's own answer
}
```

`forkAndCompare(options, calls)` does both for an ad hoc check. Tests should record once and replay the recording, so they do not depend on the network. Each call runs on a fresh ledger holding only what it touched, as the account it was recorded as.

## Forking a past ledger

```ts
import { forkAt, runPastFork } from '@soroscope/testing';

const fork = await forkAt({ rpc, networkPassphrase, source: 'G...', ledger: 65800695 }, calls);
runPastFork(fork); // each call on the state as it stood when that ledger closed
runPastFork(fork, { carryState: true }); // in order, each call's writes kept for the next
```

RPC only serves today's entries, so `forkAt` works back from them through the ledgers' metadata (`getLedgers`): each entry's last change holds the value before it, until one is at or before the ledger; an entry that changes often is found by reading forward from the ledger instead. The calls' entries are found from a simulation today, then from running them on the rebuilt state. `fork` is plain JSON.

It reports what it could not rebuild exactly: `settingsFromToday` (the state size window, which sets rent and write fee rates, and the eviction iterator; the metadata never shows them change), `ttlFromToday` (TTL entries cannot be read on their own), `assumedAbsent` (entries absent today and not seen then). `maxLedgers` (default 100) caps the metadata read, about 1 to 5 MB a ledger on mainnet.

## What it has been checked against

[`record-fork-parity.mjs`](../test-utils/scripts/record-fork-parity.mjs) records from **live mainnet**, once per protocol: [protocol 29](./tests/fixtures/fork-mainnet-protocol-29.json) and [protocol 30](./tests/fixtures/fork-mainnet-protocol-30.json). On both, the engine reproduces the network's own answer on all five calls: outcome, return value, instructions, bytes read and written, footprint and resource fee.

| Call | What it exercises |
|---|---|
| XLM `name` | the native asset contract |
| XLM `balance` | a classic account entry |
| USDC `balance` | a classic trustline |
| USDC `transfer` | two trustlines written |
| Soroswap `router_get_amounts_out` | a cross-contract call into a second contract, with real WASM and pool state |

**A past ledger, on mainnet.** [`record-past-fork.mjs`](../test-utils/scripts/record-past-fork.mjs) forked the protocol 30 recording's three ledgers again five days later, from that day's state, into [a separate fixture](./tests/fixtures/fork-mainnet-past-ledgers.json). Every entry equals the one read at the time, byte for byte, including the Soroswap pool's reserves (rebuilt by reading 24 ledgers), and all five calls give the network's own answer from then. Run on the pool's state of that later day instead, the router call does not, so the check can fail. A live testnet test writes a value, records it, overwrites it, and requires the fork of the earlier ledger to return the old one.

The comparison has teeth: it caught a real bug while this was being built. `getLedgerEntries` returns a sponsored entry's sponsorship in a separate `extXdr` field; without it every sponsored account and trustline is 44 bytes smaller locally. A test strips it and requires the comparison to fail.

## Limits

- A past ledger can be forked only as far back as the provider's `getLedgers` reaches. Two network settings keep today's value, and so does a contract entry's TTL unless a ledger read shows the old one; the fork lists both.
- A call whose live simulation fails, or touches archived entries that must be restored first, cannot be recorded: there is no footprint to fetch.
- Only entry types the engine executes against are loaded (account, trustline, contract data and code, config settings).
- `forkAt` needs each call to succeed when simulated today, to find where to start.
