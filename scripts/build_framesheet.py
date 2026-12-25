#!/usr/bin/env python3
"""Combine multiple PNG stills into a single labelled contact sheet (framesheet.png).

Usage examples:
  python3 scripts/build_framesheet.py out/review_geometric_bg --out out/review_geometric_bg/framesheet.png
  python3 scripts/build_framesheet.py a.png b.png c.png d.png --cols 2 --rows 2 --out framesheet.png
"""

from __future__ import annotations

import argparse
import math
import re
import sys
from pathlib import Path
from typing import List, Tuple

from PIL import Image, ImageDraw, ImageFont

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}
FRAME_RE = re.compile(r"(?:^|[_-])f(\d+)(?:$|[_.-])", re.IGNORECASE)

FONT_CANDIDATES = (
    "/System/Library/Fonts/Menlo.ttc",
    "/System/Library/Fonts/SFNSMono.ttf",
    "/System/Library/Fonts/Supplemental/Courier New Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
)


def parse_hex_color(value: str) -> Tuple[int, int, int]:
    cleaned = value.strip().lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(ch * 2 for ch in cleaned)
    if len(cleaned) != 6:
        raise ValueError(f"Invalid hex color: {value!r}")
    return tuple(int(cleaned[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def collect_images(inputs: List[str], exclude_path: Path | None) -> List[Path]:
    found: List[Path] = []
    exclude_resolved = exclude_path.resolve() if exclude_path else None

    for raw in inputs:
        p = Path(raw)
        if p.is_dir():
            children = sorted(
                child
                for child in p.iterdir()
                if child.is_file() and child.suffix.lower() in IMAGE_EXTS
            )
            for child in children:
                if exclude_resolved and child.resolve() == exclude_resolved:
                    continue
                if child.name.lower() == "framesheet.png":
                    continue
                found.append(child)
        elif p.is_file():
            if exclude_resolved and p.resolve() == exclude_resolved:
                continue
            found.append(p)
        else:
            print(f"[warn] Path not found, skipping: {p}", file=sys.stderr)

    # Deduplicate preserving order
    unique: List[Path] = []
    seen = set()
    for p in found:
        rp = p.resolve()
        if rp not in seen:
            seen.add(rp)
            unique.append(p)
    return unique


def auto_grid(count: int, cols: int | None, rows: int | None) -> Tuple[int, int]:
    if cols and rows:
        return cols, rows
    if cols:
        return cols, math.ceil(count / cols)
    if rows:
        return math.ceil(count / rows), rows

    # Clean contact-sheet presets matching common review counts
    if count <= 1:
        return 1, 1
    if count == 2:
        return 2, 1
    if count <= 4:
        return 2, 2
    if count <= 6:
        return 3, 2
    if count <= 8:
        return 4, 2
    if count <= 9:
        return 3, 3
    if count <= 12:
        return 4, 3
    cols_calc = math.ceil(math.sqrt(count))
    return cols_calc, math.ceil(count / cols_calc)


def format_label(path: Path, index: int) -> str:
    stem = path.stem
    match = FRAME_RE.search(path.name)
    if match:
        frame_num = int(match.group(1))
        return f"F{frame_num:03d} | {stem}"
    return f"#{index + 1:02d} | {stem}"


def fit_image(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    src_w, src_h = img.size
    if src_w == 0 or src_h == 0:
        return img
    scale = min(target_w / src_w, target_h / src_h)
    new_w = max(1, int(round(src_w * scale)))
    new_h = max(1, int(round(src_h * scale)))
    return img.resize((new_w, new_h), Image.Resampling.LANCZOS)


def build_framesheet(
    image_paths: List[Path],
    output_path: Path,
    cols: int | None = None,
    rows: int | None = None,
    cell_width: int = 640,
    cell_height: int = 360,
    gap: int = 16,
    padding: int = 24,
    bg_hex: str = "#070708",
    border_hex: str = "#2A2E37",
    border_width: int = 1,
    font_size: int = 14,
) -> Path:
    if not image_paths:
        raise ValueError("No input images found to build framesheet.")

    grid_cols, grid_rows = auto_grid(len(image_paths), cols, rows)
    bg_rgb = parse_hex_color(bg_hex)
    border_rgb = parse_hex_color(border_hex)
    cell_bg_rgb = (12, 13, 16)

    sheet_w = padding * 2 + grid_cols * cell_width + max(0, grid_cols - 1) * gap
    sheet_h = padding * 2 + grid_rows * cell_height + max(0, grid_rows - 1) * gap

    sheet = Image.new("RGBA", (sheet_w, sheet_h), (*bg_rgb, 255))
    draw = ImageDraw.Draw(sheet, "RGBA")
    font = load_font(font_size)

    for idx, img_path in enumerate(image_paths):
        r = idx // grid_cols
        c = idx % grid_cols
        if r >= grid_rows:
            break

        x0 = padding + c * (cell_width + gap)
        y0 = padding + r * (cell_height + gap)
        x1 = x0 + cell_width - 1
        y1 = y0 + cell_height - 1

        # Cell interior background
        draw.rectangle([x0, y0, x1, y1], fill=(*cell_bg_rgb, 255))

        with Image.open(img_path) as raw_img:
            rgba_img = raw_img.convert("RGBA")
            fitted = fit_image(rgba_img, cell_width - border_width * 2, cell_height - border_width * 2)
            ox = x0 + (cell_width - fitted.width) // 2
            oy = y0 + (cell_height - fitted.height) // 2
            sheet.alpha_composite(fitted, dest=(ox, oy))

        # Thin border on top so edge gaps/clipping are visible
        if border_width > 0:
            draw.rectangle(
                [x0, y0, x1, y1],
                outline=(*border_rgb, 255),
                width=border_width,
            )

        # Corner label badge
        label = format_label(img_path, idx)
        bbox = draw.textbbox((0, 0), label, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        pad_x, pad_y = 8, 4
        lx0 = x0 + 8
        ly0 = y0 + 8
        lx1 = lx0 + tw + pad_x * 2
        ly1 = ly0 + th + pad_y * 2

        draw.rounded_rectangle(
            [lx0, ly0, lx1, ly1],
            radius=4,
            fill=(7, 7, 8, 210),
            outline=(0, 229, 255, 110),
            width=1,
        )
        draw.text(
            (lx0 + pad_x, ly0 + pad_y - bbox[1]),
            label,
            font=font,
            fill=(240, 244, 248, 255),
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(output_path, format="PNG", optimize=True)
    return output_path


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Build a single labelled framesheet.png contact sheet from PNG stills."
    )
    parser.add_argument(
        "inputs",
        nargs="+",
        help="Directory containing stills, or explicit list of image file paths.",
    )
    parser.add_argument(
        "--out",
        default="framesheet.png",
        help="Output PNG path (default: framesheet.png).",
    )
    parser.add_argument("--cols", type=int, default=None, help="Grid column count.")
    parser.add_argument("--rows", type=int, default=None, help="Grid row count.")
    parser.add_argument("--cell-width", type=int, default=640, help="Cell width in px.")
    parser.add_argument("--cell-height", type=int, default=360, help="Cell height in px.")
    parser.add_argument("--gap", type=int, default=16, help="Gap between cells in px.")
    parser.add_argument("--padding", type=int, default=24, help="Outer sheet padding in px.")
    parser.add_argument("--bg", default="#070708", help="Background hex color (default: #070708).")
    parser.add_argument(
        "--border-color", default="#2A2E37", help="Cell border hex color (default: #2A2E37)."
    )
    parser.add_argument("--border-width", type=int, default=1, help="Cell border width in px.")
    parser.add_argument("--font-size", type=int, default=14, help="Label font size in px.")

    args = parser.parse_args(argv)
    out_path = Path(args.out)
    images = collect_images(args.inputs, exclude_path=out_path)

    if not images:
        print("Error: no matching image files found.", file=sys.stderr)
        return 1

    grid_cols, grid_rows = auto_grid(len(images), args.cols, args.rows)
    saved = build_framesheet(
        image_paths=images,
        output_path=out_path,
        cols=grid_cols,
        rows=grid_rows,
        cell_width=args.cell_width,
        cell_height=args.cell_height,
        gap=args.gap,
        padding=args.padding,
        bg_hex=args.bg,
        border_hex=args.border_color,
        border_width=args.border_width,
        font_size=args.font_size,
    )
    print(f"Wrote {saved} ({len(images)} stills, grid {grid_cols}x{grid_rows})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
