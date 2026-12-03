---
"@soroscope/core": patch
---

An `error fetching ledgers from datastore` answer is now classed as out of retention. SDF testnet gives it for old `getLedgers` requests; the probe lost its whole reach measurement to it, and the router counted it against the provider until its circuit opened.
