#!/usr/bin/env python3
"""Send screenshots + brief to claude-opus-5-5 and gpt-6.1-sol for art critique.
Usage: consult.py <round> <img1> [img2 img3]
Saves docs/iterations/roundN/{brief.md,opus.md,sol.md,usage.json,shots/}
"""
import base64, io, json, sys, time, urllib.error, urllib.request, os, shutil
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request
from PIL import Image

ROOT = os.path.expanduser("~/workspace/xiaomonsteer-xiaobai")
PRICES = {"claude-opus-5-5": (4.0, 20.0), "gpt-6.1-sol": (2.0, 10.0)}

BRIEF = """You are an art director critiquing screenshots of a 2D web game, round {round} of 5.
Game: "Xiaobai" — a slapstick side-view game. A slim fair-skinned girl with long dark hair, barefoot, white short dress, runs right across a grungy street dodging beer bottles thrown from balconies. Style target: Hobo (Flash game) homage — bold ink outlines, squash-and-stretch slapstick, grungy funny street — BUT the girl must look like a polished illustrated character, NOT a wooden mannequin, NOT stick figure, NOT flat geometric/paper cutout. The user rejected the previous version exactly for reading as "wooden man + geometric shapes". All art is code-drawn (SVG/canvas-painted textures rigged in Phaser), no raster illustration assets, so fixes must be implementable in code-drawn vector/painted shapes.
Screenshots attached: {labels}.
Answer in English, max ~500 words, priority order, concrete and specific (name exact shapes/parts):
1. VERDICT: Does Xiaobai still read as wooden/geometric/paper? Score 1-10 (10 = fully illustrated character). Exactly which parts/shapes cause that read?
2. TOP FIXES: the 5 highest-leverage concrete changes (character first, then background, composition, poses). For each: what to change and how (silhouette, shading, line, proportion).
3. TECHNIQUE: one code-drawing technique that best escapes geometric shapes here.
No praise padding. Be blunt."""

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused")

def img_b64(path):
    im = Image.open(path).convert("RGB")
    if im.width > 1150:
        im = im.resize((1150, int(im.height * 1150 / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=82)
    return base64.b64encode(buf.getvalue()).decode()

def post(url, headers, body, connector, host):
    req = urllib.request.Request(url, data=json.dumps(body).encode(),
                                 headers=headers, method="POST")
    add_surrogate_to_request(req, connector, allowed_hosts=[host])
    t0 = time.time()
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=300) as r:
            return r.status, json.loads(r.read().decode()), round(time.time()-t0, 1)
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read().decode(errors="replace")[:800]}, round(time.time()-t0, 1)

def ask_opus(brief, imgs, attempt=1):
    host = "gzpro-mfhj1cry-eastus2.services.ai.azure.com"
    content = [{"type": "image", "source": {"type": "base64",
                "media_type": "image/jpeg", "data": d}} for d in imgs]
    content.append({"type": "text", "text": brief})
    body = {"model": "claude-opus-5-5", "max_tokens": 7000,
            "messages": [{"role": "user", "content": content}]}
    if attempt == 1:
        body["thinking"] = {"type": "adaptive"}
        body["output_config"] = {"effort": "low"}
    status, data, secs = post(f"https://{host}/anthropic/v1/messages",
        {"Content-Type": "application/json", "anthropic-version": "2023-06-01"},
        body, "custom.claude-foundry", host)
    text = "".join(b.get("text", "") for b in data.get("content", [])
                   if isinstance(b, dict)) if status == 200 else ""
    return status, text, data.get("usage"), data.get("stop_reason"), secs, data.get("error")

def ask_sol(brief, imgs, attempt=1):
    host = "gzpro-mfhj1cry-eastus2.cognitiveservices.azure.com"
    content = [{"type": "input_image",
                "image_url": f"data:image/jpeg;base64,{d}"} for d in imgs]
    content.append({"type": "input_text", "text": brief})
    body = {"model": "gpt-6.1-sol", "max_output_tokens": 7000,
            "reasoning": {"effort": "low" if attempt == 1 else "minimal"},
            "input": [{"role": "user", "content": content}]}
    status, data, secs = post(
        f"https://{host}/openai/responses?api-version=2025-04-01-preview",
        {"Content-Type": "application/json"}, body, "custom.gzpro-llm", host)
    text = data.get("output_text") or ""
    if not text:
        for item in data.get("output", []) or []:
            for part in item.get("content", []) or []:
                text += part.get("text", "")
    return status, text, data.get("usage"), data.get("status"), secs, data.get("error")

def norm_usage(model, u):
    if not u: return {"input": 0, "output": 0, "thinking": None, "cached": 0}
    if model.startswith("claude"):
        return {"input": u.get("input_tokens", 0), "output": u.get("output_tokens", 0),
                "thinking": (u.get("output_tokens_details") or {}).get("thinking_tokens"),
                "cached": u.get("cache_read_input_tokens", 0),
                "cache_write": u.get("cache_creation_input_tokens", 0)}
    det = u.get("output_tokens_details") or {}
    idet = u.get("input_tokens_details") or {}
    return {"input": u.get("input_tokens", 0), "output": u.get("output_tokens", 0),
            "thinking": det.get("reasoning_tokens"), "cached": idet.get("cached_tokens", 0)}

def main():
    rnd = sys.argv[1]; paths = sys.argv[2:]
    labels = ", ".join(os.path.basename(p) for p in paths)
    brief = BRIEF.format(round=rnd, labels=labels)
    outdir = os.path.join(ROOT, "docs/iterations", f"round{rnd}")
    os.makedirs(os.path.join(outdir, "shots"), exist_ok=True)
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
                    f.write(f"# {model} round {rnd}\n\n{text}\n")
                break
        results[name] = {"model": model, "attempts": attempts}
    with open(os.path.join(outdir, "usage.json"), "w") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    total = sum(a["cost_usd"] for r in results.values() for a in r["attempts"])
    print(f"round {rnd} total cost ${total:.4f}")

if __name__ == "__main__":
    main()
