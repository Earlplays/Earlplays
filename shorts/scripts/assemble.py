# Stream rendered parts, replace listed frames with re-rendered PNG stills, upscale to 1440x2560, mux the mix.
# usage: python scripts/assemble.py <patchDir> <mix.wav> <out.mp4> <part.mp4> [<part.mp4> ...]
import os, subprocess, sys
import numpy as np
from PIL import Image
pdir, mix, out, parts = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
W, H = 1080, 1920
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-i", mix, "-map", "0:v:0", "-map", "1:a:0", "-vf", "scale=1440:2560:flags=lanczos",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-profile:v", "high",
                        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
n = patched = 0
for p in parts:
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", p, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    while True:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        png = os.path.join(pdir, f"f{n:04d}.png")
        if os.path.exists(png):
            buf = np.asarray(Image.open(png).convert("RGB")).tobytes(); patched += 1
        enc.stdin.write(buf); n += 1
    dec.wait()
enc.stdin.close(); enc.wait()
print("frames", n, "patched", patched, "->", out)
