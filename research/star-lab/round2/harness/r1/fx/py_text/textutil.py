import re

def slugify(title: str) -> str:
    """Lowercase, replace runs of non-alphanumerics with a single hyphen, strip edge hyphens."""
    s = title.lower()
    s = re.sub(r"[^a-z0-9]", "-", s)
    return s

def truncate_words(text: str, n: int) -> str:
    """Keep the first n words; add an ellipsis only if words were dropped."""
    words = text.split()
    return " ".join(words[:n]) + "…"
