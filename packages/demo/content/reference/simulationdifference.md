---
title: SimulationDifference
description: Interface SimulationDifference — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/simulation/compare.ts:6](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L6)

One field two simulations disagree on.

## Properties

### a

> **a**: `string`

Defined in: [packages/core/src/simulation/compare.ts:13](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L13)

The value in the first report, as text.

***

### b

> **b**: `string`

Defined in: [packages/core/src/simulation/compare.ts:15](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L15)

The value in the second report, as text.

***

### field

> **field**: `string`

Defined in: [packages/core/src/simulation/compare.ts:11](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L11)

`outcome`, `error`, `returnValue`, `auth`, `minResourceFee`, `instructions`,
`diskReadBytes`, `writeBytes`, `footprint.readOnly` or `footprint.readWrite`.
