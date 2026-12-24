---
title: ProviderRecord
description: Interface ProviderRecord — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/routing/ProviderRegistry.ts:47](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L47)

## Properties

### chain

> **chain**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:68](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L68)

#### passphrase

> **passphrase**: `string` \| `null`

#### protocolVersion

> **protocolVersion**: `number` \| `null`

#### version

> **version**: `string` \| `null`

***

### circuit

> **circuit**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:74](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L74)

#### consecutiveFailures

> **consecutiveFailures**: `number`

#### lastError

> **lastError**: \{ `at`: `number`; `class`: [`FailureClass`](/docs/reference/failureclass); `message`: `string`; \} \| `null`

#### opens

> **opens**: `number`

#### openUntil

> **openUntil**: `number` \| `null`

#### state

> **state**: `"closed"` \| `"open"` \| `"half-open"`

***

### counters

> **counters**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:83](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L83)

#### byClass

> **byClass**: `Partial`\<`Record`\<[`FailureClass`](/docs/reference/failureclass), `number`\>\>

#### ok

> **ok**: `number`

#### requests

> **requests**: `number`

***

### headers

> **headers**: `Record`\<`string`, `string`\> \| `undefined`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:51](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L51)

***

### id

> **id**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:48](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L48)

***

### latency

> **latency**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:53](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L53)

#### heavy

> **heavy**: [`LatencyStat`](/docs/reference/latencystat)

#### light

> **light**: [`LatencyStat`](/docs/reference/latencystat)

***

### ledger

> **ledger**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:54](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L54)

#### latest

> **latest**: `number` \| `null`

#### observedAt

> **observedAt**: `number`

Epoch ms at which `latest`/`oldest` were observed.

#### oldest

> **oldest**: `number` \| `null`

#### retentionWindow

> **retentionWindow**: `number` \| `null`

***

### misconfigured

> **misconfigured**: `boolean`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:82](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L82)

***

### rateLimit

> **rateLimit**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:73](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L73)

#### consecutive

> **consecutive**: `number`

#### limitedUntil

> **limitedUntil**: `number` \| `null`

***

### reach

> **reach**: `object`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:67](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L67)

The oldest ledger known to be servable by `getLedgers`, learned from probes
and successful calls. `null` means "unknown: assume the advertised window".
Expires after the reach TTL (ten minutes), because the same endpoint can answer
differently over time.

#### getLedgers

> **getLedgers**: `number` \| `null`

#### observedAt

> **observedAt**: `number`

***

### status

> **status**: [`ProviderStatus`](/docs/reference/providerstatus)

Defined in: [packages/core/src/routing/ProviderRegistry.ts:52](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L52)

***

### unsupportedMethods

> **unsupportedMethods**: `string`[]

Defined in: [packages/core/src/routing/ProviderRegistry.ts:81](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L81)

***

### url

> **url**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:49](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L49)

***

### weight

> **weight**: `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:50](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L50)
