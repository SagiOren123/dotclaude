# code-comments

What a code comment may say, and how long it may run. Applies when writing, editing, or reviewing comments.

A comment earns its place by saying what the code cannot show: the reason, a constraint, an edge case, a contract, a workaround, a security or performance cost, a legal notice. Never strip one of those, unless the claim check below retires it.

**Cut:**
- Restating the line, declaration, or signature (`// Initialize count`, `@param price The price.`).
- Step narration (`// Step 1: …`, `// First … Finally …`) and a comment on every line.
- Empty labels (`// Main logic`, `// Helper function`, `// Note: important`).
- TODOs that name no task. Keep a TODO only if it says what and why.
- Banners (`// ===== AUTH =====`), ALL CAPS labels, emoji, end markers (`} // end if`).

**Shape:**
- One comment per logical block, not per line. A block that needs none gets none.
- One line; two only when the second carries a new fact. Drop "because X, so Y, therefore Z" chains, and issue numbers or version history unless a removal condition needs them.
- Short, sentence case, plain voice: `// Validate credentials before issuing a token.`
- Doc comments (rustdoc, docstrings, JSDoc) follow the language's convention: a one-line summary plus the contract sections it needs (`# Errors`, `# Panics`, `# Safety`, `Raises:`). `SAFETY:` and `TODO:` are tags, not ALL CAPS labels.

**A claim comment** (`do not remove`, `must run before X`, `fine for now`, a paragraph justifying a workaround) states a constraint the code does not enforce: check it against the code.
- Confirmed, and caused by something outside our control (a vendor, platform, or protocol quirk): keep it.
- Confirmed, in our own code: propose the test, type, or lint that enforces it, or the rename, extract, or type that makes it obvious; the comment goes once that lands.
- Refuted by the code: cut it.
- Neither confirmed nor refuted by the code (it rests on runtime behavior, an outside system, or history): keep it and flag it in the hand-back.
- A workaround in our own code that needs a paragraph to justify it: the fix belongs in the code; keep the comment until the fix lands.

When cleaning comments, change only comments. Leave the code, names, and formatting as they are.
