"""Build the Slip demo video from a recorder run.

Every beat is held entirely inside the seconds where its finished screen is on
camera: the recorder screenshots at shotAt (ms from context creation) and then
holds six seconds, so the window [shotAt+0.3, shotAt+5.3] contains only the
finished screen. The one calibration is the welcome beat, matched against the
video to recover the offset between the recorder clock and the video clock.
"""
import subprocess, json, os, sys, tempfile

SRC = sys.argv[1]
BEATDIR = sys.argv[2]
OUT = sys.argv[3]
FONT = "/usr/share/fonts/truetype/quicksand/Quicksand-Medium.ttf"
FONTB = "/usr/share/fonts/truetype/quicksand/Quicksand-Bold.ttf"
W, H = 1440, 900

CAPTIONS = {
    "welcome":  "Slip. A money desk for a one-person shop.",
    "board":    "Who owes me this week? Every open order, worst first.",
    "reminder": "Tap Remind. The message is drafted for that customer.",
    "slip":     "Show me ORD-1041. Items, total, paid, still owed.",
    "form":     "Record payment. The form opens on the balance.",
    "settled":  "Submit. The slip comes back settled.",
    "month":    "How did November go? Collected, still owed, best week.",
}
ORDER = ["welcome", "board", "reminder", "slip", "form", "settled", "month"]
HOLD = 5.0
LEAD = 0.3

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("FAILED:", " ".join(cmd)[:200]); print(r.stderr[-1500:]); sys.exit(1)
    return r.stdout

def gray(path, ss=None):
    cmd = ["ffmpeg", "-v", "error"]
    if ss is not None: cmd += ["-ss", str(ss)]
    cmd += ["-i", path, "-frames:v", "1", "-vf", "scale=64:40", "-pix_fmt", "gray", "-f", "rawvideo", "-"]
    return subprocess.run(cmd, capture_output=True).stdout[:64*40]

dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC]).strip())
marks = json.load(open(os.path.join(BEATDIR, "marks.json")))["beats"]
by = {b["name"]: b for b in marks}

# Calibrate the recorder clock against the video clock on the welcome beat.
ref = gray(os.path.join(BEATDIR, "beat-welcome.png"))
best, bestscore = None, 1e9
t = 0.0
while t < min(dur, 40):
    s = gray(SRC, t)
    if len(s) == 64*40:
        sc = sum(abs(a-b) for a, b in zip(ref, s)) / (64*40)
        if sc < bestscore: best, bestscore = t, sc
    t += 0.25
offset = best - by["welcome"]["shotAt"] / 1000.0
print(f"welcome matched at {best:.2f}s (score {bestscore:.2f}) offset {offset:+.2f}s")

tmp = tempfile.mkdtemp()
segs = []

def card(text, sub, secs, path):
    vf = (f"drawtext=fontfile={FONTB}:text='{text}':fontcolor=0x111111:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2-40,"
          f"drawtext=fontfile={FONT}:text='{sub}':fontcolor=0x555555:fontsize=30:x=(w-text_w)/2:y=(h-text_h)/2+50")
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"color=c=0xFBFAF7:s={W}x{H}:d={secs}:r=30",
         "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", path])
    return path

segs.append(card("Slip", "A money desk for a one-person shop", 2.6, f"{tmp}/00-title.mp4"))

for i, name in enumerate(ORDER):
    b = by[name]
    start = b["shotAt"] / 1000.0 + offset + LEAD
    cap = CAPTIONS[name]
    seg = f"{tmp}/{i+1:02d}-{name}.mp4"
    vf = (f"drawbox=x=0:y={H-96}:w={W}:h=96:color=0x0A0A0A@0.90:t=fill,"
          f"drawtext=fontfile={FONT}:text='{cap}':fontcolor=white:fontsize=34:x=(w-text_w)/2:y={H-96}+34")
    run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start:.3f}", "-t", f"{HOLD}", "-i", SRC,
         "-vf", vf + ",fps=30,scale=1440:900", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
         "-preset", "medium", seg])
    segs.append(seg)
    print(f"{name:9s} window {start:.2f} -> {start+HOLD:.2f}")

segs.append(card("Built with OpenUI", "Burn The Chat buildathon  ·  Application track", 2.4, f"{tmp}/99-end.mp4"))

lst = f"{tmp}/list.txt"
open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", OUT])
d = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT]).strip()
print("wrote", OUT, "duration", round(float(d), 2), "s")
