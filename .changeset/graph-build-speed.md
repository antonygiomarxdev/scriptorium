---
"@antonygiomarxdev/scriptorium": patch
---

`check.ts trace`, the gate and the pre-commit hook are about three times faster: fingerprints no longer repeat a header lookup per line, and the graph reads each file once.
