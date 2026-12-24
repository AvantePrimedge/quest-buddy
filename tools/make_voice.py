"""Record the buddy's voice. Free and offline: uses the open-source Kokoro voice model.

  pip install kokoro-onnx soundfile      (also needs ffmpeg)
  python tools/make_voice.py MODEL.onnx VOICES.bin

Speaks every line in packs/*.json and voice/lines.json, and writes one mp3 per line plus
audio/manifest.json. Lines that already have a clip are skipped, so a new pack takes seconds.
"""
import glob, hashlib, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
VOICE, SPEED = "bf_emma", 0.98
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def split(t): return [x.strip() for x in re.findall(r"[^.!?…]+[.!?…]*", t) if x.strip()]
def lines():
    out = list(json.load(open(f"{ROOT}/voice/lines.json", encoding="utf-8")))
    def walk(x, key=""):
        if isinstance(x, dict):
            for k, v in x.items(): walk(v, k)
        elif isinstance(x, list):
            for v in x: walk(v, key)
        elif key in ("say", "hint", "intro", "ask") and isinstance(x, str): out.append(x)
    for f in sorted(glob.glob(f"{ROOT}/packs/*.json")):
        p = json.load(open(f, encoding="utf-8")); walk(p)
        foods = [x["say"] for x in p.get("foods", [])]
        out += [f"{w} {s}." for w in ("First,", "Next,", "Then") for s in foods]
        out += [f"Now {s}." for q in p.get("quests", []) for s in [q["title"]]]
        for q in p.get("quests", []): out.append("Here are some ideas. " + ". ".join(i for s in q["steps"] for i in s.get("ideas", [])))
    # One clip per sentence, so sentences can be shared between lines.
    seen = {}
    for t in out:
        for s in split(re.sub(r"\s+", " ", t.strip())): seen[s] = 1
    return list(seen)

def main():
    from kokoro_onnx import Kokoro
    k = Kokoro(sys.argv[1], sys.argv[2]); os.makedirs(f"{ROOT}/audio", exist_ok=True); man = {}
    todo = []
    for t in lines():
        f = hashlib.sha1(f"{VOICE}{SPEED}{t}".encode()).hexdigest()[:12] + ".mp3"; man[t] = f
        if not os.path.exists(f"{ROOT}/audio/{f}"): todo.append((t, f))
    def enc(a, r, f): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(r), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-17:TP=-2", "-ar", "24000", "-b:a", "48k", f"{ROOT}/audio/{f}"], input=a.astype("float32").tobytes(), check=True)
    with ThreadPoolExecutor(3) as ex:
        jobs = [ex.submit(enc, *k.create(t, voice=VOICE, speed=SPEED, lang="en-gb"), f) for t, f in todo]
        for j in jobs: j.result()
    for f in os.listdir(f"{ROOT}/audio"):
        if f.endswith(".mp3") and f not in man.values(): os.remove(f"{ROOT}/audio/{f}")
    json.dump(man, open(f"{ROOT}/audio/manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    print(len(man), "lines,", len(todo), "new")
main()
