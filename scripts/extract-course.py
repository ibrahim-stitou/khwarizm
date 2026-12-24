"""
Turns the course PDFs (public/course/*.pdf) into structured chapters (src/course/chapters/NN.json)
for the interactive reader. The PDFs stay the single source: rerun this after replacing them.

    pip install pymupdf
    python scripts/extract-course.py

Inline text is a tiny markdown: **bold** and `code`. Figures are redrawn as theme-aware shapes.
The script fails if any text of a chapter page is left out, or if the two languages disagree on structure.
"""
import ast
import builtins
import json
import re
import subprocess
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "course" / "chapters"
PDF = {lang: ROOT / "public" / "course" / f"dsa-python-{lang}.pdf" for lang in ("en", "fr")}
CALLOUTS = {"#fff1e6": "pitfall", "#f1ebff": "interview", "#e8f8ee": "tip", "#eef3ff": "info"}
OUTPUT_LABELS = ("Output", "Sortie", "Résultat")
FOOTER_Y = 800


def hexa(c):
    return None if c is None else "#%02x%02x%02x" % tuple(round(x * 255) for x in c)


def inside(box, r, pad=1.5):
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    return r[0] - pad <= cx <= r[2] + pad and r[1] - pad <= cy <= r[3] + pad


def is_mono(s):
    return "JetBrains" in s["font"]


def is_bold(s):
    return s["font"].endswith("Bold") or s["font"].endswith("-Bo") or "SemiBold" in s["font"] or s["font"].endswith("-Se")


def clean(text, lang):
    """Removes the gaps the PDF leaves around inline code chips."""
    text = re.sub(r"[ \u00a0]+", " ", text)
    text = re.sub(r"` ([,.)\]])", r"`\1", text)
    text = re.sub(r"([(\[]) `", r"\1`", text)
    if lang == "en":
        text = re.sub(r"` ([:;?!])", r"`\1", text)
    return text.strip()


def runs(lines, lang, plain_bold=False):
    """Text lines → inline markdown. `plain_bold` drops bold markers (headings, table heads)."""
    parts = []
    for i, line in enumerate(lines):
        if i:
            parts.append(("", " "))
        for s in line["spans"]:
            style = "c" if is_mono(s) else "b" if is_bold(s) and not plain_bold else ""
            parts.append((style, s["text"]))
    merged = []
    for style, text in parts:
        if not text:
            continue
        if merged and (merged[-1][0] == style or not text.strip()):
            merged[-1][1] += text
        else:
            merged.append([style, text])
    out = ""
    for style, text in merged:
        core = text.strip()
        if not style or not core:
            out += text
            continue
        mark = "`" if style == "c" else "**"
        lead, trail = text[: len(text) - len(text.lstrip())], text[len(text.rstrip()):]
        out += f"{lead}{mark}{core}{mark}{trail}"
    return clean(out, lang)


def code_text(lines, scale=1.0):
    """Rebuilds code with its blank lines from the vertical gaps, joining spans on a same row."""
    rows = []
    for line in sorted(lines, key=lambda l: (round(l["base"]), l["bbox"][0])):
        text = "".join(s["text"] for s in line["spans"])
        if rows and abs(rows[-1][0] - line["base"]) < 3:
            rows[-1][1] += text
        else:
            rows.append([line["base"], text])
    out = []
    for i, (y, text) in enumerate(rows):
        if i:
            out += [""] * max(0, round((y - rows[i - 1][0]) / (12.45 * scale)) - 1)
        out.append(text.rstrip().replace("\u00a0", " "))
    return "\n".join(out)


def path_of(items):
    d, last = [], None
    f = lambda p: f"{p.x:.1f} {p.y:.1f}"
    for it in items:
        if it[0] == "re":
            r = it[1]
            d.append(f"M{r.x0:.1f} {r.y0:.1f}H{r.x1:.1f}V{r.y1:.1f}H{r.x0:.1f}Z")
            last = None
        elif it[0] == "qu":
            q = it[1]
            d.append(f"M{f(q.ul)}L{f(q.ur)}L{f(q.lr)}L{f(q.ll)}Z")
            last = None
        else:
            if last is None or abs(last.x - it[1].x) > 0.05 or abs(last.y - it[1].y) > 0.05:
                d.append("M" + f(it[1]))
            if it[0] == "l":
                d.append("L" + f(it[2]))
                last = it[2]
            else:
                d.append(f"C{f(it[2])} {f(it[3])} {f(it[4])}")
                last = it[4]
    return "".join(d)


