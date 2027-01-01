"""Makes the surface materials for js/pbr.js: ten seamless PBR sets, written from maths and a fixed seed.

    python tools/make_materials.py OUT [size] [name ...]

Each set is OUT/<name>.npy, size x size x 8, uint8:
  0-2 colour, divided by its own average so it can tint any paint: value = sqrt(colour / average / 4)
  3 height   4-5 slope of the surface   6 roughness   7 how open to the light (AO)
To use a photographed CC0 scan instead, write the same array from its maps with pack().
"""
import sys, os, numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

S = 4096
# name: (width of one tile in game units, depth of the relief in game units)
MATS = {"sand": (6, .13), "rock": (16, 1.1), "plaster": (10, .07), "stone": (10, .16), "asphalt": (6, .07),
        "steel": (8, .05), "wood": (8, .14), "reef": (7, .32), "basalt": (12, .5), "hide": (3, .03)}

def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def norm(x): lo, hi = np.percentile(x, [.2, 99.8]); return np.clip((x - lo) / (hi - lo), 0, 1)
def grid():
    v = (np.arange(S, dtype=np.float32) + .5) / S
    return np.meshgrid(v, v)

def spec(seed, lo, hi, beta=1.0, stretch=(1, 1)):
    """Seamless noise holding only waves that fit between lo and hi times across the tile, mean 0, deviation 1."""
    r = np.random.default_rng(seed); n = min(S, 2 ** int(np.ceil(np.log2(hi * 4 * max(1, *stretch)))))
    n = min(S, max(n, 64)); w = np.fft.rfft2(r.standard_normal((n, n)).astype(np.float32))
    fy = np.fft.fftfreq(n, 1 / n)[:, None] * stretch[1]; fx = np.fft.rfftfreq(n, 1 / n)[None] * stretch[0]; f = np.hypot(fx, fy); f[0, 0] = 1
    a = f ** -(beta + 1) * np.exp(-(lo / f) ** 4) * np.exp(-(f / hi) ** 4); a[0, 0] = 0
    return up(np.fft.irfft2(w * a, (n, n)).astype(np.float32))
