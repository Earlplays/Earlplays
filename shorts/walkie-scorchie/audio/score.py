# Sound for "The Skyscraper That Melted a Car": an original light pizzicato / glockenspiel score and synthesized SFX,
# built from the cartoon-3d-short skill's own synthesis helpers (dsp.py, instruments.py, sfx_gen.py), ducked under
# the voice. Standard mix rule: music +3 dB, SFX -6 dB, voice unchanged. Output: mix.wav (48 kHz, exactly TOTAL
# frames long), stems/ and cues.md. Every event time is a frame number from the picture (story.ts / words.json).
import os, sys, json
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
TPL = os.path.join(HERE, "..", "..", "..", ".claude", "skills", "cartoon-3d-short", "templates", "audio")
sys.path.insert(0, os.path.abspath(TPL))
from dsp import SR, ns, rng, lp, hp, bp, colored, smooth_noise, place, integrated, momentary_max, true_peak, dbg, read_wav, write_wav, st, pan, norm_to  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

FPS, TOTAL = 30, 2160
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS
R = rng(2013)

# ---------------------------------------------------------------- voice
v, sr = read_wav(os.path.join(HERE, "..", "voice", "voice_arthur_tight.wav"))
assert sr == SR
v = st(v)[:, :N]
v = np.pad(v, ((0, 0), (0, N - v.shape[1])))
words = json.load(open(os.path.join(HERE, "..", "voice", "words.json")))

# ---------------------------------------------------------------- music
BPM = 112
Q = 60 / BPM
# chord per bar (F major, playful): I vi IV V ...
PROG = ["F", "Dm", "Bb", "C", "F", "Dm", "Gm", "C"]
CH = {"F": [53, 57, 60], "Dm": [50, 53, 57], "Bb": [46, 50, 53], "C": [48, 52, 55], "Gm": [43, 46, 50], "A7": [45, 49, 52], "Eb": [51, 55, 58]}
BASS = {"F": 41, "Dm": 38, "Bb": 34, "C": 36, "Gm": 43, "A7": 33, "Eb": 39}
MOTIF = [(0, 72), (1, 69), (1.5, 70), (2, 72), (3, 77)]     # beat offset, midi
MOTIF2 = [(0, 74), (1, 72), (1.5, 70), (2, 69), (3, 65)]

# sections: (start s, end s, density 0 silent .. 3 full, melody instrument)
SECTIONS = [
    (0.0, 6.9, 2, "glock"),       # hook
    (6.9, 14.8, 1, "glock"),      # the tower
    (14.8, 34.2, 3, "glock"),     # the melting, escalating
    (34.2, 38.0, 1, "vibes"),     # hotter than a sauna: thin
    (38.0, 43.1, 0, None),        # luckily / unluckily: deadpan, almost nothing
    (43.1, 58.5, 1, "musicbox"),  # explanation + magnifying glass
    (58.5, 64.2, 2, "glock"),     # sunshade
    (64.2, DUR, 2, "vibes"),      # Las Vegas twist
]


def section_at(t):
    for s in SECTIONS:
        if s[0] <= t < s[1]:
            return s
    return SECTIONS[-1]


