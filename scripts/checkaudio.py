"""Confirm every narration line starts on its beat.

Decodes the final file's audio, measures short-window energy, and reports where each
line actually begins next to where the edit put it.
"""
import subprocess, sys, array, json

OUT = sys.argv[1]
TIMELINE = json.load(open(sys.argv[2]))
SR = 8000
WIN = 0.02  # 20ms

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", OUT, "-ac", "1", "-ar", str(SR),
                      "-f", "s16le", "-"], capture_output=True).stdout
samples = array.array("h")
samples.frombytes(raw[:len(raw) // 2 * 2])
n = len(samples)
per = int(SR * WIN)
rms = []
for i in range(0, n - per, per):
    chunk = samples[i:i + per]
    s = 0
    for v in chunk:
        s += v * v
    rms.append((s / per) ** 0.5)
peak = max(rms) if rms else 1
thresh = max(300.0, peak * 0.06)

print("peak window rms %.0f, threshold %.0f" % (peak, thresh))

worst = 0.0
for seg in TIMELINE:
    start = seg["start"]
    i0 = max(0, int(start / WIN) - 5)
    i1 = min(len(rms), int((start + seg["clip_dur"] + 0.3) / WIN))
    onset = None
    for i in range(i0, i1):
        if rms[i] > thresh:
            onset = i * WIN
            break
    delta = None if onset is None else (onset - start) * 1000
    if delta is not None:
        worst = max(worst, abs(delta))
    print("%-9s edit %6.2fs  audio %s  delta %s ms" % (
        seg["beat"], start,
        ("%6.2fs" % onset) if onset is not None else "   none",
        ("%+.0f" % delta) if delta is not None else "n/a"))

print("worst offset %.0f ms" % worst)
