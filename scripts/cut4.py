"""Build the Slip demo video, locating each beat's finished screen in the footage.

Each beat screenshot is matched against the video (sampled at 2fps in one pass) so
every caption window sits inside the seconds where that exact screen is on camera.
No clock calibration, so a variable-frame-rate webm cannot shift the windows.
"""
import subprocess, json, os, sys, tempfile

SRC, BEATDIR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
FONT = "/usr/share/fonts/truetype/quicksand/Quicksand-Medium.ttf"
FONTB = "/usr/share/fonts/truetype/quicksand/Quicksand-Bold.ttf"
W, H, SW, SH, FPS = 1440, 900, 64, 40, 2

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
HOLD = 4.0
LEAD = 0.6
FS = SW * SH


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("FAILED:", " ".join(cmd)[:160])
        print(r.stderr[-1200:])
        sys.exit(1)
    return r.stdout


def sig_png(path):
    return subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-frames:v", "1",
                           "-vf", "scale=%d:%d" % (SW, SH), "-pix_fmt", "gray",
                           "-f", "rawvideo", "-"], capture_output=True).stdout[:FS]


def score(a, b):
    return sum(abs(x - y) for x, y in zip(a, b)) / FS


buf = subprocess.run(["ffmpeg", "-v", "error", "-i", SRC, "-vf", "fps=%d,scale=%d:%d" % (FPS, SW, SH),
                      "-pix_fmt", "gray", "-f", "rawvideo", "-"], capture_output=True).stdout
n = len(buf) // FS
frames = [buf[i * FS:(i + 1) * FS] for i in range(n)]
print("sampled %d frames (%.1fs)" % (n, n / float(FPS)))

tmp = tempfile.mkdtemp()
segs = []


def card(text, sub, secs, path):
    vf = ("drawtext=fontfile=%s:text='%s':fontcolor=0x111111:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2-40,"
          "drawtext=fontfile=%s:text='%s':fontcolor=0x555555:fontsize=30:x=(w-text_w)/2:y=(h-text_h)/2+50"
          % (FONTB, text, FONT, sub))
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0xFBFAF7:s=%dx%d:d=%s:r=30" % (W, H, secs),
         "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", path])
    return path


segs.append(card("Slip", "A money desk for a one-person shop", 2.6, tmp + "/00-title.mp4"))
used = []

for i, name in enumerate(ORDER):
    ref = sig_png(os.path.join(BEATDIR, "beat-%s.png" % name))
    scores = [score(ref, f) for f in frames]
    # A beat is a hold, not a flash: prefer the earliest frame that still matches
    # two and four seconds later, which is inside the recorder's six-second hold.
    idx = None
    for j in range(n):
        if used and min(abs(j - u) for u in used) < 3 * FPS:
            continue
        if scores[j] < 0.4 and j + 4 * FPS < n and scores[j + 2 * FPS] < 0.4 and scores[j + 4 * FPS] < 0.4:
            idx = j
            break
    if idx is None:
        idx = min(range(n), key=lambda j: scores[j])
        print("  (no stable match for %s, using best single frame)" % name)
    used.append(idx)
    best = idx / float(FPS)
    later = min(idx + 3 * FPS, n - 1)
    print("%-9s matched %6.2fs (score %.2f, +3s %.2f)" % (name, best, scores[idx], scores[later]))
    start = best + LEAD
    seg = tmp + "/%02d-%s.mp4" % (i + 1, name)
    cap = CAPTIONS[name]
    vf = ("drawbox=x=0:y=%d:w=%d:h=96:color=0x0A0A0A@0.90:t=fill,"
          "drawtext=fontfile=%s:text='%s':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=%d+34"
          % (H - 96, W, FONT, cap, H - 96))
    run(["ffmpeg", "-y", "-v", "error", "-ss", "%.3f" % start, "-t", str(HOLD), "-i", SRC,
         "-vf", vf + ",fps=30,scale=1440:900", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
         "-preset", "medium", seg])
    segs.append(seg)

segs.append(card("Built with OpenUI", "Burn The Chat buildathon  \u00b7  Application track", 2.4, tmp + "/99-end.mp4"))

lst = tmp + "/list.txt"
open(lst, "w").write("".join("file '%s'\n" % s for s in segs))
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", OUT])
d = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", OUT]).strip()
print("wrote", OUT, "duration", round(float(d), 2), "s")