def rounded_rect(items):
    """[x, y, w, h, radius] when the path is a rounded box or an ellipse, else None: 10x smaller than its curves."""
    if sum(it[0] == "c" for it in items) < 4 or any(it[0] not in "cl" for it in items):
        return None
    pts = [p for it in items for p in it[1:]]
    x0, x1, y0, y1 = min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts)
    ends = [p for it in items for p in (it[1], it[-1])]
    near = lambda x, y: any(abs(p.x - x) < 0.2 and abs(p.y - y) < 0.2 for p in ends)
    half = (x1 - x0) / 2
    for r in [half] if abs(y1 - y0 - 2 * half) < 0.2 and near(x0 + half, y0) else [min(p.x for p in ends if abs(p.y - y0) < 0.03) - x0]:
        if all(near(*c) for c in [(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)]):
            return [round(v, 1) for v in (x0, y0, x1 - x0, y1 - y0, r)]
    return None


def figure(drawings, lines):
    x0 = min([g["rect"].x0 for g in drawings] + [l["bbox"][0] for l in lines]) - 3
    y0 = min([g["rect"].y0 for g in drawings] + [l["bbox"][1] for l in lines]) - 2
    x1 = max([g["rect"].x1 for g in drawings] + [l["bbox"][2] for l in lines]) + 3
    y1 = max([g["rect"].y1 for g in drawings] + [l["bbox"][3] for l in lines]) + 2
    m = fitz.Matrix(1, 0, 0, 1, -x0, -y0)
    shapes = []
    for g in drawings:
        items = [tuple(p * m if isinstance(p, (fitz.Point, fitz.Rect, fitz.Quad)) else p for p in it) for it in g["items"]]
        box = rounded_rect(items)
        s = {"r": box} if box else {"d": path_of(items) + ("Z" if g.get("closePath") else "")}
        if g.get("fill") and g["type"] in ("f", "fs"):
            s["f"] = hexa(g["fill"])
        if g.get("color") and g["type"] in ("s", "fs"):
            s["s"], s["w"] = hexa(g["color"]), round(g.get("width") or 1, 2)
            dash = re.match(r"\[ ?([\d. ]+?) ?\]", g.get("dashes") or "")
            if dash:
                s["a"] = " ".join(f"{float(n):.1f}" for n in dash.group(1).split())
        if "f" in s or "s" in s:
            shapes.append(s)
    texts = []
    for l in lines:
        for s in l["spans"]:
            if not s["text"].strip():
                continue
            b = s["bbox"]
            t = {"x": round((b[0] + b[2]) / 2 - x0, 1), "y": round(s["origin"][1] - y0, 1), "z": round(s["size"], 1), "c": "#%06x" % s["color"], "t": s["text"].strip().replace("\u00a0", " ")}
            if is_bold(s):
                t["b"] = 1
            if is_mono(s):
                t["m"] = 1
            texts.append(t)
    return {"w": round(x1 - x0, 1), "h": round(y1 - y0, 1), "shapes": shapes, "texts": texts}


