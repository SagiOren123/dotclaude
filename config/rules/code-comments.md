# code-comments

What a code comment may say, and how long it may run. Applies when writing, editing, or reviewing comments.

A comment earns its place by saying what the code cannot show: the reason, a constraint, an edge case, a contract, a workaround, a security or performance cost, a legal notice. Never strip one of those.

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

When cleaning comments, change only comments. Leave the code, names, and formatting as they are.
