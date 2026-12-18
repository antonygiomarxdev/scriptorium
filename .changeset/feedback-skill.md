---
"@antonygiomarxdev/scriptorium": minor
---

New skill `/scriptorium:feedback`: what to record when a step of the chain fails or a rule is unclear, and when to draft an `agent-feedback` issue for Scriptorium itself (REQ-57). The `request` skill ends with an "If it fails" block that points to it, and a test fails a listed chain skill without the block.
