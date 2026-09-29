from textutil import slugify, truncate_words

def test_slug_basic(): assert slugify("Hello, World!") == "hello-world"
def test_slug_runs(): assert slugify("a  --  b") == "a-b"
def test_slug_edges(): assert slugify("  Trim me  ") == "trim-me"
def test_trunc_drop(): assert truncate_words("one two three four", 2) == "one two…"
def test_trunc_keep(): assert truncate_words("one two", 5) == "one two"
