import json, subprocess, time, re, os
T = json.load(open('/tmp/lab2/r7/truth.json'))
V = '/tmp/lab/e5/v/bin'


def conv(tool, f):
    t = time.time()
    if tool == 'anydoc':
        r = subprocess.run(['anydoc', f], capture_output=True, text=True)
    elif tool == 'markitdown':
        r = subprocess.run([f'{V}/markitdown', f], capture_output=True, text=True)
    elif tool == 'pypdf':
        if not f.endswith('.pdf'):
            return None, 0
        r = subprocess.run([f'{V}/python', '-c', f"import pypdf;print('\\n'.join(p.extract_text() for p in pypdf.PdfReader('{f}').pages))"], capture_output=True, text=True)
    return r.stdout, round((time.time() - t) * 1000)


def table_cells_in_rows(md, cells):
    # a cell counts as "structured" if it appears inside a markdown table row
    rows = [l for l in md.split('\n') if l.strip().startswith('|')]
    blob = '\n'.join(rows)
    return sum(1 for c in cells if c in blob)


out = {}
os.chdir('/tmp/lab2/r7')
for f, tr in T.items():
    for tool in ['anydoc', 'markitdown', 'pypdf']:
        md, ms = conv(tool, f)
        if md is None:
            continue
        text_ok = sum(1 for x in tr['text'] if x in md)
        cells_present = sum(1 for c in tr['cells'] if c in md)
        cells_table = table_cells_in_rows(md, tr['cells'])
        order_ok = None
        if tr.get('order'):
            a, b = tr['order']; order_ok = (a in md and b in md and md.index(a) < md.index(b))
        out.setdefault(f, {})[tool] = dict(text=f"{text_ok}/{len(tr['text'])}", cells_present=f"{cells_present}/{len(tr['cells'])}",
                                           cells_in_table=f"{cells_table}/{len(tr['cells'])}", reading_order=order_ok, ms=ms, chars=len(md))
        print(f"{f:16} {tool:10} text {text_ok}/{len(tr['text'])} cells {cells_present}/{len(tr['cells'])} in-table {cells_table}/{len(tr['cells'])} order={order_ok} {ms}ms")
json.dump(out, open('/tmp/lab2/results/r7_docs.json', 'w'), indent=1)
