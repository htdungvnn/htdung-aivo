#!/usr/bin/env python3
"""
Turn the AIVO brand mark into the Apple Icon Composer source of the app.

Apple Icon Composer builds the icon of the app on the device, so the source
lives in `apps/mobile/ios/mobile/expo.icon/`. The folder holds:

- `icon.json`: the layers of the icon, their fill and their position.
- `Assets/<name>.svg`: a vector layer.

The mark of AIVO is a filled shape, so it is written as a vector layer in
the `60 x 60` space of the view box of the mark, scaled and centered on the
canvas of the icon. The background is the deep green field of the brand.

    Usage:

        python3 scripts/build-ios-icon.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEOMETRY = os.path.join(ROOT, "packages", "theme", "src", "mark.ts")
TARGET = os.path.join(ROOT, "apps", "mobile", "ios", "mobile", "expo.icon")
ASSETS = os.path.join(TARGET, "Assets")

# The name of the vector layer of the mark.
MARK_LAYER = "aivo-mark"

# The deep green of the field of the brand, the `forest-900` token.
#
# The icon composer wants the color as an `srgb` component list, not as a
# hex string.
FOREST_900 = "srgb:0.01961,0.07451,0.05098,1.00000"

# The green of the mark, the `mint-500` token of the landing palette.
GREEN = "#10B981"

# The canvas of the icon composer, in points.
CANVAS = 1024

# The share of the canvas the mark covers.
RATIO = 0.62

# The size of the view box of the mark.
VIEW_BOX = 60


def read_path():
    """Read the path of the mark from the geometry module."""
    with open(GEOMETRY) as handle:
        source = handle.read()

    match = re.search(
        r"export const AIVO_MARK_PATH =\s*\"([^\"]+)\";",
        source,
    )

    if not match:
        raise SystemExit("the geometry module holds no path of the mark")

    return match.group(1)


def to_svg(path):
    """Return the vector layer of the mark, as an SVG document."""
    size = CANVAS * RATIO
    offset = (CANVAS - size) / 2

    return f"""<svg width="{CANVAS}" height="{CANVAS}" viewBox="0 0 {CANVAS} {CANVAS}" fill="none" xmlns="http://www.w3.org/2000/svg">
<g transform="translate({offset:.4f} {offset:.4f}) scale({size / VIEW_BOX:.4f})">
<path d="{path}" fill="{GREEN}"/>
</g>
</svg>
"""


def main():
    path = read_path()

    os.makedirs(ASSETS, exist_ok=True)

    # The vector layer of the mark.
    layer = os.path.join(ASSETS, f"{MARK_LAYER}.svg")

    with open(layer, "w") as handle:
        handle.write(to_svg(path))

    # The definition of the icon: the mark over the field of the brand.
    #
    # The composer expects the fill as a gradient, the position of every
    # layer and the shadow and the translucency of every group.
    definition = {
        "fill": {"automatic-gradient": FOREST_900},
        "groups": [
            {
                "layers": [
                    {
                        "image-name": f"{MARK_LAYER}.svg",
                        "name": MARK_LAYER,
                        "position": {"scale": 1, "translation-in-points": [0, 0]},
                    },
                ],
                "shadow": {"kind": "neutral", "opacity": 0.5},
                "translucency": {"enabled": True, "value": 0.5},
            },
        ],
        "supported-platforms": {"circles": ["watchOS"], "squares": "shared"},
    }

    with open(os.path.join(TARGET, "icon.json"), "w") as handle:
        json.dump(definition, handle, indent=2)
        handle.write("\n")

    print(f"wrote {layer}")
    print(f"wrote {os.path.join(TARGET, 'icon.json')}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