def up(x):
    n = x.shape[0]
    if n < S:
        p = 4; x = nd.zoom(np.pad(x, p, mode="wrap"), S / n, order=3, mode="grid-wrap", grid_mode=True)[p * S // n:-p * S // n, p * S // n:-p * S // n]
    x = x - x.mean(); return (x / x.std()).astype(np.float32)

def cells(seed, n, warp=None, k=2, at=1, aniso=1.):
    """Distances to the k nearest of n scattered points (in tile widths times sqrt n), and which point is nearest."""
    r = np.random.default_rng(seed); p = r.random((n, 2)); m = S // at; v = (np.arange(m) + .5) / m; x, y = np.meshgrid(v, v)
    if warp is not None: x = x + warp[0][::at, ::at]; y = y + warp[1][::at, ::at]
    q = np.stack([x % 1, y % 1], -1).reshape(-1, 2); d, i = cKDTree(p, boxsize=1).query(q, k=k, workers=-1)
    d = (d * np.sqrt(n)).astype(np.float32).reshape(m, m, k); i = i.reshape(m, m, k)
    if at > 1: d = np.stack([nd.zoom(d[..., j], at, order=1, mode="grid-wrap", grid_mode=True) for j in range(k)], -1); i = i.repeat(at, 0).repeat(at, 1)
    return d, i, r.random((n, 4)).astype(np.float32)

def blur(x, px): return nd.gaussian_filter(x, px * S / 4096, mode="wrap")
def mix(a, b, t): t = t[..., None] if np.ndim(t) == 2 else t; return a * (1 - t) + np.asarray(b, np.float32) * t
def flat(c): return np.broadcast_to(np.asarray(c, np.float32), (S, S, 3)).copy()

def pack(colour, h, rough, tile, depth, ao=None):
    """colour linear, h and rough 0..1. Slopes and AO are worked out from the height."""
    h = blur(h, 1.1); g = S / tile * depth; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * g; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * g
    k = min(1, .62 / np.sqrt((dx * dx + dy * dy).mean())); dx *= k; dy *= k   # real ground rarely averages steeper than 30 degrees
    l = np.sqrt(dx * dx + dy * dy + 1)
    if ao is None:
        ao = np.ones_like(h)
        for r, k in ((6, .5), (24, .45), (90, .4)): ao *= 1 - np.clip((blur(h, r) - h) * depth * S / tile / (r * S / 4096 * 2.2) * k, 0, .6)
    m = colour.reshape(-1, 3).mean(0); c = np.sqrt(np.clip(colour / m / 4, 0, 1))
    return (np.dstack([c, h, -dx / l * .5 + .5, -dy / l * .5 + .5, np.clip(rough, .03, 1), ao]) * 255 + .5).clip(0, 255).astype(np.uint8)

# ------------------------------------------------------------------ the ten surfaces
def sand():
    big = spec(1, 2, 9); mid = spec(2, 8, 50, .6); d, i, r = cells(3, 60000, at=1); grain = np.clip(1 - d[..., 0] * 1.25, 0, 1); tone = r[i[..., 0], 0]
    w = (spec(4, 3, 14) * .006, spec(5, 3, 14) * .006); ds, js, rs = cells(6, 900, w); size = .1 + .34 * rs[js[..., 0], 0] ** 5; peb = np.sqrt(np.clip(1 - (ds[..., 0] / size) ** 2, 0, 1)) * (rs[js[..., 0], 1] > .35)
    h = .42 + .1 * big + .045 * mid + .05 * grain * (.4 + tone) + .32 * peb * size / .44
    c = mix(flat([.56, .44, .28]), [.38, .28, .17], norm(big - mid * .6)); c *= (.68 + .5 * tone + .22 * grain)[..., None]
    dark = (r[i[..., 0], 1] > .93); c = mix(c, [.12, .1, .085], dark * .8); c = mix(c, [.85, .8, .7], (r[i[..., 0], 1] < .05) * .7)
    pc = np.stack([.3 + .5 * rs[js[..., 0], 2], .28 + .43 * rs[js[..., 0], 2], .22 + .34 * rs[js[..., 0], 2]], -1); c = mix(c, pc, sm(.02, .2, peb))
    return c, h, .88 - .3 * sm(.05, .4, peb) - .2 * (tone > .96)

def rock():
    w = (spec(11, 2, 24) * .02, spec(12, 2, 24) * .02); d, i, r = cells(13, 46, w); d2, i2, r2 = cells(14, 520, w); x, y = grid()
    edge = d[..., 1] - d[..., 0]; e2 = d2[..., 1] - d2[..., 0]; tilt = (r[i[..., 0], 0] - .5) * (x - .5) + 0
    slab = r[i[..., 0], 1] * .55 + r2[i2[..., 0], 1] * .2 * sm(0, .06, e2); rough_ = spec(15, 20, 900, .35); ridg = 1 - np.abs(spec(16, 3, 220, .8)); strata = spec(17, 2, 60, .5, (1., .22))
    h = norm(slab + .26 * ridg + .06 * rough_ + .09 * strata - .5 * np.exp(-edge * 16) - .09 * np.exp(-e2 * 22))
    tone = r[i[..., 0], 2] * .5 + .5 * norm(strata)
    c = mix(flat([.2, .19, .175]), [.36, .32, .27], tone); c = mix(c, [.11, .115, .12], np.exp(-edge * 12)); c = mix(c, [.27, .19, .12], sm(.6, 2., spec(18, 3, 40)) * .5)
    lich = sm(.9, 1.3, spec(19, 8, 300, .5)) * sm(.45, .8, h); c = mix(c, [.5, .5, .42], lich * .6); c *= (1 + .16 * rough_)[..., None]
    return c, h, .84 - .12 * norm(strata) + .05 * rough_

def plaster():
    a = spec(21, 2, 12); b = spec(22, 30, 700, .2); d, i, r = cells(23, 2600); pit = np.clip(1 - d[..., 0] / (.05 + .28 * r[i[..., 0], 0] ** 4), 0, 1) ** .5
    w = (spec(24, 3, 60) * .02, spec(25, 3, 60) * .02); dc, _, _ = cells(26, 22, w); crack = np.exp(-(dc[..., 1] - dc[..., 0]) * 130) * sm(-.3, .5, spec(27, 2, 8)); x, y = grid()
    spall = sm(1.15, 1.3, spec(28, 3, 90, .8)); trowel = spec(29, 6, 120, .4, (1, .25)); agg, j, q = cells(20, 14000); stones = np.clip(1 - agg[..., 0], 0, 1)
    h = .66 + .045 * a + .03 * b + .035 * trowel - .35 * pit - .45 * crack - spall * (.33 - .2 * stones); run = spec(210, 3, 90, .6, (.08, 1))
    c = mix(flat([.5, .47, .42]), [.36, .34, .3], norm(a + trowel * .5)); c *= (1 - .32 * sm(.2, 1.8, run))[..., None]; c = mix(c, [.16, .145, .125], np.clip(crack + pit * .6, 0, 1) * .8)
    c = mix(c, np.stack([.24 + .3 * q[j[..., 0], k] for k in (0, 0, 0)], -1) * [1, .94, .84], spall * .85); c = mix(c, [.22, .27, .14], sm(.9, 2.2, spec(211, 4, 60)) * .5)
    return c, np.clip(h, 0, 1), .8 + .12 * spall - .1 * sm(.2, 1.8, run) + .04 * b

def stone():
    a = spec(31, 2, 10); layers = spec(32, 2, 50, .6, (1, .12)); w = (spec(33, 4, 80) * .006,) * 2; d, i, r = cells(34, 5200, w); keep = r[i[..., 0], 1] > .45
    hole = np.clip(1 - d[..., 0] / (.12 + .42 * r[i[..., 0], 0] ** 3), 0, 1) ** .45 * keep; fine = spec(35, 60, 1100, .1); d2, i2, r2 = cells(36, 1500, w); ring = d2[..., 0] / (.2 + .25 * r2[i2[..., 0], 0]); shell = (ring < 1) * (.5 + .5 * np.cos(ring * 24)) * (r2[i2[..., 0], 1] > .6)
    h = norm(.6 + .05 * a + .07 * layers + .045 * fine - .36 * hole + .1 * shell)
    c = mix(flat([.56, .49, .37]), [.4, .33, .24], norm(layers + .5 * a)); c = mix(c, [.2, .165, .12], hole * .8); c = mix(c, [.68, .62, .52], shell * .5); c = mix(c, [.2, .24, .13], sm(1., 2.2, spec(37, 4, 70)) * .5)
    return c * (1 + .09 * fine)[..., None], h, .86 - .14 * shell + .05 * fine

def asphalt():
    d, i, r = cells(41, 9000); d2, i2, r2 = cells(42, 50000); a = spec(43, 2, 12); q = r[i[..., 0]]; s1 = np.clip(1 - (d[..., 0] / (.35 + .3 * q[..., 0])) ** 2, 0, 1) ** .5; s2 = np.clip(1 - d2[..., 0] * 1.6, 0, 1)
    w = (spec(44, 3, 80) * .014, spec(45, 3, 80) * .014); dc, _, _ = cells(46, 14, w); crack = np.exp(-(dc[..., 1] - dc[..., 0]) * 90) * sm(0, .8, spec(47, 2, 7)); worn = sm(-.6, 1.2, a)
    h = .36 + .05 * a + .34 * s1 * (.5 + q[..., 1] * .5) + .12 * s2 - .4 * crack
    c = flat([.055, .056, .058]); g = (.12 + .34 * q[..., 2] ** 2)[..., None] * np.array([1, .96, .9]); c = mix(c, g, sm(.35, .8, s1) * (.25 + .75 * worn)); c *= (.75 + .5 * s2)[..., None]; c = mix(c, [.3, .25, .17], sm(.7, 2, spec(48, 3, 60)) * .45 * (1 - s1))
    return c, np.clip(h, 0, 1), .9 - .28 * s1 * worn

def steel():
    a = spec(51, 3, 40, .9); f = spec(52, 40, 900, .2); patch = sm(.35, .75, a + .22 * f); rim = np.clip(patch * (1 - patch) * 4, 0, 1); d, i, r = cells(53, 3200); q = r[i[..., 0]]
    blister = np.clip(1 - (d[..., 0] / (.1 + .5 * q[..., 0] ** 3)) ** 2, 0, 1) ** .7 * (1 - patch); flake = spec(54, 12, 260, .5); run = sm(.5, 2, spec(55, 5, 130, .5, (.06, 1))); scr = sm(2.1, 2.7, spec(56, 90, 1200, .0, (.05, 1))) * (1 - patch)
    h = .5 + .15 * blister - patch * .2 + patch * (.09 * flake + .05 * f) + .16 * rim + .012 * f - .08 * scr
    c = flat([.34, .34, .335]); c *= (1 + .07 * spec(57, 2, 30))[..., None]; rust = mix(mix(flat([.13, .06, .032]), [.23, .115, .055], norm(flake)), [.07, .035, .022], sm(.6, 1.6, spec(58, 6, 120)))
    c = mix(c, [.27, .14, .07], run * .55); c = mix(c, rust, patch); c = mix(c, [.55, .54, .52], scr * .8)
    return c, np.clip(h, 0, 1), np.where(patch > .5, .86 + .05 * flake, .42 + .12 * run + .1 * blister + .05 * f)

def wood():
    x, y = grid(); n = 8; k = np.floor(y * n).astype(int); fy = y * n - k; r = np.random.default_rng(61).random((n, 6)).astype(np.float32); R = r[k % n]
    warp = spec(62, 1, 8, 1., (1, 1)) * .05; along = spec(63, 2, 40, .7, (1., .1)); ring = (fy - .5 + warp + (R[..., 0] - .5)) * (9 + 7 * R[..., 1]) + along * .55
    knots = np.zeros((S, S), np.float32); rg = np.random.default_rng(64)
    for _ in range(9):
        cx, cy = rg.random(), (rg.integers(n) + rg.uniform(.3, .7)) / n; dx = (x - cx + .5) % 1 - .5; dy = y - cy; knots = np.maximum(knots, np.exp(-((dx / .022) ** 2 + (dy / .013) ** 2)))
    ring = ring + knots * 4; g = .5 + .5 * np.sin(ring * 6.283); g = g ** 2.2; fib = spec(65, 60, 1600, .1, (1., .025)); split = sm(1.9, 2.6, spec(66, 14, 420, .4, (1., .03)))
    gap = np.minimum(fy, 1 - fy); butt = np.abs((x - R[..., 2] + .5) % 1 - .5); seam = np.maximum(sm(.035, .012, gap), sm(.0022, .0008, butt)); rnd = sm(.0, .09, gap)
    h = .7 * (.72 + .12 * R[..., 3]) + .12 * rnd - .09 * g - .035 * fib * .7 - .3 * split - .8 * seam; c = mix(flat([.34, .235, .145]), [.145, .088, .05], g * .75); c *= (.72 + .56 * R[..., 4] + .07 * fib)[..., None]
    grey = sm(-.5, 1.4, spec(67, 2, 20)); c = mix(c, c.mean(-1, keepdims=True) * np.array([1.02, 1, .94]), grey * .65); c = mix(c, [.07, .045, .028], knots * .8); c = mix(c, [.025, .02, .016], np.clip(seam + split * .8, 0, 1)); c = mix(c, [.15, .19, .1], sm(1., 2.4, spec(68, 3, 60)) * .5)
    return c, np.clip(h, 0, 1), .76 + .1 * g - .12 * grey

def reef():
    w = (spec(71, 3, 50) * .008, spec(72, 3, 50) * .008); d, i, r = cells(73, 900, w); q = r[i[..., 0]]; rad = .28 + .36 * q[..., 0]; t = d[..., 0] / rad; cone = np.clip(1.15 - t, 0, 1) * (t > .36) + (t <= .36) * (.25 + .9 * t); ribs = .5 + .5 * np.cos((d[..., 1] - d[..., 0]) * 40); on = (q[..., 1] > .32) * (t < 1.15)
    p, j, s = cells(74, 15000, w); polyp = np.clip(1 - np.abs(p[..., 0] - .32) * 5, 0, 1); lump = spec(75, 3, 30, .8); f = spec(76, 50, 800, .2)
    h = norm(.25 + .09 * lump + .1 * polyp + on * (.1 + .42 * cone * (.6 + .4 * q[..., 2]) + .03 * ribs) + .02 * f)
    c = mix(flat([.36, .24, .2]), [.3, .33, .22], norm(lump + .8 * spec(77, 3, 20))); c = mix(c, [.62, .42, .36], polyp * .5); bc = (.45 + .35 * q[..., 3])[..., None] * np.array([1, .95, .86]) * (.7 + .3 * ribs)[..., None]; c = mix(c, bc, on * .9); c = mix(c, [.05, .04, .035], on * (t <= .3) * .9); c = mix(c, [.3, .12, .16], sm(.7, 1.5, spec(78, 4, 40)) * .6 * (1 - on))
    return c, h, .82 - .15 * on + .05 * f

def basalt():
    w = (spec(81, 2, 30) * .016, spec(82, 2, 30) * .016); d, i, r = cells(83, 3800, w); q = r[i[..., 0]]; v = np.clip(1 - d[..., 0] / (.08 + .5 * q[..., 0] ** 2.5), 0, 1) ** .5; ropes = np.sin((spec(84, 1, 5) * 1.1 + grid()[1] * 6) * 6.283) ; l = spec(85, 2, 20); f = spec(86, 40, 900, .3)
    dc, k, s = cells(87, 30, w); crack = np.exp(-(dc[..., 1] - dc[..., 0]) * 28); h = norm(.5 + .13 * l + .07 * ropes + .05 * f - .3 * v - .5 * crack)
    c = mix(flat([.052, .05, .052]), [.12, .105, .1], norm(l + f * .5)); c = mix(c, [.15, .095, .065], sm(.8, 2, spec(88, 3, 50)) * .45); c = mix(c, [.02, .02, .021], np.clip(v + crack, 0, 1) * .8)
    return c, h, .74 - .16 * norm(ropes + f) + .1 * v

def hide():
    w = (spec(91, 3, 40) * .008, spec(92, 3, 40) * .008); d, i, r = cells(93, 9000, w); q = r[i[..., 0]]; cell = sm(0, .3, d[..., 1] - d[..., 0]); f = spec(94, 60, 1000, .1); fold = 1 - np.abs(spec(95, 4, 60, .8, (.5, 1))); mott = spec(96, 2, 30); dp, ip, rp = cells(97, 700); pore = np.clip(1 - dp[..., 0] / .13, 0, 1) * (rp[ip[..., 0], 0] > .5)
    h = norm(.5 + .17 * cell * (.6 + .4 * q[..., 0]) + .07 * np.clip(fold, -1, 1) + .03 * f - .3 * pore + .04 * mott)
    c = flat([.4, .39, .375]) * (1 + .13 * mott + .1 * (q[..., 1] - .5) + .05 * f)[..., None]; c = mix(c, [.2, .19, .18], (1 - cell) * .5 + pore * .4); c = mix(c, [.55, .53, .5], sm(1.2, 1.9, spec(98, 8, 120)) * .5)
    return c, h, .42 + .16 * (1 - cell) + .05 * mott

if __name__ == "__main__":
    out = sys.argv[1]; S = int(sys.argv[2]) if len(sys.argv) > 2 else S; os.makedirs(out, exist_ok=True)
    for n in sys.argv[3:] or MATS:
        c, h, ro = globals()[n](); a = pack(np.clip(c, .004, 1).astype(np.float32), h.astype(np.float32), ro, *MATS[n]); np.save(f"{out}/{n}.npy", a); print(n, a.shape, a.reshape(-1, 8).mean(0).round(), flush=True)
