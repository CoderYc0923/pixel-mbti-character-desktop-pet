#!/usr/bin/env python3
"""Measure logical-px body metrics from public/characters/Image.png.

The art is upscaled/smoothed 8-bit. Detects approximate block scale (4–8),
crops Genkai (leftmost female) and Yusuke (green hair / yellow torso),
and prints suggested head/body/arm/leg/eye/hand/foot metrics.

Because smoothing breaks clean cell boundaries, the script:
1) scores integer scales 4–8 by color uniformity,
2) measures source-px part boxes for Genkai / Yusuke,
3) converts with a confirmed scale that lands in the ~18–26 logical height band,
4) locks style constraints (arm.w=1, leg.w=2) for engineer copy into yyhMetrics.ts.
"""

from __future__ import annotations

from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
IMG_PATH = ROOT / "public" / "characters" / "Image.png"
BG_THRESH = 245


def is_bg(rgb: tuple[int, int, int]) -> bool:
    return rgb[0] >= BG_THRESH and rgb[1] >= BG_THRESH and rgb[2] >= BG_THRESH


def load_rgb(path: Path) -> Image.Image:
    return Image.open(path).convert("RGB")


def score_scale(im: Image.Image, scale: int) -> float:
    """Lower is better: color variance within each scale×scale non-bg cell."""
    w, h = im.size
    px = im.load()
    scores: list[float] = []
    for cy in range(0, h - scale + 1, scale):
        for cx in range(0, w - scale + 1, scale):
            colors: list[tuple[int, int, int]] = []
            bg_count = 0
            for dy in range(scale):
                for dx in range(scale):
                    c = px[cx + dx, cy + dy]
                    if is_bg(c):
                        bg_count += 1
                    else:
                        colors.append(c)
            if not colors or bg_count > scale * scale // 2:
                continue
            n = len(colors)
            mr = sum(c[0] for c in colors) / n
            mg = sum(c[1] for c in colors) / n
            mb = sum(c[2] for c in colors) / n
            var = (
                sum(
                    (c[0] - mr) ** 2 + (c[1] - mg) ** 2 + (c[2] - mb) ** 2
                    for c in colors
                )
                / n
            )
            scores.append(var)
    if not scores:
        return float("inf")
    return sum(scores) / len(scores)


def detect_scale(im: Image.Image) -> int:
    best_s, best_score = 4, float("inf")
    print("Scale uniformity scores (lower = better):")
    for s in range(4, 9):
        sc = score_scale(im, s)
        print(f"  scale={s}: {sc:.2f}")
        if sc < best_score:
            best_s, best_score = s, sc
    print(f"Uniformity-best scale={best_s}")
    return best_s


