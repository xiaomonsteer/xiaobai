#!/usr/bin/env python3
"""Ask claude-fable-5-2 to DIRECTLY EDIT modeling data.
Usage: consult-fable.py <round> <brief.md> <img1> [img2 ...]
Brief file already contains target spec + current code. Saves into
docs/iterations/modeling-fable/roundN/: brief.md, fable.md, usage.json, shots/
Price claude-fable-5-2: $8 in / $40 out per 1M (list, cache read $0.20)."""
import base64, io, json, os, shutil, sys, time, urllib.error, urllib.request
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request
from PIL import Image

ROOT = os.path.expanduser("~/workspace/xiaomonsteer-xiaobai")
HOST = "gzpro-mfhj1cry-eastus2.services.ai.azure.com"
MODEL = "claude-fable-5-2"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        raise RuntimeError("redirect refused")

def img_b64(path):
    im = Image.open(path).convert("RGB")
    if im.width > 1500:
        im = im.resize((1500, int(im.height * 1500 / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode()

def ask(brief, imgs, attempt):
    content = [{"type": "image", "source": {"type": "base64",
                "media_type": "image/jpeg", "data": d}} for d in imgs]
    content.append({"type": "text", "text": brief})
    body = {"model": MODEL, "max_tokens": int(os.environ.get("FABLE_MAX_TOKENS","24000")), "stream": True,
            "messages": [{"role": "user", "content": content}]}
    if attempt == 1:
        body["thinking"] = {"type": "adaptive"}
        body["output_config"] = {"effort": "low"}
    else:  # changed settings on retry, never resend unchanged
        body["max_tokens"] = int(os.environ.get("FABLE_MAX_TOKENS","24000"))+4000
        body["thinking"] = {"type": "adaptive"}
        body["output_config"] = {"effort": "medium"}
    req = urllib.request.Request(
        f"https://{HOST}/anthropic/v1/messages",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json",
                 "anthropic-version": "2023-06-01"}, method="POST")
    add_surrogate_to_request(req, "custom.claude-foundry", allowed_hosts=[HOST])
    t0 = time.time()
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=600) as r:
            status = r.status
            text, usage, stop = "", {}, None
            for raw in r:
                line = raw.decode(errors="replace").strip()
                if not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                if payload == "[DONE]":
                    break
                try:
                    ev = json.loads(payload)
                except json.JSONDecodeError:
                    continue
                if ev.get("type") == "message_start":
                    usage.update(ev.get("message", {}).get("usage") or {})
                elif ev.get("type") == "content_block_delta":
                    text += (ev.get("delta") or {}).get("text", "")
                elif ev.get("type") == "message_delta":
                    stop = (ev.get("delta") or {}).get("stop_reason", stop)
                    usage.update(ev.get("usage") or {})
                elif ev.get("type") == "error":
                    return 502, {"error": str(ev)[:1000]}, round(time.time() - t0, 1)
            data = {"content": [{"type": "text", "text": text}],
                    "usage": usage, "stop_reason": stop}
            return status, data, round(time.time() - t0, 1)
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read().decode(errors="replace")[:1000]}, round(time.time() - t0, 1)
    except Exception as e:  # disconnect/timeout: may have consumed credit
        return 0, {"error": f"{type(e).__name__}: {e}"}, round(time.time() - t0, 1)

def main():
    rnd, brief_path, paths = sys.argv[1], sys.argv[2], sys.argv[3:]
    outdir = os.path.join(ROOT, "docs/iterations/modeling-fable", rnd if not rnd.isdigit() else f"round{rnd}")
    os.makedirs(os.path.join(outdir, "shots"), exist_ok=True)
    brief = open(brief_path).read()
    shutil.copy(brief_path, os.path.join(outdir, "brief.md"))
    for p in paths:
        dst = os.path.join(outdir, "shots", os.path.basename(p))
        if os.path.abspath(p) != dst:
            shutil.copy(p, dst)
    imgs = [img_b64(p) for p in paths]
    attempts = []
    prior = os.path.join(outdir, "usage.json")
    if os.path.exists(prior):
        attempts = json.load(open(prior)).get("attempts", [])
    for attempt in ((1,) if os.environ.get("FABLE_SINGLE") else (1, 2)):
        status, data, secs = ask(brief, imgs, attempt)
        text = "".join(b.get("text", "") for b in data.get("content", [])
                       if isinstance(b, dict)) if status == 200 else ""
        u = data.get("usage") or {}
        inp, out = u.get("input_tokens", 0), u.get("output_tokens", 0)
        cached = u.get("cache_read_input_tokens", 0)
        think = (u.get("output_tokens_details") or {}).get("thinking_tokens")
        cost = (inp - cached) * 8 / 1e6 + cached * 0.20 / 1e6 + out * 40 / 1e6
        attempts.append({"attempt": attempt, "status": status,
                         "stop": data.get("stop_reason"), "seconds": secs,
                         "usage_raw": u, "input": inp, "output": out,
                         "thinking": think, "cached": cached,
                         "cost_usd": round(cost, 4), "error": data.get("error"),
                         "reply_chars": len(text)})
        print(f"fable round{rnd} attempt{attempt}: HTTP {status} "
              f"stop={data.get('stop_reason')} {secs}s in={inp} out={out} "
              f"think={think} cached={cached} cost=${cost:.4f} chars={len(text)}"
              + (f" err={data.get('error')}" if data.get("error") else ""), flush=True)
        with open(os.path.join(outdir, "usage.json"), "w") as f:
            json.dump({"model": MODEL, "attempts": attempts}, f, indent=2)
        if status == 200 and len(text) > 500 and data.get("stop_reason") != "max_tokens":
            with open(os.path.join(outdir, "fable.md"), "w") as f:
                f.write(f"# {MODEL} modeling-fable round {rnd}\n\n{text}\n")
            break
        if status == 200 and text:  # truncated: keep partial, retry changed
            with open(os.path.join(outdir, f"fable-attempt{attempt}-partial.md"), "w") as f:
                f.write(text)
    print("total cost $%.4f" % sum(a["cost_usd"] for a in attempts))

if __name__ == "__main__":
    main()
