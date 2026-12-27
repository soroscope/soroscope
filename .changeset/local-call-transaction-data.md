---
'@soroscope/dev': patch
---

`LocalNetwork.invoke` also returns `transactionDataXdr`: the call's `SorobanTransactionData` as base64 XDR, exactly as the engine produced it, so its footprint keys can be read without re-encoding the decoded report.
