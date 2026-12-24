---
title: ContractSpec
description: Class ContractSpec — @soroscope/core API reference.
generated: true
---

Defined in: [packages/core/src/spec/ContractSpec.ts:28](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L28)

What a contract says about itself: its functions, types, events and error
codes. Built from the spec embedded in the contract's WASM.

## Constructors

### Constructor

> **new ContractSpec**(`entries`, `source?`, `meta?`): `ContractSpec`

Defined in: [packages/core/src/spec/ContractSpec.ts:36](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L36)

#### Parameters

##### entries

readonly [`SpecEntry`](/docs/reference/specentry)[]

##### source?

[`ContractSource`](/docs/reference/contractsource) = `...`

##### meta?

[`ContractMeta`](/docs/reference/contractmeta) = `{}`

#### Returns

`ContractSpec`

## Properties

### entries

> `readonly` **entries**: readonly [`SpecEntry`](/docs/reference/specentry)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:37](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L37)

***

### enums

> `readonly` **enums**: readonly [`SpecEnum`](/docs/reference/specenum)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:32](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L32)

***

### errors

> `readonly` **errors**: readonly [`ContractErrorInfo`](/docs/reference/contracterrorinfo)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:34](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L34)

***

### events

> `readonly` **events**: readonly [`SpecEvent`](/docs/reference/specevent)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:33](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L33)

***

### functions

> `readonly` **functions**: readonly [`SpecFunction`](/docs/reference/specfunction)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:29](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L29)

***

### meta

> `readonly` **meta**: [`ContractMeta`](/docs/reference/contractmeta) = `{}`

Defined in: [packages/core/src/spec/ContractSpec.ts:39](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L39)

***

### source

> `readonly` **source**: [`ContractSource`](/docs/reference/contractsource)

Defined in: [packages/core/src/spec/ContractSpec.ts:38](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L38)

***

### structs

> `readonly` **structs**: readonly [`SpecStruct`](/docs/reference/specstruct)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:30](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L30)

***

### unions

> `readonly` **unions**: readonly [`SpecUnion`](/docs/reference/specunion)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:31](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L31)

## Methods

### function()

> **function**(`name`): [`SpecFunction`](/docs/reference/specfunction) \| `undefined`

Defined in: [packages/core/src/spec/ContractSpec.ts:54](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L54)

The function with this name, if the contract declares it.

#### Parameters

##### name

`string`

#### Returns

[`SpecFunction`](/docs/reference/specfunction) \| `undefined`

***

### lookupError()

> **lookupError**(`code`): [`ContractErrorInfo`](/docs/reference/contracterrorinfo) \| `undefined`

Defined in: [packages/core/src/spec/ContractSpec.ts:67](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L67)

The error with this code, or undefined when none (or only an ambiguous set) matches.

#### Parameters

##### code

`number`

#### Returns

[`ContractErrorInfo`](/docs/reference/contracterrorinfo) \| `undefined`

***

### lookupErrors()

> **lookupErrors**(`code`): [`ContractErrorInfo`](/docs/reference/contracterrorinfo)[]

Defined in: [packages/core/src/spec/ContractSpec.ts:62](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L62)

Every error the contract declares with this code. Normally one; a contract
may reuse a number across enums, so callers should treat more than one as ambiguous.

#### Parameters

##### code

`number`

#### Returns

[`ContractErrorInfo`](/docs/reference/contracterrorinfo)[]

***

### empty()

> `static` **empty**(`source`): `ContractSpec`

Defined in: [packages/core/src/spec/ContractSpec.ts:73](https://github.com/soroscope/soroscope/blob/main/packages/core/src/spec/ContractSpec.ts#L73)

A spec for a contract with no WASM spec (the built-in Stellar Asset Contract).

#### Parameters

##### source

[`ContractSource`](/docs/reference/contractsource)

#### Returns

`ContractSpec`
