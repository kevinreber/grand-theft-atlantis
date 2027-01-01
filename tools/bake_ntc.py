"""Neural texture compression for the surfaces in js/pbr.js.

    python tools/bake_ntc.py SETS OUT [name ...]      (SETS comes from make_materials.py)

Eight channels of each mip level become two small grids of 4-bit numbers, one cell per 4 x 4
and per 8 x 8 texels, plus one tiny network per material that turns them back into texels.
Any texel can be worked out on its own, so the game decodes only the 128 x 128 pages it sees.
Based on Vaidyanathan et al., "Random-Access Neural Compression of Material Textures" (2023).

Files: <name>.bin = 'NTC1', network, levels 2 and 3 (1024 and 512 texels). <name>_0_x_y.bin and
<name>_1_x_y.bin = 1024-texel blocks of levels 0 (4096) and 1 (2048). Every block carries a
two-cell apron so that pages at its edge need no other file.
"""
import sys, os, json, time, numpy as np, jax, jax.numpy as jnp
HID, IN, CH = 32, 24, 8
CROP = 64                          # cells of the fine grid per training crop (256 texels)
W = np.array([1, 1, 1, .8, 1.5, 1.5, .7, .6], np.float32)

def features(hi, lo):
    """hi (n+2, n+2, 4) and lo (n/2+2, n/2+2, 4), each with a one-cell apron -> (4n, 4n, 24)"""
    n = hi.shape[0] - 2; t = jnp.arange(4 * n) + .5
    u = t / 4 + .5; i = jnp.floor(u).astype(int); f = (u - i)                                  # fine grid: four corners, left for the network to blend
    v = t / 8 + .5; j = jnp.floor(v).astype(int); g = (v - j)
    a = [hi[i + dy][:, i + dx] for dy in (0, 1) for dx in (0, 1)]
    gy, gx = g[:, None, None], g[None, :, None]
    b = lo[j][:, j] * (1 - gy) * (1 - gx) + lo[j][:, j + 1] * (1 - gy) * gx + lo[j + 1][:, j] * gy * (1 - gx) + lo[j + 1][:, j + 1] * gy * gx
    fy, fx = jnp.broadcast_to(f[:, None], (4 * n, 4 * n)), jnp.broadcast_to(f[None], (4 * n, 4 * n))
    return jnp.concatenate([*a, b, jnp.stack([fx, fy, fx * fy, (1 - fx) * (1 - fy)], -1)], -1)
def act(x): return jnp.maximum(x, .1 * x)
def net(p, x): return act(act(x @ p[0] + p[1]) @ p[2] + p[3]) @ p[4] + p[5]
def quant(x): x = jnp.clip(x, 0, 1); return x + jax.lax.stop_gradient(jnp.round(x * 15) / 15 - x)
def loss(p, hi, lo, y): return jnp.mean(((net(p, features(quant(hi), quant(lo))) - y) * W) ** 2)
grad = jax.value_and_grad(loss, (0, 1, 2))
def adam(x, g, m, v, lr, t): m = .9 * m + .1 * g; v = .99 * v + .01 * g * g; return x - lr * (m / (1 - .9 ** t)) / (jnp.sqrt(v / (1 - .99 ** t)) + 1e-8), m, v
@jax.jit
def step(p, pm, pv, hi, hm, hv, lo, lm, lv, y, lrp, lrl, t):
    l, (gp, gh, gl) = grad(p, hi, lo, y); q = [adam(a, b, c, d, lrp, t) for a, b, c, d in zip(p, gp, pm, pv)]
    return l, [a[0] for a in q], [a[1] for a in q], [a[2] for a in q], adam(hi, gh, hm, hv, lrl, jnp.minimum(t, 30.)), adam(lo, gl, lm, lv, lrl, jnp.minimum(t, 30.))
dec = jax.jit(lambda p, hi, lo: net(p, features(hi, lo)))

def pool(x, k): n = x.shape[0] // k; return x.reshape(n, k, n, k, -1).mean((1, 3))
def halve(x):
    """Next mip. Slopes are averaged, and the slope that gets lost becomes roughness (Toksvig), so distant surfaces don't sparkle."""
    y = pool(x, 2); n = x[..., 4:6] * 2 - 1; m = y[..., 4:6] * 2 - 1; lost = np.maximum((pool(n * n, 2) - m * m).sum(-1), 0); y[..., 6] = np.sqrt(np.sqrt(np.clip(y[..., 6] ** 4 + np.minimum(lost * .5, .12), 0, 1))); return y

