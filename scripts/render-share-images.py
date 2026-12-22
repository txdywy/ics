#!/usr/bin/env python3
"""Render the share posters (1080x1440) and link-preview images (1200x630).

Run from anywhere after changing calendar titles, events or share highlights:

    python3 scripts/render-share-images.py

Needs Pillow, qrcode and cairosvg, a Simplified Chinese font with a real bold
weight and a colour emoji font. On Debian or Ubuntu:
    apt install fonts-noto-cjk fonts-noto-color-emoji libcairo2
    pip install pillow qrcode cairosvg
macOS has PingFang and Apple Color Emoji built in.

The poster design: each calendar's own mascot (the same original SVG drawing
the site uses) peeks over the card with a speech bubble, the calendar's emoji
sits on it as a sticker, the highlights read like tear-off calendar pages, and
the QR code carries the site logo. All type is one Chinese family in two
weights (regular and bold), so strokes look even everywhere.
"""
import io
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

import cairosvg
import qrcode
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "share"

# (path, family name, style name) candidates per weight, best first.
FONT_CANDIDATES = {
    "regular": [
        ("/System/Library/Fonts/PingFang.ttc", "PingFang SC", "Regular"),
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "Noto Sans CJK SC", "Regular"),
        ("/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc", "Noto Sans CJK SC", "Regular"),
    ],
    "bold": [
        ("/System/Library/Fonts/PingFang.ttc", "PingFang SC", "Semibold"),
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", "Noto Sans CJK SC", "Bold"),
        ("/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc", "Noto Sans CJK SC", "Bold"),
    ],
}
EMOJI_FONTS = [
    "/System/Library/Fonts/Apple Color Emoji.ttc",
    "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
    "/usr/share/fonts/noto/NotoColorEmoji.ttf",
]

INK = (55, 37, 29)
INK_SOFT = (107, 82, 66)
INK_MUTED = (133, 105, 91)
PAPER = (255, 253, 247)
WHITE = (255, 255, 255)


def find_face(weight):
    """Return (path, index) of the Simplified Chinese face for this weight."""
    for path, family, style in FONT_CANDIDATES[weight]:
        if not os.path.exists(path):
            continue
        for index in range(40):
            try:
                face = ImageFont.truetype(path, 20, index=index)
            except OSError:
                break
            name, sub = face.getname()
            if name == family and sub == style:
                return path, index
    sys.exit("找不到带粗体的简体中文字体，请先安装 Noto Sans CJK（见脚本开头说明）")


FACES = {weight: find_face(weight) for weight in FONT_CANDIDATES}
EMOJI_FONT = next((p for p in EMOJI_FONTS if os.path.exists(p)), None) or sys.exit("找不到彩色表情字体")
_fonts = {}


def font(size, weight="regular"):
    key = (size, weight)
    if key not in _fonts:
        path, index = FACES[weight]
        _fonts[key] = ImageFont.truetype(path, size, index=index)
    return _fonts[key]


# ---------- colour helpers ----------

def hex_rgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def rgba(color, alpha=255):
    return tuple(color[:3]) + (alpha,)


# ---------- emoji and rich text ----------

_emoji_font = None
_emoji_cache = {}


def emoji_image(cluster, size):
    """Colour emoji fonts only have fixed bitmap sizes, so draw big and scale."""
    global _emoji_font
    key = (cluster, size)
    if key in _emoji_cache:
        return _emoji_cache[key]
    if _emoji_font is None:
        _emoji_font = ImageFont.truetype(EMOJI_FONT, 109 if "Noto" in EMOJI_FONT else 96)
    canvas = Image.new("RGBA", (200, 170), (0, 0, 0, 0))
    ImageDraw.Draw(canvas).text((10, 10), cluster, font=_emoji_font, embedded_color=True)
    box = canvas.getbbox()
    glyph = None
    if box is not None:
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
            while i < len(text) and (ord(text[i]) in JOINERS or 0x1F3FB <= ord(text[i]) <= 0x1F3FF or (cluster.endswith("\u200d") and is_emoji(text[i]))):
                cluster += text[i]
                i += 1
            runs.append(("emoji", cluster.replace("\ufe0f", "").replace("\ufe0e", "")))
        elif ord(char) in JOINERS:
            i += 1
        else:
            if runs and runs[-1][0] == "text":
                runs[-1] = ("text", runs[-1][1] + char)
            else:
                runs.append(("text", char))
            i += 1
    return runs


