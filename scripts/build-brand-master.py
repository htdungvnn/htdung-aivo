#!/usr/bin/env python3
"""
Build the master file of the AIVO logo from the shared geometry.

The master file `docs/features/branding/aivo-logo.png` holds the badge of the
brand with the mark inside it, the wordmark and the tagline, on a transparent
canvas. It is the reference image of the brand: every other asset is
rasterized from the same geometry, so the master file and the assets can
never drift apart.

The script draws the badge and the mark with the rasterizer of
`packages/theme`, and the wordmark and the tagline with the brand typeface of
the Mobile app.

    Usage:

        python3 scripts/build-brand-master.py
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(ROOT, "docs", "features", "branding", "aivo-logo.png")

# The size of the master file, in pixels.
SIZE = 1024

# The typeface of the brand.
FONT = os.path.join(ROOT, "apps", "mobile", "assets", "fonts", "PlusJakartaSans.ttf")

# The size of the canvas of the badge, in pixels.
BADGE = 360

# The size of the wordmark, in pixels.
WORDMARK = 168

# The size of the tagline, in pixels.
TAGLINE = 34

# The margin around the lockup, in pixels.
MARGIN = 110


def render_badge():
    """Render the badge of the brand and return the path of its file."""
    script = os.path.join(ROOT, "scripts", "render-brand-badge.mjs")

    result = subprocess.run(
        ["node", script, str(BADGE)],
        capture_output=True,
        text=True,
        check=True,
    )

    return result.stdout.strip()


def main():
    from PIL import Image, ImageDraw, ImageFont

    badge_path = render_badge()

    badge = Image.open(badge_path).convert("RGBA")
    os.remove(badge_path)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))

    # The badge sits on the left of the lockup.
    canvas.alpha_composite(badge, (MARGIN, (SIZE - BADGE) // 2))

    draw = ImageDraw.Draw(canvas)

    # The wordmark: the name of the brand, in the brand typeface.
    wordmark_font = ImageFont.truetype(FONT, WORDMARK)
    wordmark_font.set_variation_by_name("ExtraBold")

    wordmark = "AIVO"
    text_x = MARGIN + BADGE + 70
    text_y = SIZE // 2 - WORDMARK // 2 - 40

    draw.text(
        (text_x, text_y),
        wordmark,
        font=wordmark_font,
        fill=(255, 255, 255, 255),
    )

    # The tagline sits under the wordmark, smaller than anything else.
    tagline_font = ImageFont.truetype(FONT, TAGLINE)
    tagline_font.set_variation_by_name("SemiBold")

    draw.text(
        (text_x + 4, text_y + WORDMARK + 26),
        "HEALTH INTELLIGENCE",
        font=tagline_font,
        fill=(110, 231, 183, 255),
    )

    canvas.save(TARGET)

    print(f"wrote {TARGET}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
