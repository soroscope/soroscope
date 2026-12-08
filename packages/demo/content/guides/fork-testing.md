---
title: Test against live state
description: Record a contract call's real mainnet or testnet state once, then replay it offline on the in-process engine and check it against the network's own answer.
---

`@soroscope/testing` runs a contract call against **real ledger state** without a network at test time, and tells you whether the local engine gave the answer the network gave.

> **Status: preview.** Calls are recorded against a live network and replayed offline, and a past ledger can be forked while the provider still holds the ledgers in between. `@soroscope/testing` is not on npm yet; it is published once the engine has proved itself on more than the recorded calls.

## Record once, replay anywhere

```ts
import { recordFork, replayFork } from '@soroscope/testing'

// Once, with a network: ask Stellar RPC to simulate each call (which tells us what
// it touches), then read exactly those ledger entries at the same ledger.
const recording = await recordFork({ rpc, networkPassphrase, source: 'G...' }, [
  { contractId: USDC, fn: 'transfer', args: [from, to, amount] },
])

// Any time, with no network: run the call on the engine against that exact state.
for (const r of replayFork(recording)) {
  r.differences // [] when the engine gave the network's own answer
}
```

Save `recording` as JSON next to your tests. A test that records on every run depends on public infrastructure and will flake; a test that replays a recording does not.

`forkAndCompare(options, calls)` does both in one step, for an ad hoc check.

Each call runs on a fresh ledger holding only what it touched, as the account it was recorded as.

## Fork a past ledger

```ts
import { forkAt, runPastFork } from '@soroscope/testing'

// With a network: rebuild every entry the calls touch as it stood when ledger 65800695 closed.
const fork = await forkAt({ rpc, networkPassphrase, source: 'G...', ledger: 65800695 }, [
  { contractId: SOROSWAP_ROUTER, fn: 'router_get_amounts_out', args: [amountIn, path] },
])

// With no network: run the calls on that state.
for (const r of runPastFork(fork)) {
  r.local.report.returnValue // what the call returned at that ledger
}
```

Stellar RPC only serves today's ledger entries, so `forkAt` works back from them. Each entry carries the ledger it last changed in; if that is after the one you asked for, that ledger's metadata (`getLedgers`) holds the value just before the change, and it steps back until it reaches your ledger. An entry that changes often, such as a pool's reserves, is found sooner by reading forward from your ledger to its next change. The network settings, the protocol and the close time come from the same metadata.

Which entries a call touches is first taken from a simulation today, then from running the call on the rebuilt state until nothing new turns up, because at an old ledger a call can touch other entries.

`fork` is plain JSON: save it next to your tests like a recording. `runPastFork(fork, { carryState: true })` runs the calls in order on one ledger and keeps each call's writes for the next, so a test can transfer and then read the balance it left.

What you need to know:

- **The provider must still hold the ledgers in between.** Most public providers keep about seven days of `getLedgers`; some keep far more (`soroscope probe` shows each one's reach). Each ledger is 1 to 5 MB on mainnet; `maxLedgers` (default 100) caps how many are read, and `PastStateUnavailableError` names the entries that could not be rebuilt within it.
- **Two network settings keep today's value**, because the metadata does not record their changes: the live Soroban state size window, which sets the rent and write fee rates, and the eviction iterator, which simulation does not use. `fork.settingsFromToday` lists them.
- **A contract entry's TTL is today's** unless a ledger that was read shows it from then: RPC will not return TTL entries on their own. `fork.ttlFromToday` lists those entries. It matters only when a call extends a TTL or an entry had expired.
- An entry that does not exist today is taken to have been absent then too, unless a ledger that was read shows otherwise; `fork.assumedAbsent` lists those.

Checked against mainnet: the five recorded calls below were forked again five days after they were recorded, at the same ledgers. Every entry came back byte for byte as it was read at the time, including the Soroswap pool's reserves, which had changed hundreds of times since, and every call gave the network's own answer from then.

## What a difference means

`differences` lists every field where the engine disagrees with the network: outcome, return value, instructions, bytes read and written, footprint, resource fee. An empty list means all of them matched. Anything else is either a bug in the engine or a change in the network's cost model, and both are worth knowing about.

## What it has been checked against

The engine reproduces live **mainnet** exactly on five recorded calls, recorded once on protocol 29 and again on protocol 30:

| Call | What it exercises |
|---|---|
| XLM `name` | the native asset contract |
| XLM `balance` | a classic account entry |
| USDC `balance` | a classic trustline |
| USDC `transfer` | two trustlines written |
| Soroswap `router_get_amounts_out` | a cross-contract call into a second contract, with real WASM and pool state |

The comparison caught a real bug while this was being built. `getLedgerEntries` returns a sponsored entry's sponsorship in a separate `extXdr` field. Without it, every sponsored account and trustline is 44 bytes smaller locally, so bytes read and the fee come out wrong. If you build your own entries for `LocalNetwork.loadEntries()`, keep `extXdr`.

## Limits

- A past ledger can be forked only as far back as the provider's `getLedgers` reaches, and two network settings and some TTLs keep today's value (see above).
- A call whose live simulation fails, or touches archived entries that need restoring first, cannot be recorded: there is no footprint to fetch.
- Only the entry types the engine executes against are loaded: account, trustline, contract data and code, config settings.
- `replayFork` runs each recorded call on its own; carrying writes from one call to the next is `runPastFork`'s `carryState`.
