---
"@antonygiomarxdev/scriptorium": patch
---

The pre-commit gate reads the chain once per commit instead of once per staged file, so a commit of many files is faster.
