---
title: compareSimulations
description: Function compareSimulations — @soroscope/core API reference.
generated: true
---

> **compareSimulations**(`a`, `b`): [`SimulationDifference`](/docs/reference/simulationdifference)[]

Defined in: [packages/core/src/simulation/compare.ts:59](https://github.com/soroscope/soroscope/blob/main/packages/core/src/simulation/compare.ts#L59)

Compare two decoded simulations of the same call and name every field they
disagree on (see [simulationFields](/docs/reference/simulationfields)). If one succeeded and the other
failed, only the outcome is reported: the rest is not comparable.

Two simulations that agree return an empty list. Used to check a local
engine against the network and to compare providers with each other.

## Parameters

### a

[`SimulationReport`](/docs/reference/simulationreport)

### b

[`SimulationReport`](/docs/reference/simulationreport)

## Returns

[`SimulationDifference`](/docs/reference/simulationdifference)[]
