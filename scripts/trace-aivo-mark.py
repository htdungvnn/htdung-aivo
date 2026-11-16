#!/usr/bin/env python3
"""
Trace the AIVO master logo into a vector path.

The master file `docs/features/aivo-logo.png` holds the green letterform of
the logo on a transparent canvas. This script traces the outline of that
letterform with the Moore-neighbor boundary tracing and simplifies the
result into a path in the `18 x 18` space of the view box of the mark.

The letterform has a counter, so the trace returns two loops: the outer
outline and the hole. The path is filled with the even-odd rule, so the hole
stays a hole.

    Usage:

        python3 scripts/trace-aivo-mark.py
"""
import json
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "docs", "features", "aivo-logo.png")
OUTPUT = os.path.join(ROOT, "packages", "theme", "src", ".mark-geometry.json")

# The view box of the mark.
VIEW = 18.0

# The threshold of the contour.
THRESHOLD = 128

# The eight neighbors of a pixel, in the order the boundary tracing walks
# them: clockwise, starting at the one to the left of the pixel above.
NEIGHBORS = [
    (-1, 0),
    (-1, -1),
    (0, -1),
    (1, -1),
    (1, 0),
    (1, 1),
    (0, 1),
    (-1, 1),
]


def load_mask(image):
    """Return the mask of the green letterform and its bounding box."""
    width, height = image.size
    pixels = image.load()

    mask = [[False] * width for _ in range(height)]

    for y in range(height):
        for x in range(width):
            red, green, blue, alpha = pixels[x, y]

            if alpha < 40:
                continue

            if green <= red + 25 or green <= blue + 15:
                continue

            mask[y][x] = True

    return mask


def find_band(mask, width, height):
    """Return the bounding box of the letterform.

    The master file holds the letterform and the tagline in the same green,
    so only the first band of green belongs to the letterform.
    """
    rows = [y for y in range(height) if any(mask[y])]

    if not rows:
        return 0, 0, -1, -1

    band = [rows[0]]
    previous = rows[0]

    for y in rows[1:]:
        if y > previous + 8:
            break

        band.append(y)
        previous = y

    min_x, max_x = width, -1

    for y in band:
        for x in range(width):
            if not mask[y][x]:
                continue

            min_x = min(min_x, x)
            max_x = max(max_x, x)

    return min_x, band[0], max_x, band[-1]


def trace(mask, width, height, start):
    """Trace one loop of the boundary of the letterform."""
    loop = []

    current = start
    previous = (start[0] - 1, start[1])

    while True:
        loop.append(current)

        # The neighbor the walk comes from, as an index of the ring.
        index = NEIGHBORS.index((previous[0] - current[0], previous[1] - current[1]))

        # The walk turns clockwise until it finds a foreground pixel.
        found = False

        for step in range(1, len(NEIGHBORS) + 1):
            candidate = NEIGHBORS[(index + step) % len(NEIGHBORS)]
            point = (current[0] + candidate[0], current[1] + candidate[1])

            if 0 <= point[0] < width and 0 <= point[1] < height and mask[point[1]][point[0]]:
                previous = current
                current = point

                found = True

                break

        if not found:
            break

        # The trace is closed when it walks onto the pixel it started on.
        if current == start and len(loop) > 2:
            break

    return loop


def find_starts(mask, width, height, min_x, min_y, max_x, max_y):
    """Return the start pixels of every loop of the boundary.

    Only the band of the letterform is walked, so the tagline of the master
    file never joins the trace.
    """
    starts = []
    visited = set()

    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            if not mask[y][x]:
                continue

            # A start pixel is a foreground pixel with a background pixel
            # above it, so the top of the shape is found.
            if y > 0 and mask[y - 1][x]:
                continue

            if (x, y) in visited:
                continue

            loop = trace(mask, width, height, (x, y))

            if len(loop) < 8:
                continue

            visited.update(loop)
            starts.append(loop)

    return starts


def simplify(points, tolerance):
    """Drop the points of a loop that lie on a straight line."""
    if len(points) < 3:
        return points

    kept = []

    for index in range(len(points)):
        previous = points[index - 1]
        current = points[index]
        following = points[(index + 1) % len(points)]

        area = abs(
            (current[0] - previous[0]) * (following[1] - previous[1])
            - (current[1] - previous[1]) * (following[0] - previous[0])
        )

        length = max(
            1.0,
            ((following[0] - previous[0]) ** 2 + (following[1] - previous[1]) ** 2)
            ** 0.5,
        )

        if area / length > tolerance:
            kept.append(current)

    return kept if len(kept) >= 3 else points


def to_view(points, min_x, min_y, max_x, max_y):
    """Map the points of a loop into the view box of the mark."""
    width = max_x - min_x + 1
    height = max_y - min_y + 1

    # The letterform is scaled to the biggest side of the view box and
    # centered, so it keeps its proportion.
    scale = VIEW / max(width, height)

    offset_x = (VIEW - width * scale) / 2
    offset_y = (VIEW - height * scale) / 2

    return [
        [
            round((x - min_x) * scale + offset_x, 3),
            round((y - min_y) * scale + offset_y, 3),
        ]
        for x, y in points
    ]


def main():
    if not os.path.exists(SOURCE):
        print(f"the master file is missing: {SOURCE}", file=sys.stderr)

        return 1

    image = Image.open(SOURCE).convert("RGBA")
    mask = load_mask(image)
    width, height = image.size

    min_x, min_y, max_x, max_y = find_band(mask, width, height)

    print(f"letterform: x {min_x}..{max_x}, y {min_y}..{max_y}")

    loops = find_starts(mask, width, height, min_x, min_y, max_x, max_y)

    if not loops:
        print("the contour is empty", file=sys.stderr)

        return 1

    # The outer outline is the longest loop, the counter is the shorter one.
    loops.sort(key=len, reverse=True)

    view = []

    for loop in loops[:2]:
        outline = simplify(loop, 0.4)

        print(f"loop: {len(loop)} points, {len(outline)} after the simplification")

        view.append(to_view(outline, min_x, min_y, max_x, max_y))

    with open(OUTPUT, "w") as handle:
        json.dump(view, handle, indent=2)
        handle.write("\n")

    print(f"wrote {OUTPUT}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
