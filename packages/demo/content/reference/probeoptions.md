---
title: ProbeOptions
description: Interface ProbeOptions — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/probe/probe.ts:11](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L11)

## Properties

### burst?

> `optional` **burst?**: `number`

Defined in: [packages/core/src/probe/probe.ts:21](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L21)

Send this many parallel `getHealth` calls to find the rate limit. 0 disables. Default 0.

***

### intervalMs?

> `optional` **intervalMs?**: `number`

Defined in: [packages/core/src/probe/probe.ts:15](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L15)

Pause between samples, ms. Default 150.

***

### reach?

> `optional` **reach?**: `boolean`

Defined in: [packages/core/src/probe/probe.ts:19](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L19)

Measure how far back `getLedgers` really reaches. Default true.

***

### samples?

> `optional` **samples?**: `number`

Defined in: [packages/core/src/probe/probe.ts:13](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L13)

Sequential `getHealth` samples per provider. Default 5.

***

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Defined in: [packages/core/src/probe/probe.ts:17](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L17)

Per-request time budget, ms. Default 15000.
