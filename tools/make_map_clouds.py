"""Clouds over the corner of the world map that has no land yet (patchwork of raw tiles), like the game does.
    python3 tools/make_map_clouds.py      -> public/map/clouds.webp, placed by CLOUD in src/js/17-map.js"""
import os, numpy as np, cv2
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/map/clouds.webp")
# in pixels of zoom level 3 (1600 game units each, x from -1638400, z from 1638400 down)
X0, Y0, X1, Y1, Q = 930, 1120, 1730, 1620, 2
POLY = [(1012, 1412), (1090, 1392), (1160, 1362), (1200, 1332), (1300, 1330), (1348, 1290), (1378, 1236), (1390, 1192), (1440, 1184), (1560, 1190), (1622, 1200), (1656, 1236), (1660, 1340), (1600, 1390), (1590, 1700), (980, 1700), (990, 1500)]
W, H = (X1 - X0) * Q, (Y1 - Y0) * Q
rng = np.random.default_rng(7)
def noise(cell, octaves=5):
    a, amp, out = cell, 1.0, np.zeros((H, W), np.float32)
    for _ in range(octaves):
        g = rng.random((int(H / a) + 4, int(W / a) + 4), dtype=np.float32)
        out += amp * cv2.resize(g, None, fx=a, fy=a, interpolation=cv2.INTER_CUBIC)[:H, :W]; a = max(2, a / 2); amp *= .52
    return (out - out.min()) / (out.max() - out.min())
m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array([((x - X0) * Q, (y - Y0) * Q) for x, y in POLY], np.int32)], 1)
d = cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)      # + inside, - outside
n, big, fine = noise(90), noise(200), noise(26, 4)
a = np.clip((d + 26 * Q + (n - .5) * 60 * Q + (fine - .5) * 16 * Q) / (24 * Q), 0, 1); a = a * a * (3 - 2 * a)
# puffs: rounded billows (folded noise) lit softly from the top
def puff(cell): return 1 - np.abs(noise(cell, 4) * 2 - 1)
h = cv2.GaussianBlur(big * .9 + puff(170) * .55 + puff(80) * .28 + fine * .06, (0, 0), 3)
l = cv2.GaussianBlur(h, (0, 0), 7) - cv2.warpAffine(cv2.GaussianBlur(h, (0, 0), 7), np.float32([[1, 0, 9], [0, 1, 14]]), (W, H), borderMode=cv2.BORDER_REPLICATE)
l = np.clip(l / (np.percentile(np.abs(l), 96) + 1e-6), -1, 1); t = np.clip((h - h.mean()) / h.std() / 2, -1, 1)
v = np.clip(.52 + .15 * l + .22 * t, 0, 1)[..., None]
lo, hi = np.array([88, 78, 68], np.float32), np.array([222, 214, 205], np.float32)      # BGR, cool slate to soft white
rgb = lo + (hi - lo) * v
cv2.imwrite(OUT, np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 70]); print("clouds", W, H, os.path.getsize(OUT) // 1024, "KB")
