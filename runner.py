# Runs an ORIGINAL session file unchanged and records what it prints / plots, with the source line of each.
# It also shows the images the code created (gray, binary, resized ...) next to the section that created them.
import ast, base64, builtins, io, json, os, sys, tempfile, traceback
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

def _png(a, rgb=False):
    import cv2
    return base64.b64encode(cv2.imencode(".png", cv2.cvtColor(a, cv2.COLOR_RGB2BGR) if rgb and a.ndim == 3 else a)[1].tobytes()).decode()

def _fig64(fig):
    b = io.BytesIO(); fig.savefig(b, format="png", dpi=80, bbox_inches="tight"); plt.close(fig)
    return base64.b64encode(b.getvalue()).decode()

def _var_events(code, g, fig_lines):
    import cv2
    last, out = {}, []
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, ast.Assign):
            for t in node.targets:
                for n in ast.walk(t):
                    if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
                        last[n.id] = max(last.get(n.id, 0), node.lineno)
    add = lambda ln, cap, img, shape="": out.append({"type": "var", "line": ln, "name": cap, "shape": shape, "img": img})
    gray = g.get("gray")
    for name, ln in sorted(last.items(), key=lambda x: x[1]):
        a = g.get(name)
        if not isinstance(a, np.ndarray) or a.dtype.kind not in "uibf":
            continue
        try:
            if "mask" in name and a.ndim == 2 and a.dtype == np.uint8 and isinstance(gray, np.ndarray) and gray.shape == a.shape:
                add(ln, f"your gray image seen through {name}", _png(cv2.bitwise_and(gray, gray, mask=a)), str(a.shape))
            elif "hist" in name and a.size in range(8, 513) and (a.ndim == 1 or (a.ndim == 2 and a.shape[1] == 1)):
                if any(0 <= f - ln <= 12 for f in fig_lines):      # the original code already plots it
                    continue
                v = a.ravel(); fig = plt.figure(figsize=(5, 2.6))
                plt.bar(range(len(v)), v) if len(v) <= 32 else plt.plot(v)
                plt.title(name); plt.xlabel("bin" if len(v) <= 32 else "Pixel intensity"); plt.ylabel("Number of pixels")
                add(ln, name, _fig64(fig), str(a.shape))
            elif a.dtype.kind in "uib" and a.ndim in (2, 3) and min(a.shape[:2]) >= 8 and (a.ndim == 2 and a.dtype == np.uint8 or a.ndim == 3 and a.shape[2] == 3):
                rgb = "rgb" in name or "cmy" in name or "digitization" in name or name == "image"
                add(ln, name, _png(np.clip(a, 0, 255).astype(np.uint8), rgb), str(a.shape))
        except Exception:
            pass
    try:                                                              # Session 06: single-pixel converter
        tc, f = g.get("test_colors"), g.get("rgb_to_cmyk")
        if tc and callable(f) and isinstance(g.get("bgr_image"), np.ndarray):
            rows = list(tc) + [("Your image (mean color)", tuple(int(round(x)) for x in g["bgr_image"].reshape(-1, 3).mean(0)[::-1]))]
            fig, (a0, a1) = plt.subplots(1, 2, figsize=(9.5, 3.6), gridspec_kw={"width_ratios": [1, 2.4]})
            a0.imshow(cv2.cvtColor(g["bgr_image"], cv2.COLOR_BGR2RGB)); a0.set_title("Your image"); a0.axis("off")
            for i, (nm, (r, gr, b)) in enumerate(rows):
                a1.add_patch(plt.Rectangle((0, i), .9, .85, color=(r / 255, gr / 255, b / 255), ec="#888"))
                a1.text(1.1, i + .42, f"{nm}: RGB({r},{gr},{b}) -> CMYK({', '.join(f'{v:.2f}' for v in f(r, gr, b))})", va="center", fontsize=8)
            a1.set_xlim(0, 11); a1.set_ylim(len(rows), -.2); a1.axis("off")
            add(last["test_colors"], "rgb_to_cmyk() on the test colors and on your image's mean color", _fig64(fig))
    except Exception:
        pass
    try:                                                              # Session 07: student quantization task
        if all(k in g for k in ("test_image", "task_2bit", "task_1bit")):
            fig, ax = plt.subplots(figsize=(6, 2.2))
            for i, (nm, arr) in enumerate([("Input", g["test_image"]), ("2-bit", g["task_2bit"]), ("1-bit", g["task_1bit"])]):
                ax.text(.9, i + .45, nm, ha="right", va="center", fontsize=10)
                for j, v in enumerate(np.ravel(arr)):
                    ax.add_patch(plt.Rectangle((j + 1, i), .95, .9, color=(v / 255,) * 3, ec="#888"))
                    ax.text(j + 1.47, i + .45, str(int(v)), ha="center", va="center", color="#000" if v > 128 else "#fff", fontsize=10)
            ax.set_xlim(-.6, 7.2); ax.set_ylim(3, -.1); ax.axis("off")
            add(last["task_1bit"], "Student task: input array vs 2-bit vs 1-bit", _fig64(fig))
            im = g.get("image")
            if isinstance(im, np.ndarray):
                q = lambda a, n: np.linspace(0, a.max(), 2 ** n)[np.digitize(a, np.linspace(0, a.max(), 2 ** n)) - 1]
                fig, axs = plt.subplots(1, 3, figsize=(10, 3.4))
                for ax, (t, x) in zip(axs, [("Original", im), ("2-bit (4 levels)", q(im, 2)), ("1-bit (2 levels)", q(im, 1))]):
                    ax.imshow(np.clip(x, 0, 255).astype(np.uint8)); ax.set_title(t); ax.axis("off")
                add(last["task_1bit"], "Your image with the same 2-bit / 1-bit quantization", _fig64(fig))
    except Exception:
        pass
    return out

