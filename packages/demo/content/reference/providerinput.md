---
title: ProviderInput
description: Interface ProviderInput — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/routing/ProviderRegistry.ts:38](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L38)

## Properties

### headers?

> `optional` **headers?**: `Record`\<`string`, `string`\>

Defined in: [packages/core/src/routing/ProviderRegistry.ts:44](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L44)

***

### id?

> `optional` **id?**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:40](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L40)

Stable identifier; defaults to the URL's host + path.

***

### url

> **url**: `string`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:41](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L41)

***

### weight?

> `optional` **weight?**: `number`

Defined in: [packages/core/src/routing/ProviderRegistry.ts:43](https://github.com/soroscope/soroscope/blob/main/packages/core/src/routing/ProviderRegistry.ts#L43)

Higher weight attracts more traffic. Default 1.