def music():
    m = np.zeros((2, N))
    nbars = int(DUR / (4 * Q)) + 1
    for b in range(nbars):
        t0 = b * 4 * Q
        if t0 >= DUR:
            break
        ch = PROG[b % 8]
        for beat in range(4):
            t = t0 + beat * Q
            sec = section_at(t)
            dens = sec[2]
            if dens == 0:
                continue
            # pizzicato bass on 1 and 3, chord plucks on 2 and 4 (oom-pah, light)
            if beat in (0, 2):
                place(m, pan(I.pluck(I.m2f(BASS[ch] + (0 if beat == 0 else 7)), 0.75, R, 0.6, 0.35), -0.15), t)
            elif dens >= 2:
                for k, nt in enumerate(CH[ch]):
                    place(m, pan(I.pluck(I.m2f(nt + 12), 0.32, R, 0.35, 0.6), 0.25 - k * 0.1), t + k * 0.008)
            if dens >= 2:
                place(m, pan(I.brush(0.28 if beat % 2 else 0.18, R, 0.25), 0.3), t)
            if dens >= 3:
                place(m, pan(I.brush(0.14, R, 0.2), 0.3), t + Q / 2)
        sec = section_at(t0)
        if sec[3] and b % 2 == 0:
            mot = MOTIF if (b // 2) % 2 == 0 else MOTIF2
            fn = {"glock": I.glock, "vibes": I.vibes, "musicbox": I.musicbox}[sec[3]]
            for off, nt in mot:
                t = t0 + off * Q
                if section_at(t)[3]:
                    place(m, pan(fn(I.m2f(nt), 0.55 if sec[2] < 3 else 0.7, R), 0.1), t)
    # stings: "fried" (1006), "unluckily" (1216), "bolted" (1864), "pool" end (2102)
    for f, chord in [(1006, "F"), (1216, "Dm"), (1864, "C"), (2102, "F")]:
        for nt in CH[chord]:
            place(m, I.glock(I.m2f(nt + 24), 0.6, R), fr(f))
    place(m, I.triangle(0.5, R), fr(2102))
    place(m, I.timpani(I.m2f(41), 0.7, R), fr(2102))
    return m


# ---------------------------------------------------------------- sfx
def sizzle(dur, r, level=1.0):
    n = ns(dur)
    x = hp(colored(n, r, 0.0), 2500) * smooth_noise(n, r, 6.0) ** 2
    crack = np.zeros(n)
    for _ in range(int(dur * 18)):
        i = r.integers(0, n - 200)
        crack[i:i + 160] += r.uniform(0.2, 1.0) * np.exp(-np.arange(160) / 25.0) * r.choice([-1, 1])
    y = 0.6 * x + bp(crack, 1800, 7000)
    env = np.minimum(1, np.minimum(np.arange(n) / ns(0.15), (n - np.arange(n)) / ns(0.3)))
    return y * env * level


def drone_heat(dur, r):
    n = ns(dur)
    x = lp(colored(n, r, 1.0), 400) * 0.6 + bp(colored(n, r, 0.0), 3000, 6000) * 0.15 * smooth_noise(n, r, 1.5)
    env = np.minimum(1, np.minimum(np.arange(n) / ns(0.3), (n - np.arange(n)) / ns(0.3)))
    return x * env


def city_bed(dur, r):
    traffic = lp(colored(N if dur is None else ns(dur), r, 1.5), 300)
    return traffic


def plink(r, f0=900):
    return G.bubbles(0.25, r, 6, f_lo=f0, f_hi=f0 * 2.2)


CUES = []


def panx(x, p):
    return x if np.ndim(x) == 2 else pan(x, p)


def sfx():
    s = np.zeros((2, N))

    def ev(name, x, f, lu, p=0.0):
        """event x at frame f, max momentary level lu LU vs the voice, -6 dB (mix rule)"""
        x = norm_to(x, VREF + lu - 6.0)
        place(s, panx(x, p), fr(f))
        CUES.append((f, name, lu - 6.0))

    def bed(name, x, f, lu, p=0.0):
        x = norm_to(x, VREF + lu, mode="integrated")
        place(s, panx(x, p), fr(f))
        CUES.append((f, name + " (bed)", lu))

    # city ambience under all London shots (breeze + birds + far traffic)
    for a, b in [(0, 1497), (1645, 2000)]:
        d = fr(b - a)
        bed("city traffic", lp(colored(ns(d), R, 1.6), 280), a, -26)
        bed("breeze", G.breeze(d, R, 0.6), a, -30, 0.2)
        bed("sparrows", G.bird_chirps(d, R, 0.35), a, -30, -0.3)
    bed("park birds", G.bird_chirps(fr(1645 - 1497), R, 0.8), 1497, -24, 0.2)
    bed("park breeze", G.breeze(fr(1645 - 1497), R, 0.8), 1497, -28)
    bed("vegas pool water", G.water_bed(fr(TOTAL - 2000), R, 0.5), 2000, -26)
    # heat drone under every beam shot
    for a, b in [(0, 207), (572, 1142), (1214, 1296), (1645, 1755), (2000, TOTAL)]:
        bed("heat hum", drone_heat(fr(b - a), R), a, -24)
    # whooshes on the big glides / cuts
    for f in [110, 262, 320, 384, 1391, 1858, 2110]:
        ev("whoosh", G.whoosh(0.7, R, 0.45), f - 10, -12)
    ev("flash ping", I.glock(I.m2f(96), 0.6, R), FLASH, -10)
    # hook: mirror creak + drips
    ev("mirror creak (hook)", G.creak(1.4, R, 70, 40, G.SMALLMETAL, scale=0.6), 40, -10, -0.2)
    for f in [80, 96, 104]:
        ev("drip", plink(R, 700), f, -16)
    # the man: door slam + footsteps
    ev("car door", G.hammer_hit(R, 0.6), 512, -12, 0.2)
    for k in range(10):
        ev("step", G.stroll_step(R, 0.4), 525 + k * 11, -20, -0.2)
    # melting: mirror droop, badge warp, panel sag, drips
    ev("mirror droop creak", G.creak(0.8, R, 90, 30, G.SMALLMETAL, scale=0.7), 627, -8)
    ev("badge warp", G.creak(0.6, R, 160, 60, G.SMALLMETAL, scale=0.9), 662, -8)
    ev("panel sag groan", G.creak(1.2, R, 50, 25, G.TIMBER, scale=0.8), 699, -8)
    for f in [705, 714, 722, 728]:
        ev("drip", plink(R, 620), f, -14)
    # shop carpet singe + bikes blistering
    ev("carpet sizzle", sizzle(2.4, R), 776, -12)
    ev("gasp", G.whoa(R, 190, 0.4), 788, -10, 0.3)
    ev("seat bubbling", G.bubbles(1.6, R, 14, 180, 900), 830, -10)
    # reporters: pan clank, egg crack, frying sizzle
    ev("pan clank", G.clink(R, 420, 0.3, 0.6), 920, -10)
    ev("egg crack", G.wood_crack(R)[: ns(0.25)], 950, -10)
    ev("egg plop", plink(R, 300), 962, -12)
    ev("frying sizzle", sizzle(5.0, R, 1.0), 962, -10)
    ev("thermometer rise", I.whistle([(fr(1035), 1.4, 72, 0.6), (fr(1035) + 1.4, 0.2, 84, 0.6)], R)[1], 1035 - 4, -14)
    # luckily / unluckily: a single soft ping, then a sad trombone-ish brass fall
    ev("luckily ping", I.glock(I.m2f(84), 0.5, R), 1144, -14)
    ev("unluckily fall", I.brass(I.m2f(46), 0.9, 0.7, R, "tuba", fall=-5), 1216, -10)
    # explanation: rays zap
    for f in [1320, 1340, 1405, 1425, 1445]:
        ev("ray shimmer", I.glock(I.m2f(91 + (f % 5)), 0.35, R), f, -18)
    # kid: leaf smoke fizz + giggle
    ev("leaf fizz", sizzle(1.4, R, 0.8), 1596, -14)
    ev("kid giggle", G.hurrah(R, 330, 1.2, kid=True)[: ns(0.6)], 1606, -12, 0.2)
    # thirty-eight floors tall: low boom
    ev("tower boom", I.timpani(I.m2f(33), 0.9, R), 1706, -8)
    # money rustle, bolts
    ev("money rustle", G.flag_flutter(0.6, R), 1774, -14)
    for f in [1864, 1886]:
        ev("bolt clang", G.hammer_hit(R, 1.0), f, -6)
    # architect whistles innocently
    ev("innocent whistle", I.whistle([(0, 0.25, 79, 0.6), (0.3, 0.25, 76, 0.6), (0.6, 0.5, 72, 0.6)], R)[1], 1940, -10, 0.1)
    # Las Vegas: sizzle, yelps
    ev("hair sizzle", sizzle(3.0, R, 0.9), 2060, -10)
    for k, f in enumerate([2060, 2068, 2078]):
        ev("yelp", G.whoa(R, 150 + 40 * k, 0.35), f, -10, -0.3 + 0.3 * k)
    return s


VREF = None
FLASH = 207


def main():
    global VREF
    VREF = integrated(v)
    print("voice", round(VREF, 2), "LUFS")
    m = music()
    # music bed: -14 LU under the voice, +3 dB (mix rule); ducked 8 dB under speech
    m = norm_to(m, VREF - 14 + 3, mode="integrated")
    duck = np.ones(N)
    for w in words:
        a, b = ns(max(0, w["start"] - 0.08)), ns(w["end"] + 0.15)
        duck[a:b] = dbg(-8)
    k = ns(0.12)
    duck = np.convolve(duck, np.ones(k) / k, mode="same")
    m = m * duck
    s = sfx()
    mix = v + m + s
    G0 = -14.0 - integrated(mix)
    mix *= dbg(G0)
    pk = np.max(np.abs(mix))
    lim = dbg(-1.2)
    if pk > lim:
        mix = np.tanh(mix / lim) * lim if pk > 1.3 * lim else mix * (lim / pk)
    os.makedirs(os.path.join(HERE, "stems"), exist_ok=True)
    write_wav(os.path.join(HERE, "mix.wav"), mix)
    write_wav(os.path.join(HERE, "stems", "voice.wav"), v * dbg(G0))
    write_wav(os.path.join(HERE, "stems", "music.wav"), m * dbg(G0))
    write_wav(os.path.join(HERE, "stems", "sfx.wav"), s * dbg(G0))
    I_, TP = integrated(mix), true_peak(mix)
    with open(os.path.join(HERE, "cues.md"), "w") as fh:
        fh.write(f"# Walkie-Scorchie sound cues\n\nMaster: {I_:.1f} LUFS integrated, true peak {TP:.1f} dBTP, {DUR:.2f} s ({TOTAL} frames at {FPS} fps).\n")
        fh.write("Mix rule: music +3 dB, SFX -6 dB, voice unchanged; music ducked 8 dB under speech.\n\n| frame | time | cue | level (LU vs voice) |\n|---|---|---|---|\n")
        for f, name, lu in sorted(CUES):
            fh.write(f"| {f} | {fr(f):.2f} s | {name} | {lu:+.0f} |\n")
    print("mix", round(I_, 2), "LUFS, TP", round(TP, 2), "len", mix.shape[1] / SR)


if __name__ == "__main__":
    main()
