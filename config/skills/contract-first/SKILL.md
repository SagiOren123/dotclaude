---
name: contract-first
description: Write a function's or module's contract before its body. Use when adding a new module, a public API, or an interface other modules call, or when changing one's contract.
---

# Contract first

The contract is the signature plus a written statement of what it promises, made before any body: a doc comment where the codebase uses them, otherwise in the spec or PR.

Before step 1, read [reference.md](reference.md): what a contract states, who checks each part, how to classify errors, and how a contract may change.

1. **Write the contract.** First write two or three real call sites as the caller would write them, and fit the signature to them, not the reverse. Then, for each new or changed interface in scope: what it does (behaviour, not steps), inputs and their valid ranges, output, side effects, errors and when each occurs, and the invariants it keeps. Expected conditions (bad input, a failed domain rule) get error handling; conditions that should never occur (bugs) get assertions.
2. **Read its length.** A contract longer than the body you expect, or one you cannot write in plain sentences, is the stop signal: the abstraction is wrong. Rework the design before writing code.
3. **Show it.** For a public API or a cross-module interface, show the contract to the user before the body.
4. **Write the body to the contract**, then the tests from it (see `testing`).

Done when every new or changed interface in scope has a written contract and the body matches it.
