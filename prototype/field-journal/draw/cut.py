"""Cut an insect out of any museum photo, with nothing placed by hand: labels, rulers, colour charts and mounting blocks stay behind.
insect(im) -> dict(im, mask, whole: the crop's place in the photo, axis: (x, degrees), match: how well it mirrors, 0 to 1, spread: width / height)     Needs onnxruntime and isnet-general-use.onnx
(github.com/danielgatis/rembg/releases v0.0.0; Apache 2.0) in $EXO_MODELS. About 2 s a photo on a plain processor."""
import os, cv2, numpy as np
from scipy import ndimage as nd
_net = None
def matte(im):
    global _net
    if _net is None:
        import onnxruntime as ort; o = ort.SessionOptions(); o.intra_op_num_threads = 4; _net = ort.InferenceSession(os.path.join(os.environ.get('EXO_MODELS', '/tmp/auto/models'), 'isnet-general-use.onnx'), o, providers=['CPUExecutionProvider'])
    h, w = im.shape[:2]; x = cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype(np.float32); x = x / max(x.max(), 1) - .5
    y = _net.run(None, {_net.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y - y.min()) / (np.ptp(y) + 1e-6); return cv2.resize(y, (w, h), interpolation=cv2.INTER_LINEAR)
def mirror(m, most=25):      # the line that folds the outline best onto itself
    k = max(1, max(m.shape) // 260); c = cv2.resize(m.astype(np.float32), None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA); H, W = c.shape; p = int(.25 * max(H, W)); c = np.pad(c, p); H, W = c.shape; cy, cx = nd.center_of_mass(c); best = (-1, 0, 0)
    for step, angs, shs in ((1, np.arange(-most, most + 1, 2.5), np.arange(-W // 12, W // 12 + 1, 2)), (2, None, None)):
        if step == 2: angs, shs = best[1] + np.arange(-2.5, 2.6, .5), best[2] + np.arange(-2, 2.1, .5)
        for a in angs:
            R = cv2.warpAffine(c, cv2.getRotationMatrix2D((cx, cy), float(a), 1), (W, H)); fl = R[:, ::-1]
            for s in shs: r = np.roll(fl, int(round(2 * (cx + s) - (W - 1))), 1); q = np.minimum(R, r).sum() / np.maximum(R, r).sum(); best = max(best, (q, a, s))
    return best[0], best[1], ((cx + best[2] - p) * k, (cy - p) * k)      # match, degrees to turn, and the point to turn about (on the axis)
def insect(im):
    h, w = im.shape[:2]; a = matte(im) > .5; k = max(1, max(h, w) // 800); s = cv2.resize(a.astype(np.uint8), None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA) > 0; l, n = nd.label(nd.binary_closing(s, iterations=1)); best = None
    for i, o in enumerate(nd.find_objects(l), 1):
        m = l[o] == i
        if m.sum() < .004 * s.size: continue
        q = mirror(m)[0]; full = m.mean(); sc = m.sum() ** .5 * max(q - .35, 0) * (.35 if full > .88 else 1)      # a label is a full rectangle
        if best is None or sc > best[0]: best = (sc, o)
    if best is None: return None
    y0, y1, x0, x1 = [v * k for v in (best[1][0].start, best[1][0].stop, best[1][1].start, best[1][1].stop)]; p = int(.07 * max(y1 - y0, x1 - x0)); y0, x0, y1, x1 = max(0, y0 - p), max(0, x0 - p), min(h, y1 + p), min(w, x1 + p); c = im[y0:y1, x0:x1]
    a = matte(c); m = a > .5; l, n = nd.label(m)
    if not n: return None
    m = l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1))); r = max(1, int(.018 * max(m.shape))); core = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)) > 0; l, n = nd.label(core)
    if not n: return None
    core = l == 1 + np.argmax(nd.sum(core, l, range(1, n + 1))); q, ang, at = mirror(core); ys, xs = np.nonzero(core)
    return dict(im=c, mask=m, soft=a, core=core, box=(x0, y0, x1, y1), match=q, turn=ang, at=at, spread=np.ptp(xs) / max(np.ptp(ys), 1), full=core.sum() / (np.ptp(xs) * np.ptp(ys) + 1), px=int(np.ptp(xs)))
