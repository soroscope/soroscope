---
title: RegistryConfig
description: Interface RegistryConfig — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/routing/ProviderRegistry.ts:91](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L91)

## Properties

### maxLagLedgers?

> `optional` **maxLagLedgers?**: `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:93](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L93)

Largest tolerated lag, in ledgers, behind the best provider. Default 3.

***

### now?

> `optional` **now?**: () => `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:95](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L95)

Injectable clock (epoch ms).

#### Returns

`number`