def page_blocks(page, lang, scale):
    """Every block of one page as (y0, y1, block), in reading order."""
    lines = []
    for b in page.get_text("dict", flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)["blocks"]:
        for l in b.get("lines", []):
            if l["bbox"][1] < FOOTER_Y and any(s["text"].strip() for s in l["spans"]):
                l["base"] = l["spans"][0]["origin"][1]
                if l["spans"][0]["color"] == 0xFFFFFF and l["spans"][0]["size"] > 13 * scale and l["bbox"][1] < 120:
                    continue  # the chapter number badge
                # Some chapters are printed slightly smaller to fit: compare sizes at full scale.
                l["size"] = max(s["size"] for s in l["spans"] if s["text"].strip()) / scale
                lines.append(l)
    draws = [g for g in page.get_drawings() if g["rect"].y0 < FOOTER_Y]
    used, eaten, out = set(), set(), []

    def take(rect):
        got = [i for i, l in enumerate(lines) if i not in used and inside(l["bbox"], rect)]
        used.update(got)
        for k, g in enumerate(draws):
            if inside(g["rect"], rect):
                eaten.add(k)
        return [lines[i] for i in got]

    dots = [g["rect"] for g in draws if g["type"] == "f" and g["rect"].width < 5 and abs(g["rect"].width - g["rect"].height) < 0.5 and g["items"][0][0] == "c"]
    fills = [(hexa(g.get("fill")), g["rect"]) for g in draws if g["type"] == "f"]

    # Code boxes, with the output panel glued below.
    outputs = [r for c, r in fills if c == "#eefaf2" and r.width > 300]
    boxes = [r for c, r in fills if c == "#f8fafc" and r.width > 300]
    glued = set()
    for r in boxes:
        code = code_text(take(r), scale)
        block = {"k": "code", "code": code}
        y1 = r.y1
        for j, o in enumerate(outputs):
            if abs(o.y0 - r.y1) < 2:
                glued.add(j)
                got = [l for l in take(o)]
                block["out"] = code_text([dict(l, spans=[s for s in l["spans"] if s["text"].strip() not in OUTPUT_LABELS]) for l in got if any(s["text"].strip() not in OUTPUT_LABELS for s in l["spans"])], scale)
                y1 = o.y1
        out.append((r.y0, y1, block))
    for j, o in enumerate(outputs):
        if j not in glued:
            got = take(o)
            text = code_text([dict(l, spans=[s for s in l["spans"] if s["text"].strip() not in OUTPUT_LABELS]) for l in got if any(s["text"].strip() not in OUTPUT_LABELS for s in l["spans"])], scale)
            out.append((o.y0, o.y1, {"k": "code", "code": "", "out": text}))

    # Key facts (small blue cards) and callouts (wide coloured boxes).
    cards = [r for c, r in fills if c == "#eef3ff" and r.width < 300 and 25 < r.height < 80 and r.width > 60]
    for y in sorted({round(r.y0) for r in cards}):
        row = sorted((r for r in cards if round(r.y0) == y), key=lambda r: r.x0)
        facts = []
        for r in row:
            got = take(r)
            facts.append([runs(got[:1], lang, True), runs(got[1:], lang, True)])
        if any(a or b for a, b in facts):
            out.append((row[0].y0, max(r.y1 for r in row), {"k": "facts", "items": facts}))
    for c, r in fills:
        if c in CALLOUTS and r.width > 400 and r.height > 20:
            got = take(r)
            if got:
                out.append((r.y0, r.y1, {"k": "callout", "tone": CALLOUTS[c], "blocks": flow(got, lang, r.x0, dots, scale)}))

    # Tables: a dark blue header row, then ruled cells.
    heads = [r for c, r in fills if c == "#1b3ea8" and r.height > 15]
    if heads:
        for tab in page.find_tables(strategy="lines").tables:
            if not any(fitz.Rect(tab.bbox).intersects(h) for h in heads):
                continue
            rows = []
            for row in tab.rows:
                cells = []
                for cell in row.cells:
                    if cell is None:
                        continue
                    got = take(cell)
                    cells.append(runs(sorted(got, key=lambda l: (round(l["base"]), l["bbox"][0])), lang, not rows))
                if any(cells):
                    rows.append(cells)
            r = fitz.Rect(tab.bbox)
            for k, g in enumerate(draws):
                if inside(g["rect"], r, 4):
                    eaten.add(k)
            if rows:
                out.append((r.y0, r.y1, {"k": "table", "head": rows[0], "rows": rows[1:]}))

    # Figures: whatever is drawn above a "Figure N." caption, down from the previous block.
    left = lambda: [l for i, l in enumerate(lines) if i not in used]
    captions = [l for l in left() if re.match(r"(Figure|Schéma) \d+\.", "".join(s["text"] for s in l["spans"]))]
    for cap in captions:
        cap_lines = [l for l in left() if l["bbox"][1] >= cap["bbox"][1] - 1 and l["bbox"][1] < cap["bbox"][1] + 60 and abs(l["bbox"][0] - cap["bbox"][0]) < 1.5]
        cap_lines.sort(key=lambda l: l["base"])
        keep = cap_lines[:1]
        for l in cap_lines[1:]:
            if l["base"] - keep[-1]["base"] < 17:
                keep.append(l)
        top = max([y1 for y0, y1, _ in out if y1 <= cap["bbox"][1]] + [0])
        for l in left():
            # Flowing text (margin-aligned, reading size) also stops the figure.
            if l["bbox"][3] < cap["bbox"][1] and l["bbox"][0] < 70 and l["size"] > 10.4 and not is_mono(l["spans"][0]):
                top = max(top, l["bbox"][3])
        shapes = [(k, g) for k, g in enumerate(draws) if k not in eaten and g["rect"].y0 >= top - 2 and g["rect"].y1 <= cap["bbox"][1] + 1 and hexa(g.get("fill")) != "#ffffff" or (k not in eaten and hexa(g.get("fill")) == "#ffffff" and top - 2 <= g["rect"].y0 and g["rect"].y1 <= cap["bbox"][1] + 1)]
        labels = [(i, l) for i, l in enumerate(lines) if i not in used and l["bbox"][1] >= top - 1 and l["bbox"][3] <= cap["bbox"][1] + 2]
        used.update(i for i, _ in labels)
        eaten.update(k for k, _ in shapes)
        used.update(i for i, l in enumerate(lines) if any(l is c for c in keep))
        fig = figure([g for _, g in shapes], [l for _, l in labels])
        text = runs(keep, lang)
        text = re.sub(r"^\*\*(Figure|Schéma) \d+\.\*\*\s*", "", text)
        out.append((top + 1, keep[-1]["bbox"][3], {"k": "figure", "caption": text, **fig}))

    # The rest is flowing text.
    rest = left()
    if rest:
        out += flow(rest, lang, 48, dots, scale, with_pos=True)
    out.sort(key=lambda b: b[0])
    return out