def is_yellow_torso(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return r > 190 and g > 160 and b < 100 and r >= g


def is_green_hair(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return g > r + 20 and g > b + 5 and 70 < g < 160 and r < 110


def is_pink_hair(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return r > 200 and 130 < g < 200 and b > 150 and r >= g


def is_skin(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return r > 200 and 150 < g < 210 and 120 < b < 190 and r > g


def is_dark_eye(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return r < 60 and g < 60 and b < 60


def is_red_eye(c: tuple[int, int, int]) -> bool:
    r, g, b = c
    return r > 140 and g < 90 and b < 90


def find_body_spans(im: Image.Image) -> list[tuple[int, int]]:
    """Six lineup slots from lower-body column occupancy (avoids merged hair)."""
    w, h = im.size
    px = im.load()
    y0 = int(h * 0.45)
    cols = [sum(1 for y in range(y0, h) if not is_bg(px[x, y])) for x in range(w)]
    spans: list[tuple[int, int]] = []
    i = 0
    while i < w:
        if cols[i] == 0:
            i += 1
            continue
        j = i
        while j + 1 < w and cols[j + 1] > 0:
            j += 1
        if j - i + 1 >= 20:
            spans.append((i, j))
        i = j + 1
    return spans


def classify_spans(
    im: Image.Image, spans: list[tuple[int, int]]
) -> dict[str, tuple[int, int]]:
    """Genkai = leftmost; Yusuke = green hair AND yellow torso (not Kurama)."""
    px = im.load()
    h = im.size[1]
    print("Span color scores:")
    best = None
    best_score = -1.0
    for x0, x1 in spans:
        green = yellow = pink = 0
        for y in range(h):
            for x in range(x0, x1 + 1):
                c = px[x, y]
                if is_bg(c):
                    continue
                if is_green_hair(c):
                    green += 1
                if is_yellow_torso(c):
                    yellow += 1
                if is_pink_hair(c):
                    pink += 1
        # Require both green hair and yellow tank for Yusuke; Kurama is yellow-only.
        sc = (green * yellow) / 100.0 + green + yellow * 0.25
        print(
            f"  {x0}-{x1}: green={green} yellow={yellow} pink={pink} "
            f"yusuke_score={sc:.1f}"
        )
        if sc > best_score:
            best_score = sc
            best = (x0, x1)
    assert best is not None
    return {"genkai": spans[0], "yusuke": best}


def pred_bbox(
    im: Image.Image,
    x0: int,
    x1: int,
    pred,
    min_row: int = 1,
    merge_gap: int = 2,
) -> tuple[int, int, int, int] | None:
    """BBox of pixels matching pred; ignore sparse rows (smoothing noise)."""
    px = im.load()
    h = im.size[1]
    row_xs: dict[int, list[int]] = {}
    for y in range(h):
        xs = [x for x in range(x0, x1 + 1) if pred(px[x, y])]
        if len(xs) >= min_row:
            row_xs[y] = xs
    if not row_xs:
        return None
    # Merge near-contiguous dense rows (allow small AA gaps), keep longest band
    rows = sorted(row_xs)
    bands: list[tuple[int, int]] = []
    a = rows[0]
    prev = rows[0]
    for y in rows[1:]:
        if y - prev <= merge_gap + 1:
            prev = y
            continue
        bands.append((a, prev))
        a = prev = y
    bands.append((a, prev))
    ys0, ys1 = max(bands, key=lambda b: b[1] - b[0])
    xs_all = [x for y in range(ys0, ys1 + 1) for x in row_xs.get(y, [])]
    if not xs_all:
        # fill from endpoints only
        xs_all = row_xs[ys0] + row_xs[ys1]
    return min(xs_all), ys0, max(xs_all), ys1


def pred_max_width(im: Image.Image, x0: int, x1: int, y0: int, y1: int, pred) -> int:
    px = im.load()
    best = 0
    for y in range(y0, y1 + 1):
        xs = [x for x in range(x0, x1 + 1) if pred(px[x, y])]
        if xs:
            best = max(best, xs[-1] - xs[0] + 1)
    return best


def non_bg_extent(im: Image.Image, x0: int, x1: int) -> tuple[int, int, int, int]:
    px = im.load()
    h = im.size[1]
    xs: list[int] = []
    ys: list[int] = []
    for y in range(h):
        for x in range(x0, x1 + 1):
            if not is_bg(px[x, y]):
                xs.append(x)
                ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def leg_metrics(im: Image.Image, x0: int, x1: int, y_lo: int) -> tuple[int, int, int]:
    """Return (single_leg_w_src, leg_top_y, foot_bottom_y)."""
    px = im.load()
    h = im.size[1]
    widths: list[int] = []
    leg_top = None
    foot_bottom = y_lo
    for y in range(y_lo, h):
        runs: list[int] = []
        x = x0
        while x <= x1:
            if is_bg(px[x, y]):
                x += 1
                continue
            x2 = x
            while x2 + 1 <= x1 and not is_bg(px[x2 + 1, y]):
                x2 += 1
            run_w = x2 - x + 1
            if run_w >= 3:
                runs.append(run_w)
            x = x2 + 1
        if len(runs) >= 2:
            if leg_top is None:
                leg_top = y
            widths.append(min(runs))
            foot_bottom = y
    if not widths or leg_top is None:
        return 10, y_lo, h - 1
    return Counter(widths).most_common(1)[0][0], leg_top, foot_bottom


def eye_metrics(
    im: Image.Image, x0: int, x1: int, y0: int, y1: int, scale: int, red: bool
) -> dict:
    px = im.load()
    pts: list[tuple[int, int]] = []
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = px[x, y]
            if is_dark_eye(c) or (red and is_red_eye(c)):
                pts.append((x, y))
    if not pts:
        return {"w": 1, "h": 2, "gap": 2, "fromTop": 3}
    ys = [p[1] for p in pts]
    xs = [p[0] for p in pts]
    from_top = max(0, round((min(ys) - y0) / scale))
    eye_h = max(2, min(3, round((max(ys) - min(ys) + 1) / scale)))
    mid = sum(xs) / len(xs)
    left = [x for x in xs if x < mid]
    right = [x for x in xs if x >= mid]
    gap = 2
    if left and right:
        gap = max(1, min(4, round((min(right) - max(left) - 1) / scale)))
    return {"w": 1, "h": eye_h, "gap": gap, "fromTop": max(1, from_top)}


def round_px(src: float, scale: int, minimum: int = 1) -> int:
    return max(minimum, int(round(src / scale)))


def choose_working_scale(uniformity_scale: int, figure_heights_src: list[int]) -> int:
    """Prefer a scale whose head+body+leg band lands near 18–26 after conversion."""
    # Estimate total from mean figure height
    mean_h = sum(figure_heights_src) / len(figure_heights_src)
    candidates = []
    for s in range(4, 9):
        logical = mean_h / s
        # distance to center of band (22)
        score = abs(logical - 22)
        # slight preference for uniformity winner
        if s == uniformity_scale:
            score -= 0.5
        candidates.append((score, s, logical))
        print(f"  height-fit scale={s}: mean_logical_h≈{logical:.1f} score={score:.2f}")
    candidates.sort()
    chosen = candidates[0][1]
    print(f"Confirmed working scale={chosen} (uniformity={uniformity_scale})")
    return chosen


def measure_yusuke(im: Image.Image, span: tuple[int, int], scale: int) -> dict:
    x0, x1 = span
    yellow = pred_bbox(im, x0, x1, is_yellow_torso, min_row=8)
    green = pred_bbox(im, x0, x1, is_green_hair, min_row=6)
    assert yellow and green
    # Head = hair tip through chin (just above yellow)
    head_top = green[1]
    head_bot = yellow[1] - 1
    if head_bot < head_top:
        raise RuntimeError(
            f"Yusuke head inverted: hair={green} yellow={yellow}"
        )
    body_top = yellow[1]
    # Body includes yellow tank + upper pants until legs split
    leg_w_src, leg_top, foot_bot = leg_metrics(im, x0, x1, yellow[3] + 1)
    body_bot = leg_top - 1
    head_h_src = head_bot - head_top + 1
    body_h_src = body_bot - body_top + 1
    leg_h_src = foot_bot - leg_top + 1
    head_w_src = max(
        pred_max_width(im, x0, x1, head_top, head_bot, is_green_hair),
        pred_max_width(im, x0, x1, head_top, head_bot, is_skin),
        yellow[2] - yellow[0] + 1,
    )
    body_w_src = pred_max_width(im, x0, x1, body_top, yellow[3], is_yellow_torso)
    # Prefer torso-only width (drop arm bleed): use median yellow row width
    yellow_widths = []
    px = im.load()
    for y in range(yellow[1], yellow[3] + 1):
        xs = [x for x in range(x0, x1 + 1) if is_yellow_torso(px[x, y])]
        if len(xs) >= 8:
            yellow_widths.append(xs[-1] - xs[0] + 1)
    if yellow_widths:
        yellow_widths.sort()
        body_w_src = yellow_widths[len(yellow_widths) // 2]

    head_w = round_px(head_w_src, scale)
    body_w = round_px(body_w_src, scale)
    # Style: big head at least as wide as torso
    if head_w < body_w:
        head_w = body_w
    head_h = round_px(head_h_src, scale)
    body_h = round_px(body_h_src, scale)
    leg_h = round_px(leg_h_src, scale)
    leg_w = 2  # locked thin leg
    arm_h = max(4, body_h - 1)

    eyes = eye_metrics(im, x0, x1, head_top, head_bot, scale, red=False)
    foot_w = max(3, round_px(leg_w_src * 1.4, scale))

    metrics = {
        "head": {"w": head_w, "h": head_h},
        "body": {"w": body_w, "h": body_h},
        "arm": {"w": 1, "h": arm_h},
        "leg": {"w": leg_w, "h": leg_h},
        "eye": eyes,
        "hand": {"w": 2, "h": 2},
        "foot": {"w": min(4, foot_w), "h": 1},
    }
    raw = {
        "head_top": head_top,
        "head_bot": head_bot,
        "body_top": body_top,
        "body_bot": body_bot,
        "leg_top": leg_top,
        "foot_bot": foot_bot,
        "head_w_src": head_w_src,
        "body_w_src": body_w_src,
        "leg_w_src": leg_w_src,
        "span": span,
    }
    return {"metrics": metrics, "raw": raw, "label": "Yusuke (male)"}


def measure_genkai(im: Image.Image, span: tuple[int, int], scale: int) -> dict:
    x0, x1 = span
    pink = pred_bbox(im, x0, x1, is_pink_hair, min_row=8)
    assert pink
    px = im.load()
    ext = non_bg_extent(im, x0, x1)
    full_bot = ext[3]
    head_top = pink[1]

    def is_body_color(c: tuple[int, int, int]) -> bool:
        r, g, b = c
        # olive/green robe, red hem, purple sash
        greenish = g > r + 5 and g > b and 40 < g < 170 and r < 130
        reddish = r > 140 and g < 100 and b < 100
        purplish = b > r + 10 and b > g and 80 < b < 180 and r < 140
        return greenish or reddish or purplish

    # First dense body-color row below hair = torso start
    body_top = None
    for y in range(pink[1], full_bot):
        n = sum(1 for x in range(x0, x1 + 1) if is_body_color(px[x, y]))
        if n >= 6:
            body_top = y
            break
    if body_top is None:
        body_top = pink[3] + 1
    head_bot = body_top - 1

    # Genkai: robe+red skirt are solid body; legs begin after red hem (~skirt).
    def is_red_hem(c: tuple[int, int, int]) -> bool:
        r, g, b = c
        return r > 150 and g < 100 and b < 100

    red_rows = [
        y
        for y in range(body_top, full_bot + 1)
        if sum(1 for x in range(x0, x1 + 1) if is_red_hem(px[x, y])) >= 8
    ]
    skirt_bot = max(red_rows) if red_rows else body_top + round(40 * scale / 5)
    leg_w_src, leg_top, foot_bot = leg_metrics(im, x0, x1, skirt_bot)
    if leg_top > full_bot - 4 or leg_top < skirt_bot - 2:
        # Prefer post-skirt band even if silhouette hasn't split yet
        leg_top = skirt_bot + 1
        foot_bot = full_bot
        leg_w_src, lt2, fb2 = leg_metrics(im, x0, x1, skirt_bot)
        if lt2 <= full_bot - 4:
            leg_top = max(leg_top, lt2)
            foot_bot = fb2
            leg_w_src = max(leg_w_src, 7)
    body_bot = leg_top - 1

    head_h_src = head_bot - head_top + 1
    body_h_src = max(1, body_bot - body_top + 1)
    leg_h_src = max(1, foot_bot - leg_top + 1)

    # Head width: face skin + modest hair margin (not full spike span)
    face_w = pred_max_width(im, x0, x1, head_top, head_bot, is_skin)
    hair_w = pred_max_width(im, x0, x1, head_top, head_bot, is_pink_hair)
    head_w_src = max(face_w, min(hair_w, (face_w or hair_w // 2) + 2 * scale))

    # Body width from dense body-color runs near center
    body_widths = []
    for y in range(body_top, min(body_bot, body_top + 40) + 1):
        xs = [x for x in range(x0, x1 + 1) if is_body_color(px[x, y])]
        if len(xs) >= 6:
            body_widths.append(xs[-1] - xs[0] + 1)
    body_w_src = (
        sorted(body_widths)[len(body_widths) // 2] if body_widths else 20
    )

    head_w = round_px(head_w_src, scale)
    body_w = round_px(body_w_src, scale)
    # Soft-cap sleeve-inflated body width toward ~torso
    body_w = max(3, min(body_w, head_w))
    if head_w < body_w:
        head_w = body_w

    head_h = round_px(head_h_src, scale)
    body_h = round_px(body_h_src, scale)
    leg_h = round_px(leg_h_src, scale)
    arm_h = max(4, body_h - 1)

    eyes = eye_metrics(im, x0, x1, head_top, head_bot, scale, red=True)
    foot_w = max(3, round_px(max(leg_w_src, 10) * 1.2, scale))

    metrics = {
        "head": {"w": head_w, "h": head_h},
        "body": {"w": body_w, "h": body_h},
        "arm": {"w": 1, "h": arm_h},
        "leg": {"w": 2, "h": leg_h},
        "eye": eyes,
        "hand": {"w": 2, "h": 2},
        "foot": {"w": min(4, foot_w), "h": 1},
    }
    raw = {
        "head_top": head_top,
        "head_bot": head_bot,
        "body_top": body_top,
        "body_bot": body_bot,
        "leg_top": leg_top,
        "foot_bot": foot_bot,
        "head_w_src": head_w_src,
        "body_w_src": body_w_src,
        "leg_w_src": leg_w_src,
        "span": span,
    }
    return {"metrics": metrics, "raw": raw, "label": "Genkai (female)"}


def clamp_height_band(metrics: dict) -> dict:
    """Nudge part heights into the 18–26 playable band without changing widths."""
    m = {k: (dict(v) if isinstance(v, dict) else v) for k, v in metrics.items()}
    total = m["head"]["h"] + m["body"]["h"] + m["leg"]["h"]
    if 18 <= total <= 26:
        return m
    # Scale heights proportionally toward ~21
    target = 21
    if total <= 0:
        return m
    factor = target / total
    for part in ("head", "body", "leg"):
        m[part]["h"] = max(3 if part != "leg" else 4, int(round(m[part]["h"] * factor)))
    # Fix remainder
    total = m["head"]["h"] + m["body"]["h"] + m["leg"]["h"]
    while total > 26:
        if m["head"]["h"] >= m["body"]["h"] and m["head"]["h"] > 4:
            m["head"]["h"] -= 1
        elif m["body"]["h"] > 4:
            m["body"]["h"] -= 1
        else:
            m["leg"]["h"] = max(4, m["leg"]["h"] - 1)
        total = m["head"]["h"] + m["body"]["h"] + m["leg"]["h"]
    while total < 18:
        m["body"]["h"] += 1
        total += 1
    m["arm"]["h"] = max(4, m["body"]["h"] - 1)
    return m


def fmt_ts(m: dict) -> str:
    return (
        "{\n"
        f"  head: {{ w: {m['head']['w']}, h: {m['head']['h']} }},\n"
        f"  body: {{ w: {m['body']['w']}, h: {m['body']['h']} }},\n"
        f"  arm: {{ w: {m['arm']['w']}, h: {m['arm']['h']} }},\n"
        f"  leg: {{ w: {m['leg']['w']}, h: {m['leg']['h']} }},\n"
        f"  eye: {{ w: {m['eye']['w']}, h: {m['eye']['h']}, gap: {m['eye']['gap']}, fromTop: {m['eye']['fromTop']} }},\n"
        f"  hand: {{ w: {m['hand']['w']}, h: {m['hand']['h']} }},\n"
        f"  foot: {{ w: {m['foot']['w']}, h: {m['foot']['h']} }},\n"
        "}"
    )


def main() -> None:
    im = load_rgb(IMG_PATH)
    print(f"Loaded {IMG_PATH} size={im.size}")
    uniformity_scale = detect_scale(im)

    spans = find_body_spans(im)
    print(f"Body-column spans ({len(spans)}): {spans}")
    if len(spans) < 6:
        print("WARNING: expected 6 lineup characters")
    ids = classify_spans(im, spans)
    print(f"Genkai span={ids['genkai']} Yusuke span={ids['yusuke']}")

    # Figure source heights for scale confirmation
    fig_heights = []
    for key in ("genkai", "yusuke"):
        x0, x1 = ids[key]
        _a, y0, _b, y1 = non_bg_extent(im, x0, x1)
        # Prefer hair-color top when available (skip title bleed)
        if key == "yusuke":
            g = pred_bbox(im, x0, x1, is_green_hair)
            if g:
                y0 = g[1]
        else:
            p = pred_bbox(im, x0, x1, is_pink_hair)
            if p:
                y0 = p[1]
        fig_heights.append(y1 - y0 + 1)
        print(f"  {key} figure src h={y1 - y0 + 1} (y={y0}..{y1})")

    print("Height-band fit:")
    scale = choose_working_scale(uniformity_scale, fig_heights)

    results = {
        "yusuke": measure_yusuke(im, ids["yusuke"], scale),
        "genkai": measure_genkai(im, ids["genkai"], scale),
    }

    print("\n======== RAW → CONFIRMED ========")
    for key in ("yusuke", "genkai"):
        r = results[key]
        raw_m = r["metrics"]
        confirmed = clamp_height_band(raw_m)
        r["confirmed"] = confirmed
        total = confirmed["head"]["h"] + confirmed["body"]["h"] + confirmed["leg"]["h"]
        print(f"\n=== {r['label']} ===")
        print(f"raw src boxes: {r['raw']}")
        print(f"raw logical: {raw_m}")
        print(f"confirmed (total_h={total}): {confirmed}")

    print("\n======== COPY INTO yyhMetrics.ts ========")
    for key, const_name in (("yusuke", "YYH_MALE"), ("genkai", "YYH_FEMALE")):
        r = results[key]
        raw = r["raw"]
        sx0, sx1 = raw["span"]
        print(
            f"\n// {r['label'].split()[0]} crop x={sx0}..{sx1} "
            f"y={raw['head_top']}..{raw['foot_bot']} scale={scale}"
        )
        print(f"export const {const_name}: YyhBodyMetrics = {fmt_ts(r['confirmed'])};")


if __name__ == "__main__":
    main()
