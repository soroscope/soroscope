---
title: RegistryConfig
description: Interface RegistryConfig — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/routing/ProviderRegistry.ts:86](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L86)

## Properties

### maxLagLedgers?

> `optional` **maxLagLedgers?**: `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:88](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L88)

Largest tolerated lag, in ledgers, behind the best provider. Default 3.

***

### now?

> `optional` **now?**: () => `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:90](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L90)

Injectable clock (epoch ms).

#### Returns

`number`
