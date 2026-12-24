---
"@antonygiomarxdev/scriptorium": minor
---

`approve`, through `check.ts`, `drift.ts` or `scriptorium`, now refuses a document whose version no review found free of gaps, unless its content is the one that was last approved, one that rests on or quotes a document not approved as it is now, and, from format 2, a spec whose done command passes before the work. The first two hold in every project, whatever its format. Set `reviewModel` before you update: ask the owner which model reviews the documents (`claude-sonnet-5-6` is recommended) and write it in `.scriptorium/config.json` as `"reviewModel": "<model>"`, keeping the other keys. Where the edit gate refuses that file, change it through an accepted request with the line `Short path: .scriptorium/config.json`. Then run `check.ts review-doc <document>` before you approve.
