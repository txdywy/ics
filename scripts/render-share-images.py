#!/usr/bin/env python3
"""Render the share posters and link-preview images into assets/share/.

    node scripts/share.mjs > /tmp/specs.json   # optional, the script runs it itself
    python3 scripts/render-share-images.py

Needs Pillow, qrcode and a Chinese font plus a colour emoji font (on Debian or
Ubuntu: fonts-wqy-zenhei and fonts-noto-color-emoji; macOS has PingFang and
Apple Color Emoji). The images are committed, so CI never runs this. The build
warns when the calendar data has changed since the images were made.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import qrcode
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "share"

TEXT_FONTS = [
    "/System/Library/Fonts/PingFang.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
]
EMOJI_FONTS = [
    "/System/Library/Fonts/Apple Color Emoji.ttc",
    "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
    "/usr/share/fonts/noto/NotoColorEmoji.ttf",
]

INK = (55, 37, 29)
INK_SOFT = (107, 82, 66)
INK_MUTED = (133, 105, 91)
PAPER = (255, 253, 247)


def first_existing(paths, kind):
    for path in paths:
        if os.path.exists(path):
            return path
    sys.exit(f"找不到{kind}字体，请先安装（见脚本开头说明）")


TEXT_FONT = first_existing(TEXT_FONTS, "中文")
EMOJI_FONT = first_existing(EMOJI_FONTS, "彩色表情")
_fonts = {}


def font(size):
    if size not in _fonts:
        _fonts[size] = ImageFont.truetype(TEXT_FONT, size)
    return _fonts[size]


_emoji_font = None
_emoji_cache = {}


def emoji_image(cluster, size):
    """Colour emoji fonts only have fixed bitmap sizes, so draw at 109px and scale."""
    global _emoji_font
    key = (cluster, size)
    if key in _emoji_cache:
        return _emoji_cache[key]
    if _emoji_font is None:
        _emoji_font = ImageFont.truetype(EMOJI_FONT, 109 if "Noto" in EMOJI_FONT else 96)
    canvas = Image.new("RGBA", (180, 160), (0, 0, 0, 0))
    ImageDraw.Draw(canvas).text((10, 10), cluster, font=_emoji_font, embedded_color=True)
    box = canvas.getbbox()
    if box is None:
        _emoji_cache[key] = None
        return None
    glyph = canvas.crop(box)
    scale = size / max(glyph.width, glyph.height)
    glyph = glyph.resize((max(1, round(glyph.width * scale)), max(1, round(glyph.height * scale))), Image.LANCZOS)
    _emoji_cache[key] = glyph
    return glyph


EMOJI_RANGES = [(0x1F000, 0x1FAFF), (0x2600, 0x27BF), (0x2B00, 0x2BFF), (0x2300, 0x23FF)]
JOINERS = {0x200D, 0xFE0F, 0xFE0E}


def is_emoji(char):
    code = ord(char)
    return any(start <= code <= end for start, end in EMOJI_RANGES)


def segments(text):
    """Split text into ("text", s) and ("emoji", cluster) runs."""
    runs = []
    i = 0
    while i < len(text):
        char = text[i]
        if is_emoji(char):
            cluster = char
            i += 1
            while i < len(text) and (ord(text[i]) in JOINERS or 0x1F3FB <= ord(text[i]) <= 0x1F3FF or (cluster.endswith("‍") and is_emoji(text[i]))):
                cluster += text[i]
                i += 1
            runs.append(("emoji", cluster.replace("️", "").replace("︎", "")))
        elif ord(char) in JOINERS:
            i += 1
        else:
            if runs and runs[-1][0] == "text":
                runs[-1] = ("text", runs[-1][1] + char)
            else:
                runs.append(("text", char))
            i += 1
    return runs


def rich_width(text, size):
    width = 0
    for kind, value in segments(text):
        if kind == "emoji":
            width += round(size * 1.12)
        else:
            width += font(size).getlength(value)
    return width


def draw_rich(img, xy, text, size, fill, bold=False):
    """Draw text with colour emoji; xy is the top-left of the line box."""
    draw = ImageDraw.Draw(img)
    x, y = xy
    for kind, value in segments(text):
        if kind == "emoji":
            glyph = emoji_image(value, round(size * 0.98))
            if glyph is not None:
                img.alpha_composite(glyph, (round(x + size * 0.06), round(y + (size - glyph.height) / 2 + size * 0.08)))
            x += round(size * 1.12)
        else:
            stroke = max(1, size // 36) if bold else 0
            draw.text((x, y), value, font=font(size), fill=fill, stroke_width=stroke, stroke_fill=fill)
            x += font(size).getlength(value)
    return x


def fit_line(text, size, max_width):
    if rich_width(text, size) <= max_width:
        return text
    while text and rich_width(text + "…", size) > max_width:
        text = text[:-1]
    return text + "…"


def wrap(text, size, max_width, max_lines):
    lines, current = [], ""
    for char in text:
        if rich_width(current + char, size) > max_width:
            lines.append(current)
            current = char.lstrip()
            if len(lines) == max_lines:
                break
        else:
            current += char
    else:
        if current:
            lines.append(current)
        return lines
    lines[-1] = fit_line(lines[-1] + current, size, max_width)
    return lines[:max_lines]


def hex_rgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def background(width, height, colors):
    a, b = hex_rgb(colors[0]), hex_rgb(colors[1] if len(colors) > 1 else colors[0])
    img = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(img)
    middle = mix(mix(a, b, 0.5), (255, 255, 255), 0.55)
    for y in range(height):
        t = y / max(1, height - 1)
        color = mix(a, middle, t * 2) if t < 0.5 else mix(middle, b, (t - 0.5) * 2)
        draw.line([(0, y), (width, y)], fill=color + (255,))
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-width * 0.25, -height * 0.12, width * 0.55, height * 0.32], fill=(255, 255, 255, 120))
    gd.ellipse([width * 0.55, height * 0.62, width * 1.3, height * 1.15], fill=(255, 255, 255, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(min(width, height) // 10))
    img.alpha_composite(glow)
    return img


def shadowed_card(img, box, radius):
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = box
    ImageDraw.Draw(shadow).rounded_rectangle([x0, y0 + 18, x1, y1 + 18], radius, fill=(105, 69, 43, 60))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(24)))
    ImageDraw.Draw(img).rounded_rectangle(box, radius, fill=PAPER + (255,))


def pill(img, xy, text, size, fill, ink, pad_x=None):
    draw = ImageDraw.Draw(img)
    pad_x = pad_x if pad_x is not None else round(size * 0.7)
    width = rich_width(text, size) + pad_x * 2
    height = round(size * 1.75)
    x, y = xy
    draw.rounded_rectangle([x, y, x + width, y + height], height // 2, fill=fill)
    draw_rich(img, (x + pad_x, y + (height - size) / 2 - size * 0.1), text, size, ink, bold=True)
    return width, height


def qr_image(url, box_size):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2, box_size=box_size)
    qr.add_data(url)
    qr.make(fit=True)
    return qr.make_image(fill_color=(40, 28, 22), back_color=(255, 255, 255)).convert("RGBA")


def emoji_badge(img, center, radius, emoji, accent):
    draw = ImageDraw.Draw(img)
    cx, cy = center
    draw.ellipse([cx - radius - 8, cy - radius - 8, cx + radius + 8, cy + radius + 8], fill=accent + (255,))
    draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=(255, 255, 255, 255))
    glyph = emoji_image(emoji.replace("️", ""), round(radius * 1.15))
    if glyph is not None:
        img.alpha_composite(glyph, (round(cx - glyph.width / 2), round(cy - glyph.height / 2)))


def meta_line(spec):
    if spec["slug"] == "site":
        return f"{len(spec['highlights'])} 份日历 · {spec['eventCount']} 个纪念日"
    return f"{spec['eventCount']} 个纪念日 · 每年自动循环"


def poster(spec):
    W, H = 1080, 1440
    accent = hex_rgb(spec["accent"])
    img = background(W, H, spec["colors"])
    draw = ImageDraw.Draw(img)

    brand = "ICS Calendar Shelf · 可订阅主题日历"
    draw_rich(img, ((W - rich_width(brand, 30)) / 2, 44), brand, 30, mix(INK_SOFT, accent, 0.25), bold=True)

    card = (56, 108, W - 56, H - 56)
    shadowed_card(img, card, 48)
    left, right = card[0] + 64, card[2] - 64
    inner = right - left

    emoji_badge(img, (W // 2, card[1] + 120), 82, spec["emoji"], accent)

    y = card[1] + 232
    title_size = 66
    while rich_width(spec["title"], title_size) > inner and title_size > 50:
        title_size -= 2
    for line in wrap(spec["title"], title_size, inner, 2):
        draw_rich(img, ((W - rich_width(line, title_size)) / 2, y + (66 - title_size) / 2), line, title_size, INK, bold=True)
        y += 84

    y += 6
    tag = spec["category"]
    meta = meta_line(spec)
    tag_w = rich_width(tag, 28) + 40
    meta_w = rich_width(meta, 30)
    start = (W - (tag_w + 20 + meta_w)) / 2
    pill(img, (start, y), tag, 28, mix(accent, (255, 255, 255), 0.82) + (255,), mix(accent, INK, 0.35), pad_x=20)
    draw_rich(img, (start + tag_w + 20, y + 9), meta, 30, INK_SOFT)
    y += 76

    for line in wrap(spec["description"], 32, inner - 40, 2):
        draw_rich(img, ((W - rich_width(line, 32)) / 2, y), line, 32, INK_MUTED)
        y += 46

    y += 22
    draw.line([(left, y), (right, y)], fill=mix(accent, (255, 255, 255), 0.7), width=3)
    y += 30
    heading = "收录的日历" if spec["slug"] == "site" else "精选纪念日"
    draw_rich(img, (left, y), heading, 32, accent, bold=True)
    y += 62

    rows = spec["highlights"][: 6 if spec["slug"] == "site" else 5]
    qr_size = 220
    qy = card[3] - 60 - qr_size
    row_h = min(84, (qy - 44 - y) / max(1, len(rows)))
    date_w = max(rich_width(item["date"], 28) for item in rows) if rows else 0
    for item in rows:
        pad = 18 + (date_w - rich_width(item["date"], 28)) / 2
        w, h = pill(img, (left, y), item["date"], 28, accent + (255,), (255, 255, 255), pad_x=pad)
        text_x = left + w + 28
        draw_rich(img, (text_x, y + 4), fit_line(item["summary"], 36, right - text_x), 36, INK)
        y += row_h

    # Footer: QR code that opens this calendar's page, plus how to use it.
    qr = qr_image(spec["url"], 8).resize((qr_size, qr_size), Image.NEAREST)
    draw.line([(left, qy - 30), (right, qy - 30)], fill=mix(accent, (255, 255, 255), 0.7), width=3)
    draw.rounded_rectangle([right - qr_size - 14, qy - 14, right + 14, qy + qr_size + 14], 26, fill=mix(accent, (255, 255, 255), 0.85))
    img.alpha_composite(qr, (right - qr_size, qy))
    tx = left
    draw_rich(img, (tx, qy + 10), "扫码打开，一键订阅", 44, INK, bold=True)
    draw_rich(img, (tx, qy + 78), "iPhone · 安卓 · Google", 30, INK_SOFT)
    draw_rich(img, (tx, qy + 120), "Outlook · 华为日历都能用", 30, INK_SOFT)
    draw_rich(img, (tx, qy + 178), fit_line(spec["displayUrl"], 26, right - qr_size - 40 - tx), 26, mix(INK_MUTED, accent, 0.4))
    return img.convert("RGB")


def og_image(spec):
    W, H = 1200, 630
    accent = hex_rgb(spec["accent"])
    img = background(W, H, spec["colors"])
    draw = ImageDraw.Draw(img)
    card = (40, 40, W - 40, H - 40)
    shadowed_card(img, card, 40)
    emoji_badge(img, (card[0] + 150, H // 2 - 30), 92, spec["emoji"], accent)
    left = card[0] + 290
    right = card[2] - 56
    y = card[1] + 58
    for line in wrap(spec["title"], 60, right - left, 2):
        draw_rich(img, (left, y), line, 60, INK, bold=True)
        y += 76
    draw_rich(img, (left, y + 6), meta_line(spec), 32, accent, bold=True)
    y += 66
    for item in spec["highlights"][:4]:
        draw_rich(img, (left, y), fit_line(f"{item['date']}  {item['summary']}", 32, right - left), 32, INK_SOFT)
        y += 50
    footer = f"{spec['displayUrl']} · 订阅进 iPhone / 安卓 / Google / Outlook 日历"
    draw_rich(img, (left, card[3] - 74), fit_line(footer, 26, right - left), 26, INK_MUTED)
    label = "ICS Calendar Shelf"
    draw_rich(img, (card[0] + 150 - rich_width(label, 24) / 2, H // 2 + 96), label, 24, mix(INK_SOFT, accent, 0.3), bold=True)
    return img.convert("RGB")


def main():
    specs = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "share.mjs")], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for spec in specs:
        poster(spec).save(OUT / f"{spec['slug']}.jpg", quality=88, optimize=True, progressive=True)
        og_image(spec).save(OUT / f"{spec['slug']}-og.jpg", quality=86, optimize=True, progressive=True)
        manifest[spec["slug"]] = spec["hash"]
        print(f"rendered {spec['slug']}")
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
