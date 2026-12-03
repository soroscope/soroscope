---
title: BurstResult
description: Interface BurstResult — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/probe/probe.ts:33](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L33)

## Properties

### firstRateLimitAt

> **firstRateLimitAt**: `number` \| `null`

Defined in: [packages/core/src/probe/probe.ts:37](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L37)

***

### headers

> **headers**: `Record`\<`string`, `string`\>

Defined in: [packages/core/src/probe/probe.ts:40](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L40)

`x-ratelimit-*` / `ratelimit-*` response headers, when present.

***

### ok

> **ok**: `number`

Defined in: [packages/core/src/probe/probe.ts:35](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L35)

***

### rateLimited

> **rateLimited**: `number`

Defined in: [packages/core/src/probe/probe.ts:36](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L36)

***

### requests

> **requests**: `number`

Defined in: [packages/core/src/probe/probe.ts:34](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L34)

***

### retryAfterMs

> **retryAfterMs**: `number` \| `null`

Defined in: [packages/core/src/probe/probe.ts:38](https://github.com/soroscope/soroscope/blob/main/packages/core/src/probe/probe.ts#L38)
