import type { RawSimulateResponse, RpcCaller } from '@soroscope/core';
import {
  LocalNetwork,
  fetchNetworkConfig,
  type LiveLedgerEntry,
  type LocalCallResult,
  type NetworkConfigSnapshot,
} from '@soroscope/dev';
import { hash, xdr } from '@stellar/stellar-sdk';
import { envelope, footprintKeys, type ForkCall, type ForkOptions } from './fork';

/** Options for {@link forkAt}. */
export interface PastForkOptions extends ForkOptions {
  /** The ledger to fork: calls run on the state as it stood when this ledger closed. */
  ledger: number;
  /**
   * Most ledgers whose metadata may be downloaded to rebuild that state. Each is about
   * 1 to 5 MB on mainnet. Default 100. The provider must still hold every ledger read:
   * use one whose `getLedgers` reaches back far enough (`soroscope probe` shows it).
   */
  maxLedgers?: number;
  /** Steps back through one entry's history before scanning forward instead. Default 8. */
  maxHopsPerEntry?: number;
}

/** State at a past ledger: enough to run calls on it with no network. */
export interface PastFork {
  networkPassphrase: string;
  /** The protocol the network ran at `ledger`. */
  protocolVersion: number;
  ledger: number;
  /** Close time of `ledger`, in Unix seconds. */
  closeTime: number;
  /** The account the calls run as. */
  source: string;
  /** Network settings as they stood at `ledger`. */
  configEntries: NetworkConfigSnapshot['configEntries'];
  calls: Required<ForkCall>[];
  /** Every entry the calls touch, as it stood when `ledger` closed. */
  entries: LiveLedgerEntry[];
  /** Base64 `LedgerKey`s the calls touch that did not exist at `ledger`. */
  absent: string[];
  /**
   * Base64 `LedgerKey`s that do not exist today and were taken to be absent at `ledger`
   * too. No ledger read showed them existing, but one that was deleted after `ledger`,
   * in a ledger that was not read, would be missed.
   */
  assumedAbsent: string[];
  /**
   * Base64 `LedgerKey`s of entries whose `liveUntilLedgerSeq` is today's value, not the
   * one at `ledger`: no change to their TTL appeared in the ledgers read. A TTL only
   * grows while an entry lives, so today's is at least the old one. It matters when a
   * call extends the TTL (the rent charged) or the entry had expired by `ledger`.
   */
  ttlFromToday: string[];
  /**
   * `ConfigSettingID`s that hold today's value, because the ledger metadata does not
   * record their changes: 12, the live Soroban state size window, which sets the rent
   * and write fee rates; and 13, the eviction iterator, which simulation does not use.
   */
  settingsFromToday: number[];
  /** How many ledgers' metadata were read to rebuild the state. */
  ledgersRead: number;
}

/** One call run on a {@link PastFork}. */
export interface PastForkResult {
  call: Required<ForkCall>;
  local: LocalCallResult;
}

/** Thrown when the state at the ledger cannot be rebuilt within the ledger budget. */
export class PastStateUnavailableError extends Error {
  constructor(
    message: string,
    /** Base64 `LedgerKey`s still unresolved. */
    readonly keys: string[],
  ) {
    super(message);
    this.name = 'PastStateUnavailableError';
  }
}

const DEFAULT_MAX_LEDGERS = 100;
const DEFAULT_MAX_HOPS = 8;
/** Ledgers per `getLedgers` page while scanning forward. */
const PAGE = 5;
/** `getLedgerEntries` accepts at most 200 keys per request. */
const KEYS_PER_REQUEST = 200;
/** Rounds of: run the calls, find keys they touch that are not loaded yet, load them. */
const MAX_DISCOVERY_ROUNDS = 5;
/**
 * `ConfigSettingID`s the ledger metadata never shows changing, so their value at a past
 * ledger cannot be rebuilt: the live Soroban state size window (12, sampled every 64
 * ledgers; it sets the rent and write fee rates) and the eviction iterator (13, moved
 * every ledger; simulation does not use it).
 */
const UNREBUILDABLE_SETTINGS = new Set([12, 13]);

type Meta = xdr.LedgerCloseMeta;
type Entry = xdr.LedgerEntry;