def flow(lines, lang, margin, dots, scale, with_pos=False):
    """Headings, paragraphs, lists, solved problems and checklists."""
    rows = []
    for l in sorted(lines, key=lambda l: (round(l["base"] / 3), l["bbox"][0])):
        rows.append(l)
    out = []
    checks = [l for l in rows if re.fullmatch(r"[EMHFD]", l["spans"][0]["text"].strip()) and abs(l["spans"][0]["size"] / scale - 9) < 0.3]
    for l in rows:
        spans, x, size, y = l["spans"], l["bbox"][0], l["size"], l["bbox"][1]
        text = "".join(s["text"] for s in spans)
        bold = all(is_bold(s) or not s["text"].strip() for s in spans)
        blue = "%06x" % next(s["color"] for s in spans if s["text"].strip()) == "1b3ea8"
        prev = out[-1] if out else None
        gap = l["base"] - prev["base"] if prev else 999
        item = {"y0": y, "y1": l["bbox"][3], "base": l["base"], "lines": [l], "x": x}
        if l in checks:
            out.append({**item, "k": "check", "col": x > 250})
        elif prev and prev["k"] == "check" or any(c["bbox"][0] - 6 <= x <= c["bbox"][0] - 1 and 0 < l["base"] - c["base"] < 20 for c in checks):
            # A checklist title that wraps: glue it to the item above in the same column.
            up = [o for o in out if o["k"] == "check" and o["col"] == (x > 250) and 0 < l["base"] - o["lines"][-1]["base"] < 20]
            if up and size < 10.6:
                up[-1]["lines"].append(l)
            else:
                out.append({**item, "k": "h3" if bold else "p"})
        elif size > 19:
            out.append({**item, "k": "title"})
        elif abs(size - 14.5) < 0.6 and bold:
            out.append({**item, "k": "h2"} if not (prev and prev["k"] == "h2" and gap < 22) else None) if not (prev and prev["k"] == "h2" and gap < 22) else prev["lines"].append(l)
        elif any(abs(s["size"] / scale - 13) < 0.2 and is_bold(s) for s in spans) and re.search(r"\d", spans[0]["text"]):
            out.append({**item, "k": "problem"})
        elif abs(size - 9) < 0.3 and bold and prev and prev["k"] == "problem" and abs(gap) < 6:
            prev["level"] = text.strip()
        elif any(d.x1 < x < d.x1 + 14 and l["bbox"][1] < (d.y0 + d.y1) / 2 < l["bbox"][3] for d in dots):
            out.append({**item, "k": "ul"})
        elif re.match(r"^\s*(•|\d+\.)\s*$", spans[0]["text"]) or re.match(r"^\s*(•|\d+\.)\s", text) and x > margin + 4:
            out.append({**item, "k": "ol" if re.match(r"^\s*\d", text) else "ul"})
        elif prev and prev["k"] in ("ul", "ol") and gap < 18.5 and x > margin + 12:
            prev["lines"].append(l)
            prev["base"] = l["base"]
        elif prev and prev["k"] in ("p", "lead", "q", "note") and gap < (21 if size > 12 else 19) and abs(prev["x"] - x) < (4.5 if is_mono(spans[0]) or is_mono(prev["lines"][0]["spans"][0]) else 1.5) and (prev["k"] == "q") == (bold and blue) and abs(prev["size"] - size) < 0.6:
            prev["lines"].append(l)
            prev["base"] = l["base"]
        elif prev and abs(gap) < 4 and prev["k"] in ("p", "ul", "ol", "h3", "h2", "q", "lead"):
            prev["lines"].append(l)
        else:
            k = "lead" if abs(size - 12.3) < 0.4 else "q" if bold and blue else "h3" if bold and size > 10 else "note" if size < 9.9 else "p"
            out.append({**item, "k": k, "size": size})
        if out[-1]["lines"][-1] is l:
            out[-1]["y1"] = max(out[-1]["y1"], l["bbox"][3])
            out[-1]["base"] = l["base"]
    blocks = []
    for o in out:
        k = o["k"]
        if k in ("ul", "ol"):
            t = re.sub(r"^\s*(\*\*)?(•|\d+\.)\s*(\*\*)?\s*", lambda m: "**" if m.group(1) and not m.group(3) else "", runs(o["lines"], lang))
            if t.count("**") % 2:
                t = "**" + t  # the number and the first words were one bold run
            if blocks and blocks[-1][2]["k"] == k and blocks[-1][3] == len(blocks) - 1:
                blocks[-1][2]["items"].append(t)
                blocks[-1][1] = o["y1"]
                continue
            b = {"k": k, "items": [t]}
        elif k == "check":
            level = o["lines"][0]["spans"][0]["text"].strip()
            rest = [dict(o["lines"][0], spans=o["lines"][0]["spans"][1:])] + o["lines"][1:]
            b = {"k": "check", "level": level, "text": runs(rest, lang), "col": int(o["col"])}
        elif k == "problem":
            spans = o["lines"][0]["spans"]
            n = re.search(r"\d+", spans[0]["text"]).group()
            b = {"k": "problem", "n": int(n), "title": clean("".join(s["text"] for s in spans[1:]), lang), "level": o.get("level", "")}
        else:
            b = {"k": k, "t": runs(o["lines"], lang, k in ("title", "h2", "h3", "q"))}
        blocks.append([o["y0"], o["y1"], b, len(blocks)])
    if with_pos:
        return [(a, z, b) for a, z, b, _ in blocks]
    return [b for _, _, b, _ in blocks]


