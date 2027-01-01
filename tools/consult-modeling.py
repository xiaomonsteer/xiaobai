#!/usr/bin/env python3
"""Character-modeling critique: send model sheet to claude-opus-5-5 + gpt-6.1-sol.
Usage: consult-modeling.py <round> <img1> [img2 ...]
Reads optional docs/iterations/modeling/roundN/notes.md (changes/faults seen).
Saves brief.md, opus.md, sol.md, usage.json, shots/ in that dir."""
import base64, io, json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from consult import ask_opus, ask_sol, norm_usage, PRICES
from PIL import Image

ROOT = os.path.expanduser("~/workspace/xiaomonsteer-xiaobai")

BRIEF = """You are a character-design / animation modeling director. Round {round} of 5 polishing ONLY the character model of "Xiaobai" (background/gameplay are out of scope; the attached sheet isolates her on neutral ground: idle, run contact/passing/push, skid, hit/fall, win jump, head close-ups, same scale, ground line marked).

Character canon: slim fair-skinned girl, long dark hair, barefoot, white short dress with red sash/bow, big expressive eyes, front teeth near normal size, tasteful. Style: Hobo (Flash game) homage — bold ink, slapstick squash-and-stretch — but she must read as a polished illustrated character, NOT wooden mannequin, NOT geometric shapes, NOT paper-jointed doll. The user rejected earlier versions for exactly that and now says the modeling itself must change.
Technique constraints: all code-drawn in Phaser (per-frame filled bezier contour masses interpolated between authored key poses; cel shadow/rim/occlusion; variable-width ink). No raster illustration assets. Banned: capsule limbs, circle/ellipse primitives as final forms, uniform-width tubes, joint seam rings, mitten hands, paddle feet, bell/triangle skirt, blade hair, symmetrical idle.
Priorities, in order: 1) silhouette + proportions, 2) pose construction (weight, line of action), 3) face/hands/feet modeling, 4) shading/line finish.
{notes}
Answer in English, 500-700 words max, priority order, blunt, no praise padding:
1. VERDICT + score 1-10 (10 = fully illustrated character model). Where exactly does she still read wooden/geometric/paper-jointed? Name the exact mass/contour/pose.
2. MODELING BLUEPRINT for the worst parts: proportions in head-units (state your target total height in heads and where waist/hip/knee/shoulder land), silhouette landmarks, and how torso/dress mass, hair mass, arms, legs, hands, feet, face should be constructed — shapes to use, shapes to ban, width ratios (e.g. thigh:calf:ankle).
3. POSE FAULTS: run cycle + fall — weight, line of action, limb overlap/foreshortening, ground contact. Concrete joint/angle corrections.
{sketch}"""

SKETCH = """4. SKETCH IN WORDS: give a coordinate-level construction I can test in code for (a) one leg in run-contact pose and (b) the dress silhouette in idle — landmark points/widths in a 0-100 box, front/back edge asymmetry included. I will implement and screenshot-test it; be precise rather than poetic.
"""

def img_b64(path):
    im = Image.open(path).convert("RGB")
    if im.width > 1500:
        im = im.resize((1500, int(im.height * 1500 / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode()

def main():
    rnd = sys.argv[1]; paths = sys.argv[2:]
    outdir = os.path.join(ROOT, "docs/iterations/modeling", f"round{rnd}")
    os.makedirs(os.path.join(outdir, "shots"), exist_ok=True)
    notes = ""
    notes_path = os.path.join(outdir, "notes.md")
    if os.path.exists(notes_path):
        notes = "Round notes (what changed / faults already seen):\n" + open(notes_path).read().strip() + "\n"
    brief = BRIEF.format(round=rnd, notes=notes, sketch=SKETCH if rnd == "1" else "")
    for p in paths:
        dst = os.path.join(outdir, "shots", os.path.basename(p))
        if os.path.abspath(p) != dst:
            shutil.copy(p, dst)
    with open(os.path.join(outdir, "brief.md"), "w") as f: f.write(brief + "\n")
    imgs = [img_b64(p) for p in paths]
    results = {}
    for name, model, fn in [("opus", "claude-opus-5-5", ask_opus),
                            ("sol", "gpt-6.1-sol", ask_sol)]:
        attempts = []
        for attempt in (1, 2):
            status, text, usage, stop, secs, err = fn(brief, imgs, attempt)
            nu = norm_usage(model, usage)
            pin, pout = PRICES[model]
            cost = nu["input"] * pin / 1e6 + nu["output"] * pout / 1e6
            attempts.append({"attempt": attempt, "status": status, "stop": stop,
                             "seconds": secs, "usage_raw": usage, "usage": nu,
                             "cost_usd": round(cost, 4), "error": err,
                             "reply_chars": len(text)})
            print(f"{name} attempt{attempt}: HTTP {status} stop={stop} {secs}s "
                  f"in={nu['input']} out={nu['output']} think={nu['thinking']} "
                  f"cached={nu['cached']} cost=${cost:.4f} chars={len(text)}"
                  + (f" err={err}" if err else ""), flush=True)
            if status == 200 and len(text) > 200:
                with open(os.path.join(outdir, f"{name}.md"), "w") as f:
                    f.write(f"# {model} modeling round {rnd}\n\n{text}\n")
                break
        results[name] = {"model": model, "attempts": attempts}
    with open(os.path.join(outdir, "usage.json"), "w") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    total = sum(a["cost_usd"] for r in results.values() for a in r["attempts"])
    print(f"modeling round {rnd} total cost ${total:.4f}")

if __name__ == "__main__":
    main()