def split_lead_emoji(text):
    """'🎂 吉伊卡哇' -> ('🎂', '吉伊卡哇'); no leading emoji -> ('', text)."""
    runs = segments(text)
    if runs and runs[0][0] == "emoji":
        rest = "".join(value for _, value in runs[1:]).strip()
        return runs[0][1], rest
    return "", text.strip()


DOT = "\u00b7"


def text_runs(text):
    """segments() plus separate runs for middle dots, which CJK fonts draw full width."""
    for kind, value in segments(text):
        if kind != "text" or DOT not in value:
            yield kind, value
            continue
        for i, part in enumerate(value.split(DOT)):
            if i:
                yield "dot", DOT
            if part:
                yield "text", part


def run_width(kind, value, size, weight):
    if kind == "emoji":
        return round(size * 1.16)
    if kind == "dot":
        return round(size * 0.5)
    return font(size, weight).getlength(value)


def rich_width(text, size, weight="regular"):
    return sum(run_width(kind, value, size, weight) for kind, value in text_runs(text))


def draw_rich(img, x, baseline, text, size, fill, weight="regular"):
    """Draw text with colour emoji, left-aligned on a baseline."""
    draw = ImageDraw.Draw(img)
    for kind, value in text_runs(text):
        if kind == "emoji":
            glyph = emoji_image(value, round(size * 0.96))
            if glyph is not None:
                img.alpha_composite(glyph, (round(x + size * 0.1), round(baseline - size * 0.84 - (glyph.height - size * 0.96) / 2)))
            x += round(size * 1.16)
        elif kind == "dot":
            r = max(2, size * 0.075)
            mid_x, mid_y = x + size * 0.25, baseline - size * 0.36
            draw.ellipse([mid_x - r, mid_y - r, mid_x + r, mid_y + r], fill=fill)
            x += round(size * 0.5)
        else:
            draw.text((x, baseline), value, font=font(size, weight), fill=fill, anchor="ls")
            x += font(size, weight).getlength(value)
    return x


def draw_centered(img, cx, baseline, text, size, fill, weight="regular"):
    draw_rich(img, cx - rich_width(text, size, weight) / 2, baseline, text, size, fill, weight)


def fit_line(text, size, max_width, weight="regular"):
    if rich_width(text, size, weight) <= max_width:
        return text
    while text and rich_width(text + "…", size, weight) > max_width:
        text = text[:-1]
    return text.rstrip() + "…"


NO_LINE_START = set("，。、；：？！）》」』】,.;:?!)·…%")


def wrap(text, size, max_width, max_lines, weight="regular"):
    """Greedy wrap that keeps Chinese punctuation off the start of a line."""
    lines, current = [], ""
    chars = list(text)
    i = 0
    while i < len(chars):
        char = chars[i]
        if rich_width(current + char, size, weight) > max_width and current:
            if char in NO_LINE_START:
                # pull the last character down with the punctuation
                current, char = current[:-1], current[-1] + char
            lines.append(current)
            current = char.lstrip()
            if len(lines) == max_lines:
                rest = current + "".join(chars[i + 1:])
                lines[-1] = fit_line(lines[-1] + rest, size, max_width, weight)
                return lines
        else:
            current += char
        i += 1
    if current:
        lines.append(current)
    return lines[:max_lines]


# ---------- drawing pieces ----------

