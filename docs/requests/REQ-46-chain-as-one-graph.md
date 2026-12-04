# REQ-46: The chain as one graph

Status: Accepted

## Summary

The chain already is a graph, with about ten kinds of node and twelve kinds of edge, but each check finds its part with its own pass over the disk. Build one in-memory graph per process, at row granularity with content hashes and typed edges, and make status, drift, trace and the gate views of it. Two queries come with it, impact and orphans, plus a cycle check. Verdicts stay identical; there is no format change and nothing stored.

Last change: 2026-12-04, accepted by the owner (D-52)

## Who asked and when
The owner, 2026-12-04, while reading the research for REQ-44 and REQ-45.

## What they said
> (Paraphrased.) The chain is really a graph and should be modelled as one. The team should find structure like this before I have to point it out.

## The problem behind it
Nodes and edges are found by about eight regex passes, none sharing a result. `check.ts status` builds the chain three times, and `approve` and `clear` once more per call. "Which rows does a spec quote" has two implementations (scripts/check.ts:481-489, scripts/trace.ts:94-98), and D-49 would need a third. Nothing answers "what rests on this row" and nothing checks cycles or orphans. REQ-45 fixed only the gate.

## Evidence
From the team's research of 2026-12-04, read from the code and from the sources below. One chain build is 469 ms on 145 documents (REQ-45). Edge and rebuild counts come from reading the code, not from instrumented runs. Prior art keeps one graph of items with typed links and offers impact, orphan and cycle queries: Bazel Skyframe and `rdeps` (https://bazel.build/reference/skyframe, https://bazel.build/query/guide); Doorstop `check_for_cycle` (https://github.com/doorstop-dev/doorstop/blob/develop/doorstop/core/tree.py); OpenFastTrace orphan and cycle detection (https://github.com/itsallcode/openfasttrace/blob/main/doc/spec/design.md); sphinx-needs `needflow` (https://sphinx-needs.readthedocs.io/en/stable/directives/needflow.html). On early cutoff by content hash: Build Systems a la Carte (https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/).

## Decision
Accepted, owner 2026-12-04, D-52.
- LD-1: one in-memory graph per process, nodes at row granularity with content hashes, typed edges, built by one walk. Status, drift, trace and the gate become views of it, and verdicts are identical before and after, compared on this repository. No format change, no stored state.
- LD-2: REQ-44 (D-49) is built on the graph, after it. Build order: REQ-38, REQ-46, REQ-44, then the rest of D-50's order.
- LD-3: two queries the owner can run, the impact of a row (what reaches it by reverse edges) and the orphans (loose pieces), and a cycle check. A rendered drawing is out of scope for now.
- LD-4: when a quoted row changes, the tests that cover it and the spec's Files are reported as a warning, not a failure.
- LD-5: Scriptorium answers which specs are independent, meaning no shared Files path; the puppeteering plugin uses it to order tasks.
- LD-6: out of scope: the cross-run cache, deferred by D-50 (REQ-45 LD-4) until measured.

Related: [REQ-44](REQ-44-narrow-reapproval.md) gets its quote lookup from the graph; [REQ-45](REQ-45-gate-computes-once.md) fixed the gate alone.
