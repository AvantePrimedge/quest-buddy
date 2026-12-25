"""Record the guide's voice with Google Text-to-Speech (Chirp 3: HD, Leda, Australian English).

  GOOGLE_TTS_KEY=... python tools/make_voice.py      (needs ffmpeg and a Google Cloud key for Text-to-Speech)

Never put the key in this repo or in the app. In Claude's cloud environment the key is added to the request
by the network settings, so GOOGLE_TTS_KEY can stay empty there.

Speaks every line in voice/lines.json and in the packs listed in packs/index.json, and writes one mp3 per sentence
plus audio/manifest.json. Sentences that already have a clip are skipped, so a new pack takes seconds.
Quests listed in voice/hold.json are left out. "--count" shows how many characters it would send, and sends nothing.
"""
import base64, hashlib, json, os, re, subprocess, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
VOICE, SPEED = "en-AU-Chirp3-HD-Leda", 0.95
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def split(t): return [x.strip() for x in re.findall(r"[^.!?…]+[.!?…]*", t) if x.strip()]
def lines():
    out = list(json.load(open(f"{ROOT}/voice/lines.json", encoding="utf-8")))
    def walk(x, key=""):
        if isinstance(x, dict):
            for k, v in x.items(): walk(v, k)
        elif isinstance(x, list):
            for v in x: walk(v, key)
        elif key in ("say", "hint", "intro", "ask", "claim") and isinstance(x, str): out.append(x)
    hold = json.load(open(f"{ROOT}/voice/hold.json", encoding="utf-8"))["quests"]
    for f in json.load(open(f"{ROOT}/packs/index.json"))["packs"] + ["life-skills-1.json"]:
        p = json.load(open(f"{ROOT}/packs/{f}", encoding="utf-8")); p["quests"] = [q for q in p.get("quests", []) if q["id"] not in hold]; walk(p)
        foods = [x["say"] for x in p.get("foods", [])]
        out += [f"{w} {s}." for w in ("First,", "Next,", "Then") for s in foods]
        out += [f"Now {s}." for q in p.get("quests", []) for s in [q["title"]]]
        for q in p.get("quests", []): out.append("Here are some ideas. " + ". ".join(i for s in q["steps"] for i in s.get("ideas", [])))
    # One clip per sentence, so sentences can be shared between lines.
    seen = {}
    for t in out:
        for s in split(re.sub(r"\s+", " ", t.strip())): seen[s] = 1
    return list(seen)

def speak(text):
    body = {"input": {"text": text}, "voice": {"languageCode": "en-AU", "name": VOICE}, "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000, "speakingRate": SPEED}}
    for go in range(5):
        r = urllib.request.Request("https://texttospeech.googleapis.com/v1/text:synthesize", json.dumps(body).encode(), {"Content-Type": "application/json", "X-Goog-Api-Key": os.environ.get("GOOGLE_TTS_KEY") or "set-by-network"})
        try: return base64.b64decode(json.load(urllib.request.urlopen(r, timeout=60))["audioContent"])
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 503) or go == 4: raise SystemExit(f"{e.code} {e.read()[:300]}")
        except OSError:
            if go == 4: raise
        time.sleep(3 * 2 ** go)

def make(job):
    t, f = job; tmp = f"{ROOT}/audio/{f}.part.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "-", "-af", "loudnorm=I=-17:TP=-2", "-ar", "24000", "-ac", "1", "-b:a", "48k", tmp], input=speak(t), check=True); os.replace(tmp, f"{ROOT}/audio/{f}")

def main():
    os.makedirs(f"{ROOT}/audio", exist_ok=True); man = {t: hashlib.sha1(f"{VOICE}{SPEED}{t}".encode()).hexdigest()[:12] + ".mp3" for t in lines()}
    todo = [(t, f) for t, f in man.items() if not os.path.exists(f"{ROOT}/audio/{f}")]
    print(len(man), "sentences,", len(todo), "new,", sum(len(t) for t, _ in todo), "characters")
    if "--count" in sys.argv: return
    with ThreadPoolExecutor(6) as ex: list(ex.map(make, todo))
    for f in os.listdir(f"{ROOT}/audio"):
        if f.endswith(".mp3") and f not in man.values(): os.remove(f"{ROOT}/audio/{f}")
    json.dump(man, open(f"{ROOT}/audio/manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)

if __name__ == "__main__": main()
