"""Bildirim seslerini üretir: assets/sesler/*.wav (web + iPhone paketi aynı dosyaları kullanır)."""
import math, random, struct, wave, os
R = 32000
def tone(buf, at, f, dur, amp, partials=((1, 1),), decay=5.0, attack=.004, glide=0.0):
    ph = [0.0] * len(partials)
    for i in range(int(dur * R)):
        t, k = i / R, int(at * R) + i
        if k >= len(buf): break
        env = min(1, t / attack) * math.exp(-decay * t) * min(1, (dur - t) / .02)
        fr, v = f * (1 + glide * t), 0
        for j, (m, a) in enumerate(partials):
            ph[j] += 2 * math.pi * fr * m / R
            v += a * math.sin(ph[j])
        buf[k] += amp * env * v
def save(name, dur, build):
    b = [0.0] * int(dur * R); build(b)
    top = max(abs(x) for x in b)
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes(b''.join(struct.pack('<h', int(x / top * 29000)) for x in b))
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sesler'); os.makedirs(OUT, exist_ok=True)
GLASS, BRASS = ((1, 1), (2.76, .4), (5.4, .15)), tuple((n, 1 / n) for n in range(1, 8))
def kristal(b):
    for i, f in enumerate((1568, 2093, 2637, 3136)): tone(b, i * .09, f, 1.1, .5, GLASS, 5)
def zafer(b):
    for at, f, d in ((0, 392, .16), (.15, 523, .16), (.30, 659, .16), (.45, 784, .9)):
        for m in ((1, 1.004) if d < .5 else (1, 1.004, .75, .5)): tone(b, at, f * m, d, .4, BRASS, 1.4, .02)
def nabiz(b):
    for at in (0, .19, .8, .99): tone(b, at, 150, .3, 1, ((1, 1), (2, .5), (3, .28), (5, .12)), 13, .003, -1.2)
def gong(b): tone(b, 0, 196, 2.4, 1, ((1, 1), (1.48, .6), (2.03, .55), (2.74, .35), (3.76, .22), (5.1, .12)), 1.7, .008)
def duduk(b):
    random.seed(4)
    for at, d in ((0, .16), (.24, .55)):
        n = int(d * R); ph = 0
        for i in range(n):
            t = i / R; ph += 2 * math.pi * (2850 + 130 * math.sin(2 * math.pi * 38 * t)) / R
            env = min(1, t / .01) * min(1, (d - t) / .03)
            b[int(at * R) + i] += env * (math.sin(ph) * (.72 + .28 * math.sin(2 * math.pi * 38 * t)) + .12 * random.uniform(-1, 1))
save('kristal', 1.5, kristal); save('zafer', 1.45, zafer); save('nabiz', 1.4, nabiz); save('gong', 2.4, gong); save('duduk', .85, duduk)