def run_original(code, img_bytes):
    events, work = [], tempfile.mkdtemp()
    for name in ("image_name.jpg", "flowers.jpg"):          # the file names the sessions look for
        with open(os.path.join(work, name), "wb") as f:
            f.write(img_bytes)
    old_cwd, old_print, old_show, old_imshow = os.getcwd(), builtins.print, plt.show, plt.imshow

    def my_print(*a, **k):
        if "file" in k:
            return old_print(*a, **k)
        f, s = sys._getframe(1), io.StringIO()
        old_print(*a, file=s, **k)
        events.append({"type": "print", "line": f.f_lineno if f.f_code.co_filename == "session.py" else 0, "text": s.getvalue()})

    def my_show(*a, **k):
        ln = sys._getframe(1).f_lineno
        for n in plt.get_fignums():
            events.append({"type": "fig", "line": ln, "img": _fig64_keep(plt.figure(n))})
        plt.close("all")

    def my_imshow(X, *a, **k):   # older Matplotlib (browser Python) rejects int64 RGB arrays; newer ones accept them
        X = np.asarray(X)
        if X.ndim == 3 and X.dtype.kind in "iu" and X.dtype != np.uint8:
            X = np.clip(X, 0, 255).astype(np.uint8)
        return old_imshow(X, *a, **k)

    def _fig64_keep(fig):
        b = io.BytesIO(); fig.savefig(b, format="png", dpi=80, bbox_inches="tight")
        return base64.b64encode(b.getvalue()).decode()

    os.chdir(work); builtins.print = my_print; plt.show = my_show; plt.imshow = my_imshow
    g = {"__name__": "__main__"}
    try:
        exec(compile(code, "session.py", "exec"), g)
    except Exception:
        events.append({"type": "error", "line": 0, "text": traceback.format_exc()})
    try:
        events.extend(_var_events(code, g, [e["line"] for e in events if e["type"] == "fig"]))
    except Exception:
        pass
    finally:
        os.chdir(old_cwd); builtins.print = old_print; plt.show = old_show; plt.imshow = old_imshow
    return events

def run_b64(code, b64):
    return json.dumps(run_original(code, base64.b64decode(b64)))
