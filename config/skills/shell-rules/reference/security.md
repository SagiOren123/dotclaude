# Security

## Hostile operands

A filename may hold spaces, newlines, and leading hyphens; only `/` and NUL are excluded. Your own `--` handling does not protect the children you call:

```bash
# GNU find has no reliable `--`: a path starting with - is parsed as an expression
find -- "$path" -type f                  # WRONG: find: unknown predicate '-dashdir'
[[ $path == -* ]] && path=./$path        # RIGHT
find "$path" -type f

# `--` does not neutralize the operand `-`: cat, tar, grep -f still read stdin
cat -- "$f"                              # WRONG when f is exactly -
[[ $f == - ]] && f=./-                   # RIGHT: only the bare - needs it for cat
cat -- "$f"
```

That is why SKILL.md gives `-` one slot only: in a mixed operand list a literal file named `-` and stdin cannot be told apart.