def svg_image(svg, size):
    png = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=size, output_height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def with_shadow(img, piece, xy, blur=14, offset=(0, 10), alpha=70):
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    mask = piece.getchannel("A").point(lambda a: a * alpha // 255)
    tint = Image.new("RGBA", piece.size, (105, 69, 43, 255))
    tint.putalpha(mask)
    shadow.alpha_composite(tint, (round(xy[0] + offset[0]), round(xy[1] + offset[1])))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(blur)))
    img.alpha_composite(piece, (round(xy[0]), round(xy[1])))


def sticker(piece, border=7, angle=0):
    """White die-cut outline around an emoji or drawing, like a sticker."""
    pad = border + 4
    base = Image.new("RGBA", (piece.width + pad * 2, piece.height + pad * 2), (0, 0, 0, 0))
    base.alpha_composite(piece, (pad, pad))
    alpha = base.getchannel("A").point(lambda a: 255 if a > 40 else 0)
    outline = alpha.filter(ImageFilter.MaxFilter(border * 2 + 1)).filter(ImageFilter.GaussianBlur(1))
    out = Image.new("RGBA", base.size, WHITE + (0,))
    out.putalpha(outline)
    out.alpha_composite(base)
    return out.rotate(angle, resample=Image.BICUBIC, expand=True) if angle else out


def background(width, height, colors):
    a, b = hex_rgb(colors[0]), hex_rgb(colors[1] if len(colors) > 1 else colors[0])
    img = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(img)
    middle = mix(mix(a, b, 0.5), WHITE, 0.5)
    for y in range(height):
        t = y / max(1, height - 1)
        color = mix(a, middle, t * 2) if t < 0.5 else mix(middle, b, (t - 0.5) * 2)
        draw.line([(0, y), (width, y)], fill=color + (255,))
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-width * 0.3, -height * 0.15, width * 0.6, height * 0.35], fill=(255, 255, 255, 130))
    gd.ellipse([width * 0.5, height * 0.62, width * 1.35, height * 1.2], fill=(255, 255, 255, 100))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(min(width, height) // 9)))
    # a faint dot grid, like notebook paper
    dots = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    step = 34
    for y in range(step // 2, height, step):
        for x in range(step // 2 + (step // 2 if (y // step) % 2 else 0), width, step):
            dd.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 255, 255, 95))
    img.alpha_composite(dots)
    return img


# Small vector motifs per category, drawn in white over the background.
def motif_heart(d, cx, cy, s, fill):
    pts = []
    for i in range(48):
        t = math.pi * 2 * i / 48
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s / 17, cy - y * s / 17))
    d.polygon(pts, fill=fill)


def motif_star(d, cx, cy, s, fill, points=5, inner=0.45):
    pts = []
    for i in range(points * 2):
        r = s if i % 2 == 0 else s * inner
        t = -math.pi / 2 + math.pi * i / points
        pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    d.polygon(pts, fill=fill)


def motif_sparkle(d, cx, cy, s, fill):
    motif_star(d, cx, cy, s, fill, points=4, inner=0.28)


def motif_note(d, cx, cy, s, fill):
    d.ellipse([cx - s * 0.55, cy + s * 0.25, cx + s * 0.25, cy + s * 0.85], fill=fill)
    d.rectangle([cx + s * 0.12, cy - s * 0.85, cx + s * 0.27, cy + s * 0.55], fill=fill)
    d.polygon([(cx + s * 0.27, cy - s * 0.85), (cx + s * 0.8, cy - s * 0.45), (cx + s * 0.8, cy - s * 0.2), (cx + s * 0.27, cy - s * 0.55)], fill=fill)


def motif_moon(d, cx, cy, s, fill, bg):
    d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=fill)
    d.ellipse([cx - s * 0.45, cy - s * 1.15, cx + s * 1.3, cy + s * 0.6], fill=(0, 0, 0, 0))


