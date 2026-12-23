"""Makes the voice track for each reel with svara-TTS (Apache-2.0), fully offline.
Needs llama-server running svara-tts-v1 GGUF on port 8099, and the SNAC decoder ONNX.
Usage: python voice.py <snac.onnx> <out-dir> [reel-id ...]"""
import json, os, sys, urllib.request
import numpy as np, onnxruntime as ort, soundfile as sf

SR, HERE = 24000, os.path.dirname(os.path.abspath(__file__))
snac = ort.InferenceSession(sys.argv[1], providers=["CPUExecutionProvider"])
names = [i.name for i in snac.get_inputs()]

def speak(voice, text, tag, seed):
    body = {"prompt": [128000, 128259, 156939, f"{voice}: {text}" + (f" <{tag}>" if tag else ""), 128260, 128009, 128261, 128257],
            "n_predict": 900, "temperature": 0.7, "top_p": 0.9, "top_k": 40, "repeat_penalty": 1.1, "repeat_last_n": 1024,
            "seed": seed, "return_tokens": True, "cache_prompt": False}
    req = urllib.request.Request("http://127.0.0.1:8099/completion", json.dumps(body).encode(), {"Content-Type": "application/json"})
    toks = json.load(urllib.request.urlopen(req, timeout=300))["tokens"]
    if 128258 in toks: toks = toks[:toks.index(128258)]
    codes = []
    for t in toks:
        c = t - 128266 - (len(codes) % 7) * 4096
        if 0 <= c < 4096: codes.append(c)
    f = np.array(codes[:len(codes) // 7 * 7], dtype=np.int64).reshape(-1, 7)
    lv = [f[:, [0]].reshape(1, -1), f[:, [1, 4]].reshape(1, -1), f[:, [2, 3, 5, 6]].reshape(1, -1)]
    a = snac.run(None, dict(zip(names, lv)))[0].reshape(-1).astype(np.float32)
    loud = np.where(np.abs(a) > 0.02)[0]
    if len(loud): a = a[max(0, loud[0] - 1200):loud[-1] + 2400]
    return a / max(1e-4, np.abs(a).max()) * 0.85

def main():
    out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    for reel in json.load(open(os.path.join(HERE, "reels.json"), encoding="utf-8")):
        if sys.argv[3:] and reel["id"] not in sys.argv[3:]: continue
        track, timing, t = [np.zeros(int(SR * .3), np.float32)], [], .3
        for n, line in enumerate(reel["lines"]):
            who, text, _, tag = line[:4]; gap = line[4] if len(line) > 4 else 0
            # Retry only when a take is far from a natural speaking pace; keep the closest.
            want, takes = len(text) / 14, []
            for k in range(3):
                takes.append(speak(reel["cast"][who]["voice"], text, tag, 11 + n * 10 + k))
                if 0.65 < len(takes[-1]) / SR / want < 1.5: break
            a = min(takes, key=lambda x: abs(len(x) / SR - want))
            track += [np.zeros(int(SR * gap), np.float32), a]; t += int(SR * gap) / SR
            env = [float(np.sqrt(np.mean(a[i:i + 1600] ** 2))) for i in range(0, len(a), 1600)]
            top = max(env) or 1
            timing.append({"who": who, "start": round(t, 3), "dur": round(len(a) / SR, 3), "mouth": [round(e / top, 2) for e in env]})
            t += len(a) / SR
            print(reel["id"], n, f"{len(a)/SR:.1f}s (expected ~{want:.1f}s)", flush=True)
        sf.write(os.path.join(out, reel["id"] + ".wav"), np.concatenate(track), SR)
        json.dump(timing, open(os.path.join(out, reel["id"] + ".json"), "w"))
main()
