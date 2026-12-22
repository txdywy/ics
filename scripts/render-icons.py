#!/usr/bin/env python3
"""Draws the PNG app icons from favicon.svg (needs only Pillow).

  python3 scripts/render-icons.py

Android wants PNG icons to offer "install", and iPhone ignores SVG icons on
the home screen. The parser covers just the shapes favicon.svg uses.
"""
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SCALE = 4  # drawn larger, then shrunk for smooth edges
NS = '{http://www.w3.org/2000/svg}'


def bezier(p0, p1, p2, p3, steps=40):
    for i in range(1, steps + 1):
        t = i / steps
        yield tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
                    for a, b, c, d in zip(p0, p1, p2, p3))


def subpaths(data):
    tokens = re.findall(r'[A-Za-z]|-?\d*\.?\d+', data)
    paths, points, pos, command, i = [], [], (0.0, 0.0), '', 0

    def take(n):
        nonlocal i
        values = [float(v) for v in tokens[i:i + n]]
        i += n
        return values

    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
            if command in 'Zz':
                paths.append((points, True))
                pos, points = points[0], []
                continue
        ox, oy = pos if command.islower() else (0.0, 0.0)
        kind = command.upper()
        if kind == 'M':
            if points:
                paths.append((points, False))
            x, y = take(2)
            pos = (x + ox, y + oy)
            points = [pos]
        elif kind in 'HV':
            value = take(1)[0]
            pos = (value + ox, pos[1]) if kind == 'H' else (pos[0], value + oy)
            points.append(pos)
        elif kind == 'L':
            x, y = take(2)
            pos = (x + ox, y + oy)
            points.append(pos)
        elif kind == 'C':
            v = take(6)
            controls = [(v[k] + ox, v[k + 1] + oy) for k in (0, 2, 4)]
            points.extend(bezier(pos, *controls))
            pos = controls[-1]
        else:
            sys.exit(f'favicon.svg 用了不支持的路径指令 {command}')
    if points:
        paths.append((points, False))
    return paths


def stroke(draw, points, closed, width, color):
    line = points + points[:1] if closed else points
    for a, b in zip(line, line[1:]):
        draw.line([a, b], fill=color, width=round(width))
    for x, y in line:  # round joins and caps
        draw.ellipse([x - width / 2, y - width / 2, x + width / 2, y + width / 2], fill=color)


def render(size, inset=0.0, square=False):
    """inset shrinks the artwork (maskable icons are cropped to a circle)."""
    big = size * SCALE
    unit = big * (1 - 2 * inset) / 64
    offset = big * inset
    place = lambda points: [(x * unit + offset, y * unit + offset) for x, y in points]
    root = ET.parse(ROOT / 'favicon.svg').getroot()
    background = root.find(f'{NS}rect').get('fill')
    image = Image.new('RGBA', (big, big), background if square else (0, 0, 0, 0))
    for element in root:
        layer = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        draw = ImageDraw.Draw(layer)
        fill = element.get('fill')
        color = element.get('stroke')
        width = float(element.get('stroke-width', 0)) * unit
        if element.tag == f'{NS}rect':
            if square:
                continue
            draw.rounded_rectangle([0, 0, big - 1, big - 1], float(element.get('rx')) * unit, fill=fill)
        elif element.tag == f'{NS}circle':
            cx, cy, r = (float(element.get(name)) for name in ('cx', 'cy', 'r'))
            draw.ellipse([*place([(cx - r, cy - r)])[0], *place([(cx + r, cy + r)])[0]], fill=fill)
        else:
            for points, closed in subpaths(element.get('d')):
                points = place(points)
                if fill != 'none' and closed:
                    draw.polygon(points, fill=fill)
                if color:
                    stroke(draw, points, closed, width, color)
        opacity = float(element.get('opacity', 1))
        if opacity < 1:
            layer.putalpha(layer.getchannel('A').point(lambda a: round(a * opacity)))
        image.alpha_composite(layer)
    return image.resize((size, size), Image.LANCZOS)


def main():
    out = ROOT / 'assets' / 'icons'
    out.mkdir(parents=True, exist_ok=True)
    # iOS rounds the corners itself and turns transparency black.
    render(180, square=True).convert('RGB').save(out / 'apple-touch-icon.png', optimize=True)
    render(192).save(out / 'icon-192.png', optimize=True)
    render(512).save(out / 'icon-512.png', optimize=True)
    render(512, inset=0.12, square=True).convert('RGB').save(out / 'icon-maskable-512.png', optimize=True)


if __name__ == '__main__':
    main()
