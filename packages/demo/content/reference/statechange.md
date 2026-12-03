---
title: StateChange
description: Interface StateChange — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/simulation/types.ts:48](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/types.ts#L48)

## Properties

### after

> **after**: `string` \| `null`

Defined in: [packages/core/src/simulation/types.ts:54](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/types.ts#L54)

Base64 `LedgerEntry` after the call.

***

### before

> **before**: `string` \| `null`

Defined in: [packages/core/src/simulation/types.ts:52](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/types.ts#L52)

Base64 `LedgerEntry` before the call.

***

### key

> **key**: [`LedgerKey`](/docs/reference/ledgerkey)

Defined in: [packages/core/src/simulation/types.ts:50](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/types.ts#L50)

***

### type

> **type**: `"created"` \| `"updated"` \| `"deleted"`

Defined in: [packages/core/src/simulation/types.ts:49](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/types.ts#L49)
