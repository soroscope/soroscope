/**
 * Maturity of this package. `preview`: calls can be recorded against a live
 * network (its own simulation plus the exact state the call touches) and replayed
 * on the in-process engine, offline, with the result compared to the network's.
 * A past ledger can be forked (`forkAt`) when the provider still holds the ledgers
 * read to rebuild it, and calls can carry state from one to the next.
 */
export const status = 'preview' as const;

export { forkAndCompare, recordFork, replayFork } from './fork';
export type { ForkCall, ForkCallRecording, ForkOptions, ForkRecording, ForkResult } from './fork';
export { PastStateUnavailableError, entryKey, forkAt, runPastFork } from './past';
export type { PastFork, PastForkOptions, PastForkResult } from './past';