/** The base64 `LedgerKey` of an entry. The canonical XDR bytes identify the entry. */
function keyOf(data: xdr.LedgerEntryData): string {
  const w = data.toXdrObject();
  let key: xdr.LedgerKeyWire;
  switch (w.type) {
    case 0:
      key = { type: 0, account: { accountId: w.account.accountId } };
      break;
    case 1:
      key = { type: 1, trustLine: { accountId: w.trustLine.accountId, asset: w.trustLine.asset } };
      break;
    case 2:
      key = { type: 2, offer: { sellerId: w.offer.sellerId, offerId: w.offer.offerId } };
      break;
    case 3:
      key = { type: 3, data: { accountId: w.data.accountId, dataName: w.data.dataName } };
      break;
    case 4:
      key = { type: 4, claimableBalance: { balanceId: w.claimableBalance.balanceId } };
      break;
    case 5:
      key = { type: 5, liquidityPool: { liquidityPoolId: w.liquidityPool.liquidityPoolId } };
      break;
    case 6:
      key = {
        type: 6,
        contractData: {
          contract: w.contractData.contract,
          key: w.contractData.key,
          durability: w.contractData.durability,
        },
      };
      break;
    case 7:
      key = { type: 7, contractCode: { hash: w.contractCode.hash } };
      break;
    case 8:
      key = { type: 8, configSetting: { configSettingId: w.configSetting.configSettingID } };
      break;
    case 9:
      key = { type: 9, ttl: { keyHash: w.ttl.keyHash } };
      break;
  }
  return xdr.LedgerKey.fromXdrObject(key).toXDR('base64');
}

/**
 * The base64 `LedgerKey` of a ledger entry, the form {@link PastFork.absent},
 * {@link PastFork.assumedAbsent} and {@link PastFork.ttlFromToday} list keys in.
 */
export function entryKey(entry: Pick<LiveLedgerEntry, 'xdr'>): string {
  return keyOf(xdr.LedgerEntryData.fromXDR(entry.xdr, 'base64'));
}

/** The base64 key of the TTL entry that holds a contract data or code entry's TTL. */
function ttlKeyOf(key: string): string {
  return xdr.LedgerKey.fromXdrObject({
    type: 9,
    ttl: { keyHash: hash(Buffer.from(key, 'base64')) },
  }).toXDR('base64');
}

function hasTtl(key: string): boolean {
  const type = xdr.LedgerKey.fromXDR(key, 'base64').type;
  return type === 'contractData' || type === 'contractCode';
}

/** Every ledger entry change in a ledger's metadata. Order does not matter to the callers. */
function* changesIn(meta: Meta): Generator<xdr.LedgerEntryChange> {
  const v = meta.value;
  if (meta.type === 'v0') {
    throw new Error('LedgerCloseMeta v0 (before protocol 20) is not supported.');
  }
  for (const tp of v.txProcessing) {
    yield* tp.feeProcessing;
    const m = tp.txApplyProcessing;
    if (m.type === 'operations') {
      for (const op of m.operations) yield* op.changes;
    } else if (m.type === 'v1') {
      yield* m.v1.txChanges;
      for (const op of m.v1.operations) yield* op.changes;
    } else {
      const body = m.value;
      yield* body.txChangesBefore;
      for (const op of body.operations) yield* op.changes;
      yield* body.txChangesAfter;
    }
    if ('postTxApplyFeeProcessing' in tp) yield* tp.postTxApplyFeeProcessing;
  }
  for (const u of v.upgradesProcessing) yield* u.changes;
}

/** What one ledger says about one entry at the start of that ledger. */
type Before =
  /** It existed, with this value: a `state` change whose value predates the ledger. */
  | { kind: 'entry'; entry: Entry }
  /** It did not exist live: the ledger created it. */
  | { kind: 'created' }
  /** It was archived: the ledger restored it. */
  | { kind: 'restored' };

/**
 * For each key the ledger touches, its value when the ledger opened. A `state` change
 * is the value just before a change; the one whose `lastModifiedLedgerSeq` is earlier
 * than this ledger is the value it opened with, whatever order the changes ran in.
 */
