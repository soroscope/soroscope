---
title: SorobanTransactionData
description: Interface SorobanTransactionData — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/decode/sorobanData.ts:21](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/sorobanData.ts#L21)

A decoded `SorobanTransactionData`: what a transaction declares it will touch and spend.

## Properties

### archivedEntries

> **archivedEntries**: `number`[]

Defined in: [packages/core/src/decode/sorobanData.ts:26](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/sorobanData.ts#L26)

Indexes of footprint entries that are archived and must be restored first (ext v1).

***

### resourceFee

> **resourceFee**: `bigint`

Defined in: [packages/core/src/decode/sorobanData.ts:24](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/sorobanData.ts#L24)

Resource fee in stroops.

***

### resources

> **resources**: [`SorobanResources`](/docs/reference/sorobanresources)

Defined in: [packages/core/src/decode/sorobanData.ts:22](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/sorobanData.ts#L22)