def bake(src, out, name, visits=7):
    t0 = time.time(); base = np.load(f"{src}/{name}.npy").astype(np.float32) / 255; lv = [base]
    while lv[-1].shape[0] > 128: lv.append(halve(lv[-1]))
    # start from the principal components of 4x4 blocks, then of what they miss
    b = pool(lv[1], 2).reshape(-1, CH); d4 = pool(lv[0], 4)
    def pc(x, k): m = x.mean(0); u, s, vt = np.linalg.svd(np.cov((x - m).T * W[:, None])); return m, u[:, :k]
    m, B = pc(d4.reshape(-1, CH), 4); G = []
    sc = None
    for x in lv:
        a = (pool(x, 4) - m) * W @ B; c = np.stack([pool(x, 8)[..., q] for q in (4, 5, 6, 3)], -1)
        if sc is None: sc = np.percentile(a.reshape(-1, 4), [1, 99], 0), np.percentile(c.reshape(-1, 4), [1, 99], 0)
        G.append([np.clip((a - sc[0][0]) / (sc[0][1] - sc[0][0]), 0, 1).astype(np.float32), np.clip((c - sc[1][0]) / (sc[1][1] - sc[1][0]), 0, 1).astype(np.float32)])
    G = [[h, l, *(np.zeros_like(q) for q in (h, h, l, l))] for h, l in G]; r = np.random.default_rng(5)
    def init(a, b): return jnp.asarray(r.standard_normal((a, b)).astype(np.float32) * np.sqrt(2 / a))
    p = [init(IN, HID), jnp.zeros(HID), init(HID, HID), jnp.zeros(HID), init(HID, CH) * .3, jnp.full(CH, .5)]; pm = [q * 0 for q in p]; pv = [q * 0 for q in p]
    jobs = []
    for L, x in enumerate(lv): n = (x.shape[0] // 256) ** 2 or 1; jobs += [L] * int(max(n * (visits if L == 0 else visits * 2), 60))
    r.shuffle(jobs); T = len(jobs); n0 = 250; jobs = list(r.choice(3, n0)) + jobs
    for t, L in enumerate(jobs, 1):
        x = lv[L]; N = x.shape[0]; c = min(CROP, N // 4); a, e = (r.integers(0, N // 8, 2) * 2)                       # whole coarse cells
        ih, jh = np.arange(a - 1, a + c + 1) % (N // 4), np.arange(e - 1, e + c + 1) % (N // 4); il, jl = np.arange(a // 2 - 1, a // 2 + c // 2 + 1) % (N // 8), np.arange(e // 2 - 1, e // 2 + c // 2 + 1) % (N // 8)
        y = x[np.ix_(np.arange(a * 4, (a + c) * 4) % N, np.arange(e * 4, (e + c) * 4) % N)]; H, Lo, hm, hv, lm, lvv = G[L]; ah, al = np.ix_(ih, jh), np.ix_(il, jl); k = t / len(jobs); lr = .5 * (1 + np.cos(np.pi * k)) + .02
        l, p, pm, pv, h2, l2 = step(p, pm, pv, H[ah], hm[ah], hv[ah], Lo[al], lm[al], lvv[al], y, .006 * lr, (0 if t < n0 else .03) * lr, float(t))
        H[ah], hm[ah], hv[ah] = h2; Lo[al], lm[al], lvv[al] = l2
    Q = [[np.clip(np.round(np.clip(g, 0, 1) * 15), 0, 15).astype(np.uint16) for g in g_[:2]] for g_ in G]; Pn = [np.asarray(q, np.float16) for q in p]; P32 = [jnp.asarray(q, jnp.float32) for q in Pn]
    def psnr(L):
        x = lv[L]; h, q = (np.pad(g, ((1, 1), (1, 1), (0, 0)), mode="wrap") / np.float32(15) for g in Q[L]); err = np.zeros(CH); n = x.shape[0] // 8; s = min(64, n)
        for a in range(0, n, s):
            for e in range(0, n, s): err += ((np.clip(np.asarray(dec(P32, h[a * 2:a * 2 + 2 * s + 2, e * 2:e * 2 + 2 * s + 2], q[a:a + s + 2, e:e + s + 2])), 0, 1) - x[a * 8:(a + s) * 8, e * 8:(e + s) * 8]) ** 2).sum((0, 1))
        return -10 * np.log10(err / x.shape[0] ** 2)
    os.makedirs(out, exist_ok=True); size = 0
    def block(L, x0, y0, n):      # n = fine cells along a side
        o = b""
        for g, k, s in ((Q[L][0], 1, n), (Q[L][1], 2, n // 2)):
            i, j = np.arange(y0 // k - 2, y0 // k + s + 2) % g.shape[0], np.arange(x0 // k - 2, x0 // k + s + 2) % g.shape[0]; t = g[np.ix_(i, j)]; o += (t[..., 0] << 12 | t[..., 1] << 8 | t[..., 2] << 4 | t[..., 3]).astype("<u2").tobytes()
        return o
    def save(f, d): nonlocal size; size += len(d); open(f"{out}/{f}.bin", "wb").write(d)
    save(name, b"NTC1" + b"".join(q.tobytes() for q in Pn) + b"".join(block(L, 0, 0, lv[L].shape[0] // 4) for L in (2, 3)))
    for L in (0, 1):
        for y in range(lv[L].shape[0] // 1024):
            for x in range(lv[L].shape[0] // 1024): save(f"{name}_{L}_{x}_{y}", block(L, x * 256, y * 256, 256))
    raw = sum(x.shape[0] ** 2 * 8 for x in lv); q0, q2 = psnr(0), psnr(2)
    res = dict(psnr4096=[round(float(a), 1) for a in q0], psnr1024=[round(float(a), 1) for a in q2], mse_db=round(float(-10 * np.log10(np.mean(10 ** (-q0 / 10)))), 1), bytes=size, raw=raw, ratio=round(raw / size, 1)); print(name, res, round(time.time() - t0), "s", flush=True); return res

if __name__ == "__main__":
    for n in sys.argv[3:]:
        r = bake(sys.argv[1], sys.argv[2], n); f = f"{sys.argv[2]}/report.json"; a = json.load(open(f)) if os.path.exists(f) else {}; a[n] = r; json.dump(a, open(f, "w"), indent=1, sort_keys=True)
