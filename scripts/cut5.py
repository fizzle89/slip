"""Build the narrated Slip demo.

Each of the nine narration clips starts on its beat's first frame and the beat holds
until the line finishes plus half a second, so no line is ever cut. Captions stay
burned and unchanged, so the film still works muted. Clips are loudness-normalised
to one level; no music, no ducking.

Beat times are found by matching each beat screenshot against the footage (2fps
signature pass, stable for four seconds, no moment reused), so a variable-frame-rate
recording cannot shift a window.
"""
import subprocess, os, sys, tempfile

SRC, BEATDIR, AUDIODIR, OUT = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
FONT = "/usr/share/fonts/truetype/quicksand/Quicksand-Medium.ttf"
FONTB = "/usr/share/fonts/truetype/quicksand/Quicksand-Bold.ttf"
W, H, SW, SH, FPS = 1440, 900, 64, 40, 2
FS = SW * SH

# beat name -> (caption, base hold in seconds)
BEATS = [
    ("title",    None, 2.6),
    ("welcome",  "Slip. A money desk for a one-person shop.", 4.0),
    ("board",    "Who owes me this week? Every open order, worst first.", 4.0),
    ("reminder", "Tap Remind. The message is drafted for that customer.", 4.0),
    ("slip",     "Show me ORD-1041. Items, total, paid, still owed.", 4.0),
    ("form",     "Record payment. The form opens on the balance.", 4.0),
    ("settled",  "Submit. The slip comes back settled.", 4.0),
    ("month",    "How did November go? Collected, still owed, best week.", 4.0),
    ("end",      None, 2.4),
]
CLIPS = [
    "speech-20261217-041133-24aa117d.wav",
    "speech-20261217-041135-0615815e.wav",
    "speech-20261217-041138-2431564d.wav",
    "speech-20261217-041140-f90fd167.wav",
    "speech-20261217-041142-7b972b78.wav",
    "speech-20261217-041144-b29155ca.wav",
    "speech-20261217-041146-0ab3a866.wav",
    "speech-20261217-041148-903896f0.wav",
    "speech-20261217-041151-91d674e1.wav",
]
LEAD = 0.6
TAIL = 0.5


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print("FAILED:", " ".join(cmd)[:200])
        print(r.stderr[-1500:])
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

used = []
starts = {}
for name, _cap, _base in BEATS:
    if name in ("title", "end"):
        continue
    ref = sig_png(os.path.join(BEATDIR, "beat-%s.png" % name))
    scores = [score(ref, f) for f in frames]
    idx = None
    for j in range(n):
        if used and min(abs(j - u) for u in used) < 3 * FPS:
            continue
        if scores[j] < 0.4 and j + 4 * FPS < n and scores[j + 2 * FPS] < 0.4 and scores[j + 4 * FPS] < 0.4:
            idx = j
            break
    if idx is None:
        print("no stable match for", name)
        sys.exit(1)
    used.append(idx)
    starts[name] = idx / float(FPS) + LEAD
    print("%-9s screen at %6.2fs (score %.2f)" % (name, starts[name], scores[idx]))

tmp = tempfile.mkdtemp()
segs = []
timeline = []
t = 0.0

for i, (name, cap, base) in enumerate(BEATS):
    clip = os.path.join(AUDIODIR, CLIPS[i])
    cdur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                      "-of", "csv=p=0", clip]).strip())
    dur = max(base, cdur + TAIL)
    dur = round(dur + 0.02, 2)
    seg = os.path.join(tmp, "%02d-%s.mp4" % (i + 1, name))
    audio = "[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,apad,atrim=0:%.3f[a]" % dur
    if name in ("title", "end"):
        text, sub = ("Slip", "A money desk for a one-person shop") if name == "title" else \
                    ("Built with OpenUI", "Burn The Chat buildathon  \u00b7  Application track")
        vf = ("drawtext=fontfile=%s:text='%s':fontcolor=0x111111:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2-40,"
              "drawtext=fontfile=%s:text='%s':fontcolor=0x555555:fontsize=30:x=(w-text_w)/2:y=(h-text_h)/2+50"
              % (FONTB, text, FONT, sub))
        run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0xFBFAF7:s=%dx%d:d=%.3f:r=30" % (W, H, dur),
             "-i", clip, "-filter_complex", "[0:v]" + vf + ",fps=30,scale=1440:900[v];" + audio,
             "-map", "[v]", "-map", "[a]", "-t", "%.3f" % dur, "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", seg])
    else:
        vf = ("drawbox=x=0:y=%d:w=%d:h=96:color=0x0A0A0A@0.90:t=fill,"
              "drawtext=fontfile=%s:text='%s':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=%d+34"
              % (H - 96, W, FONT, cap, H - 96))
        run(["ffmpeg", "-y", "-v", "error", "-ss", "%.3f" % starts[name], "-t", "%.3f" % dur, "-i", SRC,
             "-i", clip, "-filter_complex",
             "[0:v]" + vf + ",fps=30,scale=1440:900,setsar=1[v];" + audio,
             "-map", "[v]", "-map", "[a]", "-t", "%.3f" % dur, "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", seg])
    segs.append(seg)
    timeline.append({"beat": name, "start": round(t, 2), "dur": dur, "clip": CLIPS[i], "clip_dur": round(cdur, 2)})
    print("%-9s starts %6.2fs  holds %5.2fs  (line %.2fs)" % (name, t, dur, cdur))
    t += dur

lst = os.path.join(tmp, "list.txt")
open(lst, "w").write("".join("file '%s'\n" % s for s in segs))
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", OUT])
info = run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,codec_name,sample_rate,channels",
            "-show_entries", "format=duration", "-of", "default=nw=1", OUT])
print(info)
import json
json.dump(timeline, open(os.path.join(os.path.dirname(OUT), "slip-demo-v3-timeline.json"), "w"), indent=1)