MOTIFS = {
    "cute": ["heart", "sparkle", "heart", "dot"],
    "fantasy": ["star", "sparkle", "moon", "star"],
    "music": ["note", "sparkle", "note", "dot"],
    "kpop": ["heart", "note", "sparkle", "heart"],
    "anime": ["star", "sparkle", "moon", "dot"],
    "tech": ["sparkle", "dot", "star", "sparkle"],
    "game": ["sparkle", "star", "sparkle", "dot"],
    "site": ["heart", "star", "note", "sparkle"],
}


def scatter_motifs(img, category, spots, accent):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    kinds = MOTIFS.get(category, MOTIFS["site"])
    for i, (x, y, s) in enumerate(spots):
        kind = kinds[i % len(kinds)]
        fill = (255, 255, 255, 215) if i % 3 else rgba(mix(accent, WHITE, 0.45), 200)
        if kind == "heart":
            motif_heart(d, x, y, s, fill)
        elif kind == "star":
            motif_star(d, x, y, s, fill)
        elif kind == "sparkle":
            motif_sparkle(d, x, y, s, fill)
        elif kind == "note":
            motif_note(d, x, y, s, fill)
        elif kind == "moon":
            moon = Image.new("RGBA", (round(s * 3), round(s * 3)), (0, 0, 0, 0))
            md = ImageDraw.Draw(moon)
            c = s * 1.5
            md.ellipse([c - s, c - s, c + s, c + s], fill=fill)
            md.ellipse([c - s * 0.35, c - s * 1.2, c + s * 1.4, c + s * 0.55], fill=(0, 0, 0, 0))
            layer.alpha_composite(moon, (round(x - c), round(y - c)))
        else:
            d.ellipse([x - s * 0.35, y - s * 0.35, x + s * 0.35, y + s * 0.35], fill=fill)
    img.alpha_composite(layer)


def card(img, box, radius):
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = box
    ImageDraw.Draw(shadow).rounded_rectangle([x0, y0 + 20, x1, y1 + 20], radius, fill=(105, 69, 43, 58))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(26)))
    ImageDraw.Draw(img).rounded_rectangle(box, radius, fill=PAPER + (255,))


