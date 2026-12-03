---
title: ContractEvent
description: Interface ContractEvent — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/decode/events.ts:10](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/events.ts#L10)

A decoded `ContractEvent`. `contractId` is null for events not tied to a contract.

## Properties

### contractId

> **contractId**: `string` \| `null`

Defined in: [packages/core/src/decode/events.ts:12](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/events.ts#L12)

***

### data

> **data**: [`ScVal`](/docs/reference/scval)

Defined in: [packages/core/src/decode/events.ts:14](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/events.ts#L14)

***

### topics

> **topics**: [`ScVal`](/docs/reference/scval)[]

Defined in: [packages/core/src/decode/events.ts:13](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/events.ts#L13)

***

### type

> **type**: [`ContractEventType`](/docs/reference/contracteventtype)

Defined in: [packages/core/src/decode/events.ts:11](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/events.ts#L11)
