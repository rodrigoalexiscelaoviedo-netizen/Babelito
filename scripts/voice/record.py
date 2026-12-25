"""Graba los textos de las salas con Kokoro-82M (licencia Apache 2.0).

Uso: python record.py clips.json carpeta_modelo carpeta_salida [acento] [limite]
Solo graba lo que falta, así que se puede cortar y seguir.
"""
import json, os, sys, time
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

VOICES = {
    "gb": ("en-gb", {"main": "bf_emma", "woman": "bf_isabella", "man": "bm_george"}),
    "us": ("en-us", {"main": "af_heart", "woman": "af_bella", "man": "am_michael"}),
}

clips = json.load(open(sys.argv[1], encoding="utf-8"))
model, out = sys.argv[2], sys.argv[3]
accents = [sys.argv[4]] if len(sys.argv) > 4 else list(VOICES)
if len(sys.argv) > 5:
    clips = clips[: int(sys.argv[5])]
tts = Kokoro(os.path.join(model, "kokoro-v1.0.onnx"), os.path.join(model, "voices-v1.0.bin"))
start, seconds, made = time.time(), 0.0, 0
for accent in accents:
    lang, voices = VOICES[accent]
    os.makedirs(os.path.join(out, accent), exist_ok=True)
    for c in clips:
        path = os.path.join(out, accent, c["id"] + ".mp3")
        if os.path.exists(path):
            continue
        audio, rate = tts.create(c["text"], voice=voices[c["role"]], speed=1.0, lang=lang)
        audio = np.asarray(audio, dtype=np.float32)
        audio *= 0.89 / max(1e-4, float(np.abs(audio).max()))
        pad = np.zeros(int(rate * 0.08), dtype=np.float32)
        audio = np.concatenate([pad, audio, pad])
        tmp = path + ".part"
        sf.write(tmp, audio, rate, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="VARIABLE", compression_level=0.6)
        os.replace(tmp, path)
        seconds += len(audio) / rate
        made += 1
print(f"{made} audios, {seconds:.0f} s de voz en {time.time() - start:.0f} s")
