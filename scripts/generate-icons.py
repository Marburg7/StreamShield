#!/usr/bin/env python3
"""Generate crisp, anti-aliased RGBA PNG shield+skip icons for StreamShield (16, 32, 48, 128px)."""
import math
import os
import struct
import zlib

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "icons")
SIZES = [16, 32, 48, 128]


def write_png(path, width, height, rgba_bytes):
    def chunk(chunk_type, data):
        c = chunk_type + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", ihdr)
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")

    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def point_in_triangle(px, py, ax, ay, bx, by, cx, cy):
    d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by)
    d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy)
    d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay)
    has_neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    has_pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (has_neg and has_pos)


def signed_dist_rounded_rect(px, py, cx, cy, hw, hh, r):
    qx = abs(px - cx) - (hw - r)
    qy = abs(py - cy) - (hh - r)
    outside = math.hypot(max(qx, 0.0), max(qy, 0.0))
    inside = min(max(qx, qy), 0.0)
    return outside + inside - r


def in_shield(nx, ny):
    """Smooth shield silhouette inside [0.16..0.84] x [0.14..0.88]."""
    if ny < 0.14 or ny > 0.87:
        return False
    ax = abs(nx - 0.5)
    if ny <= 0.48:
        # Top shoulder slight taper
        max_w = 0.34 - max(0.0, (0.20 - ny) * 0.45)
        return ax <= max_w
    # Lower curved shield point
    t = (ny - 0.48) / (0.87 - 0.48)
    max_w = 0.34 * max(0.0, (1.0 - t ** 1.45))
    return ax <= max_w


def sample_pixel(nx, ny):
    d = signed_dist_rounded_rect(nx, ny, 0.5, 0.5, 0.46, 0.46, 0.21)
    if d > 0.0:
        return (0, 0, 0, 0)

    # Dark slate-indigo metallic gradient background
    t = max(0.0, min(1.0, (nx * 0.55 + ny * 0.85) - 0.1))
    r = int(13 + 18 * t)
    g = int(17 + 16 * t)
    b = int(34 + 44 * t)

    glow = max(0.0, 1.0 - math.hypot(nx - 0.46, ny - 0.42) * 1.4)
    r = min(255, int(r + glow * 45))
    g = min(255, int(g + glow * 52))
    b = min(255, int(b + glow * 125))

    if -0.024 < d <= 0.0:
        r = min(255, r + 38)
        g = min(255, g + 58)
        b = min(255, b + 96)

    if in_shield(nx, ny):
        # Inner skip-arrow emblem cut out in bright white/cyan inside vibrant shield
        in_tri = point_in_triangle(nx, ny, 0.35, 0.34, 0.35, 0.64, 0.58, 0.49)
        in_bar = (0.59 <= nx <= 0.65) and (0.35 <= ny <= 0.63)
        if in_tri or in_bar:
            return (244, 251, 255, 255)

        st = max(0.0, min(1.0, (nx + ny) * 0.6 - 0.2))
        sr = int(66 + (14 - 66) * st)
        sg = int(99 + (165 - 99) * st)
        sb = int(241 + (233 - 241) * st)
        return (sr, sg, sb, 255)

    return (r, g, b, 255)


def render_icon(size):
    ss = 4
    buf = bytearray(size * size * 4)
    idx = 0
    for y in range(size):
        for x in range(size):
            ar = ag = ab = aa = 0
            for sy in range(ss):
                ny = (y + (sy + 0.5) / ss) / size
                for sx in range(ss):
                    nx = (x + (sx + 0.5) / ss) / size
                    cr, cg, cb, ca = sample_pixel(nx, ny)
                    ar += cr * ca
                    ag += cg * ca
                    ab += cb * ca
                    aa += ca
            total = ss * ss
            alpha = aa / total
            if alpha > 0:
                buf[idx] = min(255, int(round(ar / aa)))
                buf[idx + 1] = min(255, int(round(ag / aa)))
                buf[idx + 2] = min(255, int(round(ab / aa)))
                buf[idx + 3] = min(255, int(round(alpha)))
            idx += 4
    return bytes(buf)


def main():
    for s in SIZES:
        out = os.path.join(OUTPUT_DIR, f"icon{s}.png")
        write_png(out, s, s, render_icon(s))
        print(f"Generated {out}")


if __name__ == "__main__":
    main()
