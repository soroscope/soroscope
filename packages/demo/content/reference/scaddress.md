---
title: ScAddress
description: Interface ScAddress — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/decode/scval.ts:16](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/scval.ts#L16)

`SCAddress`: an account, contract, muxed account, claimable balance or pool.

## Properties

### address

> **address**: `string`

Defined in: [packages/core/src/decode/scval.ts:19](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/scval.ts#L19)

The strkey form: `G...`, `C...`, `M...`, `B...` or `L...`.

***

### type

> **type**: `"contract"` \| `"account"` \| `"muxedAccount"` \| `"claimableBalance"` \| `"liquidityPool"`

Defined in: [packages/core/src/decode/scval.ts:17](https://github.com/soroscope/soroscope/blob/main/packages/core/src/decode/scval.ts#L17)