def pill(img, x, y, text, size, fill, ink, pad_x=None, weight="bold"):
    """A rounded label; (x, y) is its top-left. Returns (width, height)."""
    pad_x = pad_x if pad_x is not None else round(size * 0.75)
    width = rich_width(text, size, weight) + pad_x * 2
    height = round(size * 1.8)
    ImageDraw.Draw(img).rounded_rectangle([x, y, x + width, y + height], height // 2, fill=fill)
    draw_rich(img, x + pad_x, y + height / 2 + size * 0.36, text, size, ink, weight)
    return width, height


def speech_bubble(img, x, y, text, size, accent, tail="left"):
    """Bubble whose tail points at (x, y)."""
    pad_x, pad_y = round(size * 0.8), round(size * 0.55)
    width = rich_width(text, size, "bold") + pad_x * 2
    height = size + pad_y * 2
    bx = x + 26 if tail == "left" else x - 26 - width
    by = y - height / 2
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    border = mix(accent, WHITE, 0.35)
    if tail == "left":
        tri = [(bx + 4, by + height * 0.42), (x, y + 6), (bx + 4, by + height * 0.75)]
    else:
        tri = [(bx + width - 4, by + height * 0.42), (x, y + 6), (bx + width - 4, by + height * 0.75)]
    d.rounded_rectangle([bx, by, bx + width, by + height], height // 2, fill=WHITE + (255,), outline=border + (255,), width=4)
    d.polygon(tri, fill=WHITE + (255,), outline=border + (255,))
    d.line([tri[0], tri[2]], fill=WHITE + (255,), width=6)
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([bx, by + 8, bx + width, by + height + 8], height // 2, fill=(105, 69, 43, 40))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(10)))
    img.alpha_composite(layer)
    draw_rich(img, bx + pad_x, by + pad_y + size * 0.86, text, size, mix(accent, INK, 0.55), "bold")


MONTH_DAY = re.compile(r"^(\d{1,2})月(\d{1,2})日$")


def date_tile(img, x, y, size, date, accent):
    """A tear-off calendar page: coloured band with the month, big day number."""
    match = MONTH_DAY.match(date)
    band = round(size * 0.37)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = round(size * 0.22)
    d.rounded_rectangle([x, y, x + size, y + size], r, fill=WHITE + (255,), outline=rgba(mix(accent, WHITE, 0.55)), width=3)
    d.rounded_rectangle([x, y, x + size, y + band + r], r, fill=rgba(accent))
    d.rectangle([x + 2, y + band, x + size - 2, y + band + r], fill=WHITE + (255,))
    d.line([(x + 2, y + band), (x + size - 2, y + band)], fill=rgba(accent), width=2)
    for rx in (x + size * 0.3, x + size * 0.7):  # binder rings
        d.rounded_rectangle([rx - 3, y - 7, rx + 3, y + 9], 3, fill=rgba(mix(accent, INK, 0.45)))
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([x, y + 6, x + size, y + size + 6], r, fill=(105, 69, 43, 45))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(7)))
    img.alpha_composite(layer)
    cx = x + size / 2
    if match:
        month, day = match.groups()
        draw_centered(img, cx, y + band * 0.78, f"{month}月", round(band * 0.7), WHITE, "bold")
        draw_centered(img, cx, y + band + (size - band) * 0.76, day, round((size - band) * 0.62), INK, "bold")
    else:  # site poster: "24 个"
        draw_centered(img, cx, y + band * 0.78, "纪念日", round(band * 0.5), WHITE, "bold")
        number = date.replace("个", "").strip()
        draw_centered(img, cx, y + band + (size - band) * 0.76, number, round((size - band) * (0.62 if len(number) < 3 else 0.5)), INK, "bold")


def perforation(img, left, right, y, accent):
    d = ImageDraw.Draw(img)
    color = rgba(mix(accent, WHITE, 0.62))
    x = left
    while x <= right:
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=color)
        x += 18


