import json
from docx import Document
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, Spacer, BaseDocTemplate, Frame, PageTemplate
from reportlab.lib.styles import getSampleStyleSheet
from pptx import Presentation
from pptx.util import Inches
import openpyxl

TRUTH = {}
rows = [('Tool', 'Recall', 'Latency ms'), ('dcg', '57/63', '21'), ('no-vibes', '44/63', '623'), ('tirith', '13/14', '156'), ('rtk', '24/24', '2')]
cells = [c for r in rows for c in r]

# 1 docx: headings, bullets, numbered list, table
d = Document(); d.add_heading('Guard Benchmark Report', 0); d.add_heading('Method', 1)
d.add_paragraph('We ran 174 labelled commands through each guard.')
for t in ['Destructive commands', 'Benign near-misses', 'Evasions']: d.add_paragraph(t, style='List Bullet')
for t in ['Build the corpus', 'Run each hook', 'Score with Wilson intervals']: d.add_paragraph(t, style='List Number')
tb = d.add_table(rows=len(rows), cols=3)
for i, r in enumerate(rows):
    for j, c in enumerate(r): tb.cell(i, j).text = c
d.add_heading('Conclusion', 1); d.add_paragraph('Pair dcg with tirith.'); d.save('01_report.docx')
TRUTH['01_report.docx'] = dict(text=['Guard Benchmark Report', 'Method', '174 labelled commands', 'Benign near-misses', 'Score with Wilson intervals', 'Pair dcg with tirith'], cells=cells)

# 2 docx: long prose with footnote-like refs and a second table with numbers
d = Document(); d.add_heading('Quarterly Costs', 0)
d.add_paragraph('Spend rose to $4,812.50 in Q3, up from $3,977.10 in Q2.')
tb = d.add_table(rows=4, cols=3); q = [('Quarter', 'Spend', 'Runs'), ('Q1', '$2,105.00', '1,204'), ('Q2', '$3,977.10', '2,310'), ('Q3', '$4,812.50', '2,947')]
for i, r in enumerate(q):
    for j, c in enumerate(r): tb.cell(i, j).text = c
d.add_paragraph('Note: Q3 includes the verification-rule trials.'); d.save('02_costs.docx')
TRUTH['02_costs.docx'] = dict(text=['Quarterly Costs', '$4,812.50', 'verification-rule trials'], cells=[c for r in q for c in r])

# 3 pdf: single column with table
s = getSampleStyleSheet(); doc = SimpleDocTemplate('03_table.pdf', pagesize=A4)
doc.build([Paragraph('Guard Benchmark Report', s['Title']), Paragraph('Method', s['Heading1']),
           Paragraph('We ran 174 labelled commands through each guard.', s['Normal']), Spacer(1, 10),
           Table([list(r) for r in rows]), Paragraph('Conclusion', s['Heading1']), Paragraph('Pair dcg with tirith.', s['Normal'])])
TRUTH['03_table.pdf'] = dict(text=['Guard Benchmark Report', '174 labelled commands', 'Pair dcg with tirith'], cells=cells)

# 4 pdf: two columns (reading order test)
doc = BaseDocTemplate('04_twocol.pdf', pagesize=A4)
W, H = A4; f1 = Frame(40, 40, W / 2 - 50, H - 80, id='c1'); f2 = Frame(W / 2 + 10, 40, W / 2 - 50, H - 80, id='c2')
doc.addPageTemplates([PageTemplate(id='two', frames=[f1, f2])])
left = ' '.join(f'Left column sentence number {i}.' for i in range(1, 40))
right = ' '.join(f'Right column sentence number {i}.' for i in range(1, 40))
from reportlab.platypus import FrameBreak
doc.build([Paragraph('Two Column Layout', s['Title']), Paragraph(left, s['Normal']), FrameBreak(), Paragraph(right, s['Normal'])])
TRUTH['04_twocol.pdf'] = dict(text=['Two Column Layout', 'Left column sentence number 39', 'Right column sentence number 1.'], cells=[], order=['Left column sentence number 39', 'Right column sentence number 1.'])

# 5 xlsx
wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Results'
for r in rows: ws.append(list(r))
ws2 = wb.create_sheet('Costs')
for r in q: ws2.append(list(r))
wb.save('05_sheet.xlsx')
TRUTH['05_sheet.xlsx'] = dict(text=['Results', 'Costs'], cells=cells + [c for r in q for c in r])

# 6 pptx
p = Presentation(); sl = p.slides.add_slide(p.slide_layouts[1]); sl.shapes.title.text = 'Setup Proposal'
sl.placeholders[1].text = 'Install dcg\nAdd one-line verification rule\nKeep codegraph'
sl2 = p.slides.add_slide(p.slide_layouts[5]); sl2.shapes.title.text = 'Numbers'
t = sl2.shapes.add_table(len(rows), 3, Inches(1), Inches(2), Inches(6), Inches(2)).table
for i, r in enumerate(rows):
    for j, c in enumerate(r): t.cell(i, j).text = c
p.save('06_slides.pptx')
TRUTH['06_slides.pptx'] = dict(text=['Setup Proposal', 'Install dcg', 'Add one-line verification rule', 'Numbers'], cells=cells)
json.dump(TRUTH, open('truth.json', 'w'), indent=1)
print('made', len(TRUTH))