function openingValues(meta: Meta, sequence: number): Map<string, Before> {
  const out = new Map<string, Before>();
  for (const change of changesIn(meta)) {
    switch (change.type) {
      case 'ledgerEntryState':
        if (change.state.lastModifiedLedgerSeq < sequence) {
          out.set(keyOf(change.state.data), { kind: 'entry', entry: change.state });
        }
        break;
      case 'ledgerEntryCreated': {
        const k = keyOf(change.created.data);
        if (!out.has(k)) out.set(k, { kind: 'created' });
        break;
      }
      case 'ledgerEntryRestored': {
        const k = keyOf(change.restored.data);
        if (out.get(k)?.kind !== 'entry') out.set(k, { kind: 'restored' });
        break;
      }
      default:
        break;
    }
  }
  return out;
}

interface LedgersResponse {
  ledgers: { sequence: number; metadataXdr: string }[];
}

/** Ledger metadata read through RPC `getLedgers`, cached and counted against a budget. */
class LedgerReader {
  private readonly cache = new Map<number, Map<string, Before>>();
  private readonly headers = new Map<number, xdr.LedgerHeader>();
  read = 0;

  constructor(
    private readonly rpc: RpcCaller,
    private readonly budget: number,
  ) {}

  has(sequence: number): boolean {
    return this.cache.has(sequence);
  }

  get left(): number {
    return this.budget - this.read;
  }

  /** Opening values of `count` consecutive ledgers from `start` (fewer if the budget ends). */
  async load(start: number, count: number): Promise<void> {
    const n = Math.min(count, this.left);
    if (n <= 0) return;
    let res: LedgersResponse;
    try {
      res = await this.rpc.call<LedgersResponse>('getLedgers', {
        startLedger: start,
        pagination: { limit: n },
      });
    } catch (e) {
      throw new Error(
        `Could not read ledger ${start}'s metadata with getLedgers: ${(e as Error).message}. If the provider no longer holds that ledger, use one whose getLedgers reaches back to it.`,
        { cause: e },
      );
    }
    for (const l of res.ledgers) {
      if (this.cache.has(l.sequence)) continue;
      const meta = xdr.LedgerCloseMeta.fromXDR(l.metadataXdr, 'base64');
      this.read += 1;
      this.cache.set(l.sequence, openingValues(meta, l.sequence));
      if (meta.type !== 'v0') this.headers.set(l.sequence, meta.value.ledgerHeader.header);
    }
    if (res.ledgers.length === 0) throw new Error(`getLedgers returned nothing from ${start}.`);
  }

  async opening(sequence: number): Promise<Map<string, Before>> {
    if (!this.cache.has(sequence)) await this.load(sequence, 1);
    const found = this.cache.get(sequence);
    if (found === undefined) {
      throw new Error(`Ledger ${sequence} was not returned (ledger budget: ${this.budget}).`);
    }
    return found;
  }

  async header(sequence: number): Promise<xdr.LedgerHeader> {
    if (!this.headers.has(sequence)) await this.opening(sequence);
    return this.headers.get(sequence)!;
  }

  /** Every ledger read so far after `after`, oldest first. */
  *after(after: number): Generator<[number, Map<string, Before>]> {
    for (const seq of [...this.cache.keys()].sort((a, b) => a - b)) {
      if (seq > after) yield [seq, this.cache.get(seq)!];
    }
  }
}

interface LedgerEntriesResponse {
  entries?: {
    xdr: string;
    lastModifiedLedgerSeq: number;
    liveUntilLedgerSeq?: number;
    extXdr?: string;
  }[];
}

function toLive(entry: Entry, liveUntilLedgerSeq: number | undefined): LiveLedgerEntry {
  return {
    xdr: entry.data.toXDR('base64'),
    lastModifiedLedgerSeq: entry.lastModifiedLedgerSeq,
    ...(liveUntilLedgerSeq === undefined ? {} : { liveUntilLedgerSeq }),
    extXdr: entry.ext.toXDR('base64'),
  };
}

/** The outcome of rebuilding a set of keys at a ledger. */
interface Resolved {
  entries: Map<string, LiveLedgerEntry>;
  absent: Set<string>;
  assumedAbsent: Set<string>;
  ttlFromToday: Set<string>;
}

