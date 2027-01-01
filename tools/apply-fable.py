#!/usr/bin/env python3
"""Apply Fable's labeled code blocks to js/rig.js.
Usage: apply-fable.py <round>
Parses docs/iterations/modeling-fable/roundN/fable.md blocks:
  - BLOCK <name> followed by fenced js code.
Replaces same-named top-level function/const in rig.js (brace-matched).
drawHairMass/drawDress are inserted before the class and the inline
hair/dress sections in update() are replaced with calls (first time only).
Backs up rig.js to roundN/rig-before-round.js, writes roundN/applied.md."""
import os, re, shutil, sys

ROOT = os.path.expanduser("~/workspace/xiaomonsteer-xiaobai")
rnd = sys.argv[1]
rdir = os.path.join(ROOT, "docs/iterations/modeling-fable", f"round{rnd}")
src = open(os.path.join(rdir, "fable.md")).read()
rig_path = os.path.join(ROOT, "js/rig.js")
rig = open(rig_path).read()
shutil.copy(rig_path, os.path.join(rdir, "rig-before-round.js"))

# parse blocks: heading/line containing BLOCK <name>, then ```js ... ```
blocks = {}
for m in re.finditer(r"BLOCK\s+(\w+)[^\n]*\n+```(?:js|javascript)?\n(.*?)```",
                     src, re.S):
    blocks[m.group(1)] = m.group(2).strip() + "\n"
if not blocks:  # // BLOCK name inside one fence
    parts = re.split(r"(?m)^//\s*BLOCK\s+(\w+)\s*$", src)
    for i in range(1, len(parts) - 1, 2):
        body = parts[i + 1].split("```")[0].strip()
        blocks[parts[i]] = body + "\n"
print("blocks found:", sorted(blocks))

def span_of(code, start):
    """Return (start,end) of top-level decl starting at index start,
    brace/bracket matched, string/comment aware enough for this file."""
    i = code.index("{", start) if code[start:start+200].find("[") in (-1,) or \
        code.index("{", start) < (code.index("[", start) if "[" in code[start:start+200] else 1 << 30) else code.index("[", start)
    # simpler: first { or [ after =
    eq = code.find("=", start)
    cand = [p for p in (code.find("{", start), code.find("[", start)) if p != -1]
    i = min(cand)
    pairs = {"{": "}", "[": "]", "(": ")"}
    stack, j, instr, esc, line_c, block_c = [], i, None, False, False, False
    while j < len(code):
        c, nxt = code[j], code[j + 1] if j + 1 < len(code) else ""
        if line_c:
            if c == "\n": line_c = False
        elif block_c:
            if c == "*" and nxt == "/": block_c = False; j += 1
        elif instr:
            if esc: esc = False
            elif c == "\\": esc = True
            elif c == instr: instr = None
        elif c == "/" and nxt == "/": line_c = True
        elif c == "/" and nxt == "*": block_c = True
        elif c in "\"'`": instr = c
        elif c in pairs: stack.append(pairs[c])
        elif stack and c == stack[-1]:
            stack.pop()
            if not stack:
                end = j + 1
                if end < len(code) and code[end] == ";": end += 1
                return start, end
        j += 1
    raise ValueError("unbalanced from %d" % start)

def replace_decl(code, name, new):
    m = re.search(r"(?m)^(export\s+)?(function\s+%s\b|const\s+%s\b)" % (name, name), code)
    if not m:
        return code, False
    s, e = span_of(code, m.start())
    return code[:s] + new.rstrip() + code[e:], True

log = []
for name in ["legStations", "armStations", "drawHand", "drawFoot",
             "POSES", "RUN_KEYS"]:
    if name in blocks:
        rig, ok = replace_decl(rig, name, blocks[name])
        log.append(f"{name}: {'replaced' if ok else 'NOT FOUND in rig'}")
if "drawHead" in blocks:
    # block contains headOutline + drawHead; replace from headOutline to end of drawHead
    m = re.search(r"(?m)^function\s+headOutline\b", rig)
    m2 = re.search(r"(?m)^export\s+function\s+drawHead\b", rig)
    if m and m2:
        _, e = span_of(rig, m2.start())
        rig = rig[:m.start()] + blocks["drawHead"].rstrip() + rig[e:]
        log.append("drawHead(+headOutline): replaced")
    else:
        rig, ok = replace_decl(rig, "drawHead", blocks["drawHead"])
        log.append(f"drawHead: {'replaced' if ok else 'NOT FOUND'}")

for name, marker, call in [
    ("drawHairMass", "    // ---- hair:", 
     "    this.gHair.clear();\n    drawHairMass(this.gHair, q, state, t, speedK, this.hairLag, input.phaseTime);\n\n"),
    ("drawDress", "    // ---- dress draped",
     "    this.gDress.clear();\n    drawDress(this.gDress, q, state, t);\n\n"),
]:
    if name not in blocks:
        continue
    if re.search(r"(?m)^(export\s+)?function\s+%s\b" % name, rig):
        rig, ok = replace_decl(rig, name, blocks[name])
        log.append(f"{name}: replaced existing")
    else:
        # insert before class, replace inline section with call
        idx = rig.index("export class XiaobaiRig")
        rig = rig[:idx] + blocks[name] + "\n" + rig[idx:]
        s = rig.index(marker)
        end_marker = "    // ---- near leg ----" if name == "drawHairMass" else "    // ---- head ----"
        e = rig.index(end_marker)
        rig = rig[:s] + call + rig[e:]
        log.append(f"{name}: inserted + inline section replaced with call")

open(rig_path, "w").write(rig)
open(os.path.join(rdir, "applied.md"), "w").write(
    "# Applied from Fable round %s\n\n" % rnd + "\n".join("- " + x for x in log) + "\n")
print("\n".join(log))