def qr_with_logo(url, size, logo_svg):
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=1, box_size=10)
    qr.add_data(url)
    qr.make(fit=True)
    code = qr.make_image(fill_color=(46, 30, 22), back_color=(255, 255, 255)).convert("RGBA")
    code = code.resize((size, size), Image.NEAREST)
    logo_size = round(size * 0.2)
    plate = round(logo_size * 1.24)
    px = (size - plate) // 2
    ImageDraw.Draw(code).rounded_rectangle([px, px, px + plate, px + plate], plate // 4, fill=WHITE + (255,))
    logo = svg_image(logo_svg, logo_size)
    code.alpha_composite(logo, ((size - logo_size) // 2, (size - logo_size) // 2))
    return code


LOGO_SVG = (ROOT / "favicon.svg").read_text(encoding="utf-8")


def brand(img, cx, baseline, accent, size=30):
    """Logo + wordmark, centred on cx."""
    logo = svg_image(LOGO_SVG, round(size * 1.5))
    word = "ICS Calendar Shelf"
    sub = "可订阅主题日历"
    gap = round(size * 0.4)
    w_word = rich_width(word, size, "bold")
    w_sub = rich_width(sub, round(size * 0.9))
    total = logo.width + gap + w_word + gap + 2 + gap + w_sub
    x = cx - total / 2
    img.alpha_composite(logo, (round(x), round(baseline - size * 0.36 - logo.height / 2)))
    x += logo.width + gap
    ink = mix(INK, accent, 0.2)
    x = draw_rich(img, x, baseline, word, size, ink, "bold") + gap
    ImageDraw.Draw(img).line([(x, baseline - size * 0.78), (x, baseline + size * 0.08)], fill=rgba(mix(ink, WHITE, 0.55)), width=2)
    draw_rich(img, x + 2 + gap, baseline, sub, round(size * 0.9), mix(INK_SOFT, accent, 0.25))


def meta_line(spec):
    if spec["slug"] == "site":
        return f"{spec.get('calendarCount', len(spec['highlights']))} 份日历 · {spec['eventCount']} 个纪念日"
    count = spec["eventCount"]
    one_off = spec.get("oneOffCount", 0)
    if one_off == count and one_off > 0:
        return f"{count} 个事件 · 均为一次性"
    if one_off > 0:
        return f"{count} 个事件 · 含 {one_off} 个一次性"
    return f"{count} 个纪念日 · 每年自动循环"


# ---------- the poster ----------

def poster(spec):
    W, H = 1080, 1440
    accent = hex_rgb(spec["accent"])
    category = spec.get("categoryId", "site")
    img = background(W, H, spec["colors"])
    scatter_motifs(img, category, [
        (70, 150, 20), (1010, 120, 16), (140, 250, 11), (960, 238, 24), (40, 600, 14),
        (1046, 700, 18), (36, 1020, 18), (1046, 1120, 12), (520, 1412, 10), (990, 1400, 14),
    ], accent)

    brand(img, W / 2, 72, accent, 30)

    box = (56, 232, W - 56, H - 48)
    card(img, box, 52)
    left, right = box[0] + 64, box[2] - 64
    inner = right - left
    cx = W / 2

    # Mascot peeking over the card's top edge, the calendar emoji as a sticker.
    mascots = spec.get("mascots", {})
    mascot_svg = mascots.get(spec.get("mascot")) or next(iter(mascots.values()), None)
    m_size = 214
    mx, my = cx - m_size / 2 - 40, box[1] - 118
    if mascot_svg:
        with_shadow(img, svg_image(mascot_svg, m_size), (mx, my), blur=12, offset=(0, 10), alpha=60)
    emoji = emoji_image(spec["emoji"].replace("\ufe0f", ""), 76)
    if emoji is not None:
        tag = sticker(emoji, border=8, angle=-12)
        with_shadow(img, tag, (mx - tag.width * 0.5, my + m_size - tag.height * 1.0), blur=8, offset=(0, 6), alpha=55)
    speech_bubble(img, mx + m_size - 6, my + 58, spec.get("mascotLine", ""), 30, accent, tail="left")

    # Title, meta and description
    y = box[1] + 92
    title_size = 66
    while rich_width(spec["title"], title_size, "bold") > inner and title_size > 54:
        title_size -= 2
    title_lines = wrap(spec["title"], title_size, inner, 2, "bold")
    for line in title_lines:
        y += round(title_size * 1.28)
        draw_centered(img, cx, y, line, title_size, INK, "bold")

    y += 30
    tag_text = spec["category"]
    meta = meta_line(spec)
    tag_size, meta_size = 26, 28
    tag_w = rich_width(tag_text, tag_size, "bold") + 36
    meta_w = rich_width(meta, meta_size)
    start = cx - (tag_w + 18 + meta_w) / 2
    _, tag_h = pill(img, start, y, tag_text, tag_size, rgba(mix(accent, WHITE, 0.84)), mix(accent, INK, 0.45), pad_x=18)
    draw_rich(img, start + tag_w + 18, y + tag_h / 2 + meta_size * 0.36, meta, meta_size, INK_SOFT)
    y += tag_h

    rows = spec["highlights"][: 6 if spec["slug"] == "site" else 5]
    footer_h = 236
    footer_top = box[3] - 30 - footer_h
    desc_size = 29
    desc_lines = wrap(spec["description"], desc_size, inner - 30, 2)
    # Leave the rows at least 76px each; drop to one description line if needed.
    fixed = 14 + 30 + 56 + 22 + 20
    if y + fixed + len(desc_lines) * 46 + len(rows) * 76 > footer_top:
        desc_lines = desc_lines[:1]
        if len(wrap(spec["description"], desc_size, inner - 30, 2)) > 1:
            desc_lines = [fit_line(spec["description"], desc_size, inner - 30)]
    y += 14
    for line in desc_lines:
        y += 46
        draw_centered(img, cx, y, line, desc_size, INK_MUTED)

    y += 30
    perforation(img, left, right, y, accent)
    y += 56
    heading = "收录的日历" if spec["slug"] == "site" else "精选纪念日"
    hx = left
    spark = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    motif_sparkle(ImageDraw.Draw(spark), 20, 20, 17, rgba(accent))
    img.alpha_composite(spark, (hx - 4, round(y - 32)))
    draw_rich(img, hx + 42, y, heading, 32, mix(accent, INK, 0.25), "bold")
    y += 22

    # Highlight rows
    avail = footer_top - 20 - y
    row_h = min(100, avail / max(1, len(rows)))
    tile = round(min(74, row_h - 14))
    for item in rows:
        top = y + (row_h - tile) / 2
        if spec["slug"] == "site" and item.get("mascot") in mascots:
            item_accent = hex_rgb(item.get("accent", spec["accent"]))
            disc = Image.new("RGBA", img.size, (0, 0, 0, 0))
            ImageDraw.Draw(disc).ellipse([left, top, left + tile, top + tile], fill=rgba(mix(item_accent, WHITE, 0.8)), outline=rgba(mix(item_accent, WHITE, 0.45)), width=3)
            img.alpha_composite(disc)
            img.alpha_composite(svg_image(mascots[item["mascot"]], tile - 8), (round(left + 4), round(top + 2)))
            text_x = left + tile + 26
            lead, name = split_lead_emoji(item["summary"])
            count = item["date"]
            cw = rich_width(count, 26, "bold") + 36
            draw_rich(img, text_x, top + tile / 2 + 13, fit_line(name, 36, right - text_x - cw - 20, "bold"), 36, INK, "bold")
            pill(img, right - cw, top + tile / 2 - 23, count, 26, rgba(mix(item_accent, WHITE, 0.82)), mix(item_accent, INK, 0.45), pad_x=18)
        else:
            date_tile(img, left, top, tile, item["date"], accent)
            lead, name = split_lead_emoji(item["summary"])
            text_x = left + tile + 30
            if lead:
                glyph = emoji_image(lead, 44)
                if glyph is not None:
                    img.alpha_composite(glyph, (round(text_x + (48 - glyph.width) / 2), round(top + tile / 2 - glyph.height / 2)))
                text_x += 64
            draw_rich(img, text_x, top + tile / 2 + 13, fit_line(name, 36, right - text_x), 36, INK)
        y += row_h

    # Footer panel with the QR code
    panel = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(panel).rounded_rectangle([box[0] + 30, footer_top, box[2] - 30, box[3] - 30], 36, fill=rgba(mix(accent, WHITE, 0.88)))
    img.alpha_composite(panel)
    qr_size = 184
    qx, qy = right - 2 - qr_size, footer_top + (footer_h - 30 - qr_size) / 2 + 12
    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle([qx - 12, qy - 12, qx + qr_size + 12, qy + qr_size + 12], 24, fill=WHITE + (255,))
    img.alpha_composite(plate)
    img.alpha_composite(qr_with_logo(spec["url"], qr_size, LOGO_SVG), (round(qx), round(qy)))
    tx = left + 4
    draw_rich(img, tx, footer_top + 70, "长按识别，一键订阅", 40, INK, "bold")
    draw_rich(img, tx, footer_top + 118, "iPhone · 安卓 · 华为日历", 26, INK_SOFT)
    draw_rich(img, tx, footer_top + 156, "Google · Outlook 都能用", 26, INK_SOFT)
    draw_rich(img, tx, footer_top + 200, fit_line(spec["displayUrl"], 23, qx - 40 - tx), 23, mix(INK_MUTED, accent, 0.45))
    return img.convert("RGB")


# ---------- the link preview ----------

def og_image(spec):
    W, H = 1200, 630
    accent = hex_rgb(spec["accent"])
    img = background(W, H, spec["colors"])
    scatter_motifs(img, spec.get("categoryId", "site"), [(24, 24, 12), (1176, 40, 14), (30, 600, 12), (1170, 600, 16)], accent)
    box = (36, 36, W - 36, H - 36)
    card(img, box, 42)

    # Left: mascot on a tinted disc, emoji sticker on its shoulder
    cx, cy, r = box[0] + 178, H / 2 + 6, 136
    disc = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgba(mix(accent, WHITE, 0.8)))
    img.alpha_composite(disc)
    mascots = spec.get("mascots", {})
    mascot_svg = mascots.get(spec.get("mascot")) or next(iter(mascots.values()), None)
    if mascot_svg:
        with_shadow(img, svg_image(mascot_svg, 236), (cx - 118, cy - 128), blur=10, offset=(0, 8), alpha=55)
    emoji = emoji_image(spec["emoji"].replace("\ufe0f", ""), 70)
    if emoji is not None:
        tag = sticker(emoji, border=7, angle=10)
        with_shadow(img, tag, (cx + r - tag.width * 0.7, cy - r - tag.height * 0.15), blur=6, offset=(0, 5), alpha=50)

    left, right = box[0] + 370, box[2] - 56
    y = box[1] + 74
    logo = svg_image(LOGO_SVG, 40)
    img.alpha_composite(logo, (left, round(y - 34)))
    draw_rich(img, left + 52, y, "ICS Calendar Shelf · 可订阅主题日历", 24, mix(INK_SOFT, accent, 0.3), "bold")
    y += 30
    size = 56
    while rich_width(spec["title"], size, "bold") > right - left and size > 46:
        size -= 2
    for line in wrap(spec["title"], size, right - left, 2, "bold"):
        y += round(size * 1.3)
        draw_rich(img, left, y, line, size, INK, "bold")
    y += 18
    _, h = pill(img, left, y, meta_line(spec), 26, rgba(mix(accent, WHITE, 0.84)), mix(accent, INK, 0.45), pad_x=20)
    y += h + 20
    rows = spec["highlights"][:3]
    for item in rows:
        lead, name = split_lead_emoji(item["summary"])
        y += 50
        if spec["slug"] == "site" and item.get("mascot") in mascots:
            img.alpha_composite(svg_image(mascots[item["mascot"]], 40), (left, round(y - 32)))
            x = left + 52
            label = f"{name}  ·  {item['date']}"
        else:
            w, _ = pill(img, left, y - 33, item["date"], 22, rgba(accent), WHITE, pad_x=14)
            x = left + w + 16
            label = f"{lead} {name}".strip()
        draw_rich(img, x, y, fit_line(label, 30, right - x), 30, INK_SOFT)
    footer = f"{spec['displayUrl']} · 一键订阅进手机日历"
    draw_rich(img, left, box[3] - 40, fit_line(footer, 22, right - left), 22, INK_MUTED)
    return img.convert("RGB")


def main():
    if sys.argv[1:] not in ([], ["--one-off-only"], ["--stale"]):
        sys.exit("Usage: render-share-images.py [--one-off-only | --stale]")
    mode = sys.argv[1] if sys.argv[1:] else ""
    specs = json.loads(subprocess.run(["node", str(ROOT / "scripts" / "share.mjs")], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if mode else {}
    for spec in specs:
        if mode == "--one-off-only" and not spec.get("oneOffCount"):
            continue
        # The deploy redraws only what no longer matches its calendar.
        if mode == "--stale" and manifest.get(spec["slug"]) == spec["hash"]:
            continue
        poster(spec).save(OUT / f"{spec['slug']}.jpg", quality=88, optimize=True, progressive=True)
        og_image(spec).save(OUT / f"{spec['slug']}-og.jpg", quality=86, optimize=True, progressive=True)
        manifest[spec["slug"]] = spec["hash"]
        print(f"rendered {spec['slug']}")
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