/**
 * Rebuild the given entries as they stood when `ledger` closed.
 *
 * Today's value of an entry carries the ledger it last changed in. If that is at or
 * before `ledger`, today's value is the old one. If not, the change's metadata holds the
 * value just before it, with its own last-changed ledger: step back until one is at or
 * before `ledger`. An entry that changes often is found sooner by reading forward from
 * `ledger`: the first change after it holds the value it had then. Any `state` value
 * seen in a ledger after `ledger` whose last change is at or before `ledger` is exact.
 */
async function resolveAt(
  rpc: RpcCaller,
  reader: LedgerReader,
  ledger: number,
  keys: readonly string[],
  maxHops: number,
): Promise<Resolved> {
  const today = new Map<string, NonNullable<LedgerEntriesResponse['entries']>[number]>();
  for (let i = 0; i < keys.length; i += KEYS_PER_REQUEST) {
    const res = await rpc.call<LedgerEntriesResponse>('getLedgerEntries', {
      keys: keys.slice(i, i + KEYS_PER_REQUEST),
    });
    for (const e of res.entries ?? []) {
      today.set(keyOf(xdr.LedgerEntryData.fromXDR(e.xdr, 'base64')), e);
    }
  }

  const out: Resolved = {
    entries: new Map(),
    absent: new Set(),
    assumedAbsent: new Set(),
    ttlFromToday: new Set(),
  };
  const pending = new Set<string>();
  for (const k of keys) {
    const now = today.get(k);
    if (now === undefined) out.assumedAbsent.add(k);
    else if (now.lastModifiedLedgerSeq <= ledger) {
      out.entries.set(k, {
        xdr: now.xdr,
        lastModifiedLedgerSeq: now.lastModifiedLedgerSeq,
        ...(now.liveUntilLedgerSeq === undefined
          ? {}
          : { liveUntilLedgerSeq: now.liveUntilLedgerSeq }),
        ...(now.extXdr === undefined ? {} : { extXdr: now.extXdr }),
      });
    } else pending.add(k);
  }

  // `exact`: `before` is the entry's value when `ledger` closed. Stepping back can land on
  // the ledger that created an entry without proving it was not deleted and recreated
  // after `ledger`, so a creation found that way is only assumed.
  const settle = (k: string, before: Before, at: number, exact: boolean): void => {
    if (before.kind === 'restored') {
      throw new PastStateUnavailableError(
        `An entry the calls touch was archived at ledger ${ledger} (it was restored in ledger ${at}); a call on it would need restoring first.`,
        [k],
      );
    }
    pending.delete(k);
    out.assumedAbsent.delete(k);
    if (before.kind === 'entry') out.entries.set(k, toLive(before.entry, undefined));
    else if (exact) out.absent.add(k);
    else out.assumedAbsent.add(k);
  };

  // Step back through each changed entry's history.
  for (const k of [...pending]) {
    let at = today.get(k)!.lastModifiedLedgerSeq;
    for (let hop = 0; hop < maxHops && pending.has(k) && reader.left > 0; hop += 1) {
      const before = (await reader.opening(at)).get(k);
      if (before === undefined) {
        throw new Error(
          `Ledger ${at} is where this entry last changed, but its metadata does not show the change.`,
        );
      }
      if (before.kind !== 'entry' || before.entry.lastModifiedLedgerSeq <= ledger) {
        settle(k, before, at, false);
      } else {
        at = before.entry.lastModifiedLedgerSeq;
      }
    }
  }

  // Read forward from the ledger for what is left: the first change after it holds the old value.
  let next = ledger + 1;
  while (pending.size > 0 && reader.left > 0) {
    await reader.load(next, PAGE);
    for (let seq = next; seq < next + PAGE && reader.has(seq); seq += 1) {
      for (const k of [...pending]) {
        const before = (await reader.opening(seq)).get(k);
        if (before !== undefined) settle(k, before, seq, true);
      }
    }
    next += PAGE;
  }
  if (pending.size > 0) {
    throw new PastStateUnavailableError(
      `${pending.size} entr${pending.size === 1 ? 'y' : 'ies'} changed too often since ledger ${ledger} to rebuild within ${reader.read} ledgers. Raise maxLedgers, or fork a later ledger.`,
      [...pending],
    );
  }

  // Exact values from any ledger read after `ledger`: entries that did not exist today,
  // and the TTLs of contract data and code (which RPC will not return on their own).
  const ttlAt = new Map<string, number>();
  const wantedTtl = new Map<string, string>();
  for (const k of keys) if (hasTtl(k)) wantedTtl.set(ttlKeyOf(k), k);
  for (const [seq, opening] of reader.after(ledger)) {
    for (const k of out.assumedAbsent) {
      const before = opening.get(k);
      if (before?.kind === 'entry' && before.entry.lastModifiedLedgerSeq <= ledger)
        settle(k, before, seq, true);
    }
    for (const [ttlKey, k] of wantedTtl) {
      const before = opening.get(ttlKey);
      if (ttlAt.has(k) || before?.kind !== 'entry') continue;
      if (before.entry.lastModifiedLedgerSeq > ledger) continue;
      const data = before.entry.data.toXdrObject();
      if (data.type === 9) ttlAt.set(k, data.ttl.liveUntilLedgerSeq);
    }
  }
  for (const [k, entry] of out.entries) {
    if (!hasTtl(k)) continue;
    const old = ttlAt.get(k);
    const now = today.get(k)?.liveUntilLedgerSeq;
    const liveUntil = old ?? now;
    if (old === undefined) out.ttlFromToday.add(k);
    out.entries.set(k, {
      ...entry,
      ...(liveUntil === undefined ? {} : { liveUntilLedgerSeq: liveUntil }),
    });
  }
  return out;
}