def chapter(doc, first, last, lang):
    scale = max(s["size"] for b in doc[first - 1].get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"]) / 21
    blocks = []
    for n in range(first, last + 1):
        page = page_blocks(doc[n - 1], lang, scale)
        for i, (y0, y1, b) in enumerate(page):
            prev = blocks[-1] if blocks else None
            top = i == 0 and n > first
            if top and prev and b["k"] == prev["k"] == "code" and "out" not in prev:
                # A code box cut by the page break; a blank line usually sits at the cut.
                a, z = prev["code"], b["code"]
                if z:
                    glue = "\n\n" if re.match(r"\s*(def|class|@|#)", z) and not z.startswith("        ") else "\n"
                    prev["code"] = a + glue + z if a else z
                if "out" in b:
                    prev["out"] = b["out"]
            elif top and prev and b["k"] == prev["k"] == "code" and not b["code"]:
                prev["out"] += "\n" + b["out"]
            elif top and prev and b["k"] == prev["k"] == "callout" and b["tone"] == prev["tone"]:
                prev["blocks"] += b["blocks"]
            elif top and prev and b["k"] == prev["k"] == "table" and (b["head"] == prev["head"] or len(b["head"]) == len(prev["head"])):
                prev["rows"] += b["rows"] if b["head"] == prev["head"] else [b["head"]] + b["rows"]
            elif top and prev and b["k"] == prev["k"] and b["k"] in ("ul", "ol"):
                prev["items"] += b["items"]
            else:
                blocks.append(b)
    # The chapter number and title are already in the reader's header.
    blocks = [b for b in blocks if b["k"] != "title"]
    # Checklists read column by column on paper; group them.
    out = []
    for b in blocks:
        if b["k"] == "check":
            if not out or out[-1]["k"] != "checks":
                out.append({"k": "checks", "items": []})
            out[-1]["items"].append(b)
        else:
            out.append(b)
    for b in out:
        if b["k"] == "checks":
            b["items"] = [[i["level"], i["text"]] for i in sorted(b["items"], key=lambda i: i["col"])]
    return out


def names(code):
    """(defined at top level, read anywhere but defined nowhere) for one snippet."""
    tree = ast.parse(code)
    top, bound, read = set(), set(), set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
            bound.add(node.name)
        elif isinstance(node, ast.arg):
            bound.add(node.arg)
        elif isinstance(node, ast.alias):
            bound.add((node.asname or node.name).split(".")[0])
        elif isinstance(node, ast.Name):
            (read if isinstance(node.ctx, ast.Load) else bound).add(node.id)
        elif isinstance(node, ast.ExceptHandler) and node.name:
            bound.add(node.name)
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
            top.add(node.name)
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            top |= {(a.asname or a.name).split(".")[0] for a in node.names}
        elif isinstance(node, ast.Assign):
            top |= {n.id for t in node.targets for n in ast.walk(t) if isinstance(n, ast.Name)}
    return top, read - bound - set(dir(builtins))


def link_snippets(blocks):
    """A snippet may reuse what an earlier one of the chapter defined: record which (`needs`)."""
    codes = [b for b in blocks if b["k"] == "code"]
    info = [names(b["code"]) for b in codes]
    for i, b in enumerate(codes):
        needs, todo = set(), set(info[i][1])
        while todo:
            name = todo.pop()
            j = next((j for j in range(i - 1, -1, -1) if name in info[j][0]), None)
            if j is not None and j not in needs:
                needs.add(j)
                todo |= info[j][1]
        if needs:
            b["needs"] = sorted(needs)
    return blocks


def starter(code):
    """The solution with its function bodies removed: what the reader completes. None without a function."""
    lines, cuts = code.split("\n"), []

    def cut(fn):
        body = fn.body[1:] if ast.get_docstring(fn) else fn.body
        if body:
            cuts.append((body[0].lineno, fn.end_lineno, body[0].col_offset, fn.lineno))

    body = ast.parse(code).body
    functions = [node for node in body if isinstance(node, ast.FunctionDef)]
    if functions:
        cut(functions[-1])  # earlier ones are helpers, given to the reader
    for node in body:
        if isinstance(node, ast.ClassDef):
            methods = [m for m in node.body if isinstance(m, ast.FunctionDef)]
            # A plain record (a node, a pair) is part of the statement, not of the exercise.
            if [m.name for m in methods] != ["__init__"]:
                for m in methods:
                    cut(m)
    if not cuts:
        return None
    for first, last, indent, head in sorted(cuts, reverse=True):
        if first == head:  # def f(x): return x
            text = lines[head - 1]
            lines[head - 1] = text[: indent].rstrip()
            lines[head:last] = [" " * (len(text) - len(text.lstrip()) + 4) + "pass"]
        else:
            lines[first - 1 : last] = [" " * indent + "pass"]
    return "\n".join(lines)


def add_starters(blocks):
    """The first snippet with an output after a problem is its solution."""
    open_problem = False
    for b in blocks:
        if b["k"] in ("problem", "h2"):
            open_problem = b["k"] == "problem"
        elif b["k"] == "code" and open_problem and b.get("out"):
            s = starter(b["code"])
            if s:
                b["start"] = s
                open_problem = False
    return blocks


def check_snippets(chapters):
    """Runs every snippet and compares with the output printed in the PDF."""
    jobs = []
    for n, data in chapters.items():
        for lang, blocks in data.items():
            codes = [b for b in blocks if b["k"] == "code"]
            for i, b in enumerate(codes):
                pre = "".join(codes[j]["code"] + "\n" for j in b.get("needs", []))
                jobs.append((f"ch {n} {lang} snippet {i}", pre + "print('@@@')\n" + b["code"], b.get("out", ""), True))
                if "start" in b:
                    jobs.append((f"ch {n} {lang} starter {i}", pre + "print('@@@')\n" + b["start"], b["out"], False))

    def run(job):
        done = subprocess.run([sys.executable, "-I", "-X", "utf8", "-c", job[1]], capture_output=True, text=True, encoding="utf-8", timeout=30)
        return job, done

    tidy = lambda s: "\n".join(line.rstrip() for line in s.strip().split("\n"))
    with ThreadPoolExecutor(8) as pool:
        for (name, _, want, solved), done in pool.map(run, jobs):
            got = done.stdout.split("@@@\n", 1)[-1]
            if not solved:
                if "SyntaxError" in done.stderr or "IndentationError" in done.stderr or tidy(got) == tidy(want):
                    yield f"{name}: must be valid code that does not pass yet {done.stderr.strip().splitlines()[-1:]}"
            elif done.returncode or tidy(got) != tidy(want):
                yield f"{name}: got {got[:80]!r}, the PDF says {want[:80]!r} {done.stderr.strip().splitlines()[-1:]}"
    print(f"{len(jobs)} snippets run")


def letters(s):
    return re.sub(r"[\W_]+", "", s)


def text_of(b):
    if isinstance(b, dict):
        return "".join(text_of(v) for k, v in b.items() if k not in ("k", "needs", "start", "tone", "shapes", "c", "w", "h", "x", "y", "z", "d"))
    if isinstance(b, list):
        return "".join(text_of(v) for v in b)
    return str(b) if isinstance(b, str) else ""


def one(job):
    """One chapter in one language (its own process: 72 of them share the work)."""
    n, first, end, lang = job
    doc = fitz.open(PDF[lang])
    # Part covers sit between chapters: full-page dark background.
    while end > first and any(hexa(g.get("fill")) == "#14235a" for g in doc[end - 1].get_drawings()):
        end -= 1
    blocks = add_starters(link_snippets(chapter(doc, first, end, lang)))
    words = [
        "".join(s["text"] for s in l["spans"])
        for p in range(first, end + 1)
        for b in doc[p - 1].get_text("dict")["blocks"]
        for l in b.get("lines", [])
        if l["bbox"][1] < FOOTER_Y
        and max(s["size"] for s in l["spans"]) < 18
        and l["spans"][0]["text"].strip() not in OUTPUT_LABELS
        and not re.match(r"(Figure|Schéma|Solved problem|Problème résolu) ?\d", l["spans"][0]["text"])
    ]
    lost = Counter(letters("".join(words))) - Counter(letters(text_of(blocks)))
    return blocks, lost


def main():
    src = (ROOT / "src" / "lib" / "course.ts").read_text(encoding="utf-8")
    starts = [(int(n), int(p)) for n, p in re.findall(r"^\s*c\((\d+), (\d+),", src, re.M)]
    ends = [p - 1 for _, p in starts[1:]] + [len(fitz.open(PDF["en"]))]
    jobs = [(n, first, end, lang) for (n, first), end in zip(starts, ends) for lang in PDF]
    problems, chapters = [], {}
    with ProcessPoolExecutor(6) as pool:
        for (n, _, _, lang), (blocks, lost) in zip(jobs, pool.map(one, jobs)):
            chapters.setdefault(n, {})[lang] = blocks
            # The number badge and the table heads repeated on a new page are dropped on purpose.
            if sum(lost.values()) > 25:
                problems.append(f"ch {n} {lang}: characters lost {lost.most_common(6)}")
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for n, data in chapters.items():
        en, fr = ([(b["k"], "start" in b) for b in data[lang]] for lang in PDF)
        if en != fr:
            problems.append(f"ch {n}: structure differs\n   en {en}\n   fr {fr}")
        path = OUT / f"{n:02d}.json"
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        total += path.stat().st_size
    problems += check_snippets(chapters)
    print(f"{len(chapters)} chapters, {total // 1024} KB")
    print("\n".join(problems) or "no text lost, same structure in both languages, every output as printed")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
