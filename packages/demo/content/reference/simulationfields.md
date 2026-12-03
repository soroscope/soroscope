---
title: simulationFields
description: Function simulationFields — @soroscope/core API reference.
generated: true
---

> **simulationFields**(`report`): `Record`\<`string`, `string`\>

Defined in: [packages/core/src/simulation/compare.ts:30](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L30)

Every field of a simulation that two simulations of the same call can
disagree on, as comparable text: `outcome`, then either `error` (a failed
call) or `returnValue`, `auth`, `minResourceFee`, `instructions`,
`diskReadBytes`, `writeBytes`, `footprint.readOnly` and `footprint.readWrite`
(a successful one). `latestLedger` and the diagnostic events are left out:
the ledger a provider answers at differs without meaning anything is wrong,
and events are diagnostics, not results.

## Parameters

### report

[`SimulationReport`](/docs/reference/simulationreport)

## Returns

`Record`\<`string`, `string`\>
