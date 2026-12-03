---
title: ProviderInput
description: Interface ProviderInput — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/routing/ProviderRegistry.ts:43](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L43)

## Properties

### headers?

> `optional` **headers?**: `Record`\<`string`, `string`\>

Defined in: [packages/core/src/routing/ProviderRegistry.ts:49](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L49)

***

### id?

> `optional` **id?**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:45](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L45)

Stable identifier; defaults to the URL's host + path.

***

### url

> **url**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:46](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L46)

***

### weight?

> `optional` **weight?**: `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:48](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L48)

Higher weight attracts more traffic. Default 1.