function network(
  fork: Omit<
    PastFork,
    | 'calls'
    | 'entries'
    | 'absent'
    | 'assumedAbsent'
    | 'ttlFromToday'
    | 'settingsFromToday'
    | 'ledgersRead'
  >,
): LocalNetwork {
  return LocalNetwork.create(
    {
      networkPassphrase: fork.networkPassphrase,
      protocolVersion: fork.protocolVersion,
      latestLedger: fork.ledger,
      configEntries: fork.configEntries,
    },
    { timestamp: fork.closeTime, sourceAccount: fork.source },
  );
}

/**
 * Fork a network at a past ledger: rebuild every ledger entry the calls touch as it
 * stood when `ledger` closed, from today's state and the ledgers' metadata, then
 * {@link runPastFork} runs the calls on it with no network.
 *
 * Which entries a call touches is first taken from a live simulation today, then from
 * running the call on the rebuilt state, until nothing new turns up: at an old ledger
 * a call can touch other entries (a contract since upgraded runs its old code).
 */
export async function forkAt(
  options: PastForkOptions,
  calls: readonly ForkCall[],
): Promise<PastFork> {
  const { rpc, networkPassphrase, source, ledger } = options;
  const reader = new LedgerReader(rpc, options.maxLedgers ?? DEFAULT_MAX_LEDGERS);
  const maxHops = options.maxHopsPerEntry ?? DEFAULT_MAX_HOPS;
  const full = calls.map((c) => ({
    contractId: c.contractId,
    fn: c.fn,
    args: [...(c.args ?? [])],
  }));

  const header = await reader.header(ledger);
  const closeTime = Number(header.scpValue.closeTime);
  const protocolVersion = header.ledgerVersion;

  // Network settings at the ledger. A setting added by a later protocol did not exist then.
  // Two settings change at every ledger or every few without appearing in the metadata,
  // so they cannot be rebuilt: those keep today's value, and the fork says so.
  const config = await fetchNetworkConfig(rpc, networkPassphrase);
  const settingId = (e: { xdr: string }): number =>
    xdr.LedgerEntryData.fromXDR(e.xdr, 'base64').toXdrObject().type === 8
      ? (
          xdr.LedgerEntryData.fromXDR(e.xdr, 'base64').toXdrObject() as {
            configSetting: { configSettingID: number };
          }
        ).configSetting.configSettingID
      : -1;
  const fromToday = config.configEntries.filter((e) => UNREBUILDABLE_SETTINGS.has(settingId(e)));
  const rebuildable = config.configEntries.filter((e) => !UNREBUILDABLE_SETTINGS.has(settingId(e)));
  const configKeys = rebuildable.map((e) => keyOf(xdr.LedgerEntryData.fromXDR(e.xdr, 'base64')));
  const settings = await resolveAt(rpc, reader, ledger, configKeys, maxHops);
  const configEntries = [
    ...configKeys
      .map((k) => settings.entries.get(k))
      .filter((e): e is LiveLedgerEntry => e !== undefined)
      .map((e) => ({ xdr: e.xdr, lastModifiedLedgerSeq: e.lastModifiedLedgerSeq })),
    ...fromToday.map((e) => ({
      xdr: e.xdr,
      lastModifiedLedgerSeq: Math.min(e.lastModifiedLedgerSeq, ledger),
    })),
  ].sort((a, b) => settingId(a) - settingId(b));
  const settingsFromToday = fromToday.map(settingId);

  const base = { networkPassphrase, protocolVersion, ledger, closeTime, source, configEntries };

  // First guess at each call's footprint: a live simulation today.
  let wanted = new Set<string>();
  for (const call of full) {
    const live = await rpc.call<RawSimulateResponse>('simulateTransaction', {
      transaction: envelope(call, source, networkPassphrase),
    });
    if (live.transactionData === undefined) {
      throw new Error(
        `${call.fn} fails when simulated today, so there is no footprint to start from: ${live.error ?? 'no transactionData'}`,
      );
    }
    for (const k of footprintKeys(live.transactionData)) wanted.add(k);
  }

  const state: Resolved = {
    entries: new Map(),
    absent: new Set(),
    assumedAbsent: new Set(),
    ttlFromToday: new Set(),
  };
  for (let round = 0; round < MAX_DISCOVERY_ROUNDS && wanted.size > 0; round += 1) {
    const got = await resolveAt(rpc, reader, ledger, [...wanted], maxHops);
    for (const [k, e] of got.entries) state.entries.set(k, e);
    for (const k of got.absent) state.absent.add(k);
    for (const k of got.assumedAbsent) state.assumedAbsent.add(k);
    for (const k of got.ttlFromToday) state.ttlFromToday.add(k);

    // Run each call on the state so far; anything it touches that is not known yet is next.
    const known = new Set([...state.entries.keys(), ...state.absent, ...state.assumedAbsent]);
    wanted = new Set();
    for (const call of full) {
      const net = network(base);
      net.loadEntries([...state.entries.values()]);
      const local = net.invoke(call.contractId, call.fn, [...call.args], { commit: false });
      if (local.transactionDataXdr === null) continue;
      for (const k of footprintKeys(local.transactionDataXdr)) if (!known.has(k)) wanted.add(k);
    }
  }
  if (wanted.size > 0) {
    throw new PastStateUnavailableError(
      `The calls kept touching new entries after ${MAX_DISCOVERY_ROUNDS} rounds.`,
      [...wanted],
    );
  }

  return {
    ...base,
    calls: full,
    entries: [...state.entries.values()],
    absent: [...state.absent],
    assumedAbsent: [...state.assumedAbsent],
    ttlFromToday: [...state.ttlFromToday],
    settingsFromToday,
    ledgersRead: reader.read,
  };
}

/**
 * Run a {@link PastFork}'s calls on the in-process engine, with no network. By default
 * each call runs on its own copy of the state at the ledger. With `carryState`, they
 * run in order on one ledger and each call's writes are kept for the next.
 */
export function runPastFork(
  fork: PastFork,
  options: { carryState?: boolean } = {},
): PastForkResult[] {
  if (options.carryState === true) {
    const net = network(fork);
    net.loadEntries(fork.entries);
    return fork.calls.map((call) => ({
      call,
      local: net.invoke(call.contractId, call.fn, [...call.args], { commit: true }),
    }));
  }
  return fork.calls.map((call) => {
    const net = network(fork);
    net.loadEntries(fork.entries);
    return { call, local: net.invoke(call.contractId, call.fn, [...call.args], { commit: false }) };
  });
}
