#!/usr/bin/env python3
"""
Regenerate the AIVO app assets from the brand mark.

The source is `docs/features/aivo-logo.png`. It is a transparent canvas that
holds the mark (the green glyph, top left), the wordmark and a second lockup
at the bottom. Only the mark is used for the app assets, so it is cropped out
by its alpha channel and recolored for each target.

The script has no third-party dependency: it decodes and encodes PNG by
itself, so it runs anywhere Python 3 runs.

Usage:

    python3 scripts/generate-brand-assets.py
"""

import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SOURCE = os.path.join(ROOT, "docs", "features", "aivo-logo.png")
MOBILE_IMAGES = os.path.join(ROOT, "apps", "mobile", "assets", "images")
WEB_APP = os.path.join(ROOT, "apps", "web", "app")

NAVY = (0x0A, 0x1F, 0x36)
GREEN = (0x05, 0x87, 0x4B)
MINT = (0x5C, 0xE5, 0xA4)
WHITE = (0xFF, 0xFF, 0xFF)

# The mark lives in the top left of the source canvas. The bound stops the
# crop before the wordmark and the lower lockup.
MARK_REGION = (0, 180, 420, 560)

# The source carries a faint alpha noise across the whole canvas.
ALPHA_THRESHOLD = 32


def green_coverage(red, green, blue, opacity):
    """
    The coverage of a source pixel for the green mark.

    The source already carries the green of the mark in its color channels
    and the coverage of the shape in its alpha channel, so a green pixel
    keeps its alpha and every other pixel drops out. The faint alpha noise
    of the source is below the threshold.
    """
    if opacity < ALPHA_THRESHOLD:
        return 0

    if green <= red + 25 or green <= blue + 15:
        return 0

    return opacity


# ---------------------------------------------------------------------------
# PNG decoding and encoding
# ---------------------------------------------------------------------------


def read_png(path):
    """Return (width, height, rgba bytes) for an 8-bit PNG."""
    with open(path, "rb") as handle:
        data = handle.read()

    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"{path} is not a PNG")

    position = 8
    width = height = None
    color_type = None
    compressed = bytearray()

    while position < len(data):
        length = struct.unpack(">I", data[position : position + 4])[0]
        kind = data[position + 4 : position + 8]
        chunk = data[position + 8 : position + 8 + length]
        position += 12 + length

        if kind == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(
                ">IIBBBBB", chunk
            )

            if bit_depth != 8:
                raise ValueError("only 8-bit PNG files are supported")
            if interlace != 0:
                raise ValueError("interlaced PNG files are not supported")

        elif kind == b"IDAT":
            compressed.extend(chunk)

        elif kind == b"IEND":
            break

    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[color_type]
    raw = zlib.decompress(bytes(compressed))
    stride = width * channels

    pixels = bytearray(width * height * 4)
    previous = bytearray(stride)
    offset = 0

    for row in range(height):
        filter_type = raw[offset]
        offset += 1
        line = bytearray(raw[offset : offset + stride])
        offset += stride

        if filter_type == 1:
            for index in range(channels, stride):
                line[index] = (line[index] + line[index - channels]) & 0xFF
        elif filter_type == 2:
            for index in range(stride):
                line[index] = (line[index] + previous[index]) & 0xFF
        elif filter_type == 3:
            for index in range(stride):
                left = line[index - channels] if index >= channels else 0
                line[index] = (line[index] + ((left + previous[index]) >> 1)) & 0xFF
        elif filter_type == 4:
            for index in range(stride):
                left = line[index - channels] if index >= channels else 0
                up = previous[index]
                up_left = previous[index - channels] if index >= channels else 0

                estimate = left + up - up_left
                pa = abs(estimate - left)
                pb = abs(estimate - up)
                pc = abs(estimate - up_left)

                if pa <= pb and pa <= pc:
                    predictor = left
                elif pb <= pc:
                    predictor = up
                else:
                    predictor = up_left

                line[index] = (line[index] + predictor) & 0xFF

        previous = line

        for column in range(width):
            base = column * channels
            target = (row * width + column) * 4

            if color_type == 6:
                pixels[target : target + 4] = line[base : base + 4]
            elif color_type == 2:
                pixels[target : target + 3] = line[base : base + 3]
                pixels[target + 3] = 255
            elif color_type == 0:
                value = line[base]
                pixels[target : target + 3] = bytes((value, value, value))
                pixels[target + 3] = 255
            elif color_type == 4:
                value = line[base]
                pixels[target : target + 3] = bytes((value, value, value))
                pixels[target + 3] = line[base + 1]
            else:
                raise ValueError("the palette color type is not supported")

    return width, height, pixels


def write_png(path, width, height, pixels):
    """Write 8-bit RGBA pixels as a PNG."""
    raw = bytearray()

    for row in range(height):
        raw.append(0)
        raw.extend(pixels[row * width * 4 : (row + 1) * width * 4])

    def chunk(kind, payload):
        return (
            struct.pack(">I", len(payload))
            + kind
            + payload
            + struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF)
        )

    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)

    with open(path, "wb") as handle:
        handle.write(b"\x89PNG\r\n\x1a\n")
        handle.write(chunk(b"IHDR", header))
        handle.write(chunk(b"IDAT", zlib.compress(bytes(raw), 9)))
        handle.write(chunk(b"IEND", b""))


# ---------------------------------------------------------------------------
# The mark
# ---------------------------------------------------------------------------


def crop_mark(pixels, width, height, region):
    """
    Crop the mark and return (alpha rows, mark width, mark height).

    The source carries a faint alpha noise across the whole canvas, and the
    region also holds the start of the navy wordmark. Only the green shape
    belongs to the mark, so the coverage follows the green channel.
    """
    left, top, right, bottom = region

    alpha = bytearray((right - left) * (bottom - top))

    for row in range(top, bottom):
        for column in range(left, right):
            index = (row * width + column) * 4
            coverage = green_coverage(
                pixels[index], pixels[index + 1], pixels[index + 2], pixels[index + 3]
            )

            alpha[(row - top) * (right - left) + (column - left)] = coverage

    return alpha, right - left, bottom - top


def trim(alpha, width, height):
    """Return the tight bounding box of the opaque pixels."""
    min_x, min_y, max_x, max_y = width, height, -1, -1

    for y in range(height):
        row = y * width

        for x in range(width):
            if alpha[row + x]:
                min_x = min(min_x, x)
                min_y = min(min_y, y)
                max_x = max(max_x, x)
                max_y = max(max_y, y)

    if max_x < 0:
        raise ValueError("the mark region is empty")

    return min_x, min_y, max_x, max_y


def draw_mark(canvas, canvas_width, alpha, alpha_width, alpha_height, box, color):
    """
    Draw the mark into a canvas.

    `box` is (left, top, width, height) in canvas pixels. The mark keeps its
    proportion and is centered inside the box. The source alpha is averaged
    over the area each target pixel covers, which keeps the edges clean when
    the mark is scaled down.
    """
    left, top, box_width, box_height = box

    scale = min(box_width / alpha_width, box_height / alpha_height)
    draw_width = max(1, int(round(alpha_width * scale)))
    draw_height = max(1, int(round(alpha_height * scale)))
    origin_x = left + (box_width - draw_width) // 2
    origin_y = top + (box_height - draw_height) // 2

    samples = 4

    for y in range(draw_height):
        source_y0 = y * alpha_height / draw_height
        source_y1 = (y + 1) * alpha_height / draw_height

        for x in range(draw_width):
            source_x0 = x * alpha_width / draw_width
            source_x1 = (x + 1) * alpha_width / draw_width

            total = 0
            count = 0

            for step_y in range(samples):
                source_y = source_y0 + (step_y + 0.5) * (source_y1 - source_y0) / samples
                row = int(source_y) * alpha_width

                for step_x in range(samples):
                    source_x = source_x0 + (
                        step_x + 0.5
                    ) * (source_x1 - source_x0) / samples
                    total += alpha[row + int(source_x)]
                    count += 1

            coverage = total / count / 255

            if coverage <= 0:
                continue

            index = ((origin_y + y) * canvas_width + (origin_x + x)) * 4

            # The edge of the mark is anti-aliased. On a transparent canvas
            # the coverage becomes the alpha of the pixel. On an opaque
            # canvas the mark is blended into the background, so the icon
            # keeps its solid background.
            if canvas[index + 3] == 0:
                canvas[index : index + 3] = bytes(color)
                canvas[index + 3] = int(round(coverage * 255))

                continue

            for channel in range(3):
                background_value = canvas[index + channel]
                canvas[index + channel] = int(
                    round(color[channel] * coverage + background_value * (1 - coverage)),
                )


def solid_canvas(size, color):
    canvas = bytearray(size * size * 4)
    pixel = bytes(color) + b"\xff"

    for index in range(size * size):
        canvas[index * 4 : index * 4 + 4] = pixel

    return canvas


# ---------------------------------------------------------------------------
# The assets
# ---------------------------------------------------------------------------


def build():
    width, height, pixels = read_png(SOURCE)
    print(f"source: {width}x{height}")

    alpha, alpha_width, alpha_height = crop_mark(pixels, width, height, MARK_REGION)
    min_x, min_y, max_x, max_y = trim(alpha, alpha_width, alpha_height)
    print(f"mark bounds: x {min_x}..{max_x}, y {min_y}..{max_y}")

    trimmed_width = max_x - min_x + 1
    trimmed_height = max_y - min_y + 1

    trimmed = bytearray(trimmed_width * trimmed_height)

    for y in range(trimmed_height):
        source = (min_y + y) * alpha_width + min_x
        trimmed[y * trimmed_width : (y + 1) * trimmed_width] = alpha[
            source : source + trimmed_width
        ]

    def render(size, ratio, color, background):
        canvas = solid_canvas(size, background) if background else bytearray(size * size * 4)
        box = int(size * ratio)

        draw_mark(
            canvas,
            size,
            trimmed,
            trimmed_width,
            trimmed_height,
            ((size - box) // 2, (size - box) // 2, box, box),
            color,
        )

        return canvas

    # The app icon: the mark on the navy field, full bleed.
    icon = render(1024, 0.56, GREEN, NAVY)
    write_png(os.path.join(MOBILE_IMAGES, "icon.png"), 1024, 1024, icon)
    print("wrote mobile icon.png")

    # The splash icon: the mark alone. The splash screen paints the navy.
    splash = render(512, 0.78, GREEN, None)
    write_png(os.path.join(MOBILE_IMAGES, "splash-icon.png"), 512, 512, splash)
    print("wrote mobile splash-icon.png")

    # The Android adaptive icon. The foreground keeps the mark inside the
    # safe zone so no launcher mask can clip it.
    foreground = render(1024, 0.48, GREEN, None)
    write_png(
        os.path.join(MOBILE_IMAGES, "android-icon-foreground.png"), 1024, 1024, foreground
    )
    print("wrote mobile android-icon-foreground.png")

    background = solid_canvas(1024, NAVY)
    write_png(
        os.path.join(MOBILE_IMAGES, "android-icon-background.png"), 1024, 1024, background
    )
    print("wrote mobile android-icon-background.png")

    monochrome = render(1024, 0.48, WHITE, None)
    write_png(
        os.path.join(MOBILE_IMAGES, "android-icon-monochrome.png"), 1024, 1024, monochrome
    )
    print("wrote mobile android-icon-monochrome.png")

    # The web favicon of the mobile web target.
    favicon = render(48, 0.72, GREEN, NAVY)
    write_png(os.path.join(MOBILE_IMAGES, "favicon.png"), 48, 48, favicon)
    print("wrote mobile favicon.png")

    # The icons of the web app.
    web_icon = render(512, 0.56, GREEN, NAVY)
    write_png(os.path.join(WEB_APP, "icon.png"), 512, 512, web_icon)
    print("wrote web icon.png")

    apple_icon = render(180, 0.6, GREEN, NAVY)
    write_png(os.path.join(WEB_APP, "apple-icon.png"), 180, 180, apple_icon)
    print("wrote web apple-icon.png")

    # The iOS icon variants. The system asks for a light, a dark and a
    # tinted variant, so the mark has to survive every one of them.
    ios_dark = render(1024, 0.56, GREEN, NAVY)
    write_png(os.path.join(MOBILE_IMAGES, "ios-icon-dark.png"), 1024, 1024, ios_dark)
    print("wrote mobile ios-icon-dark.png")

    ios_light = render(1024, 0.56, GREEN, WHITE)
    write_png(os.path.join(MOBILE_IMAGES, "ios-icon-light.png"), 1024, 1024, ios_light)
    print("wrote mobile ios-icon-light.png")

    ios_tinted = render(1024, 0.56, (0x33, 0x33, 0x33), WHITE)
    write_png(os.path.join(MOBILE_IMAGES, "ios-icon-tinted.png"), 1024, 1024, ios_tinted)
    print("wrote mobile ios-icon-tinted.png")

    # The standalone marks of the in-app splash and the home screen.
    mark_width = 512
    mark_height = int(round(mark_width * trimmed_height / trimmed_width))

    for name, color in (("brand-mark.png", GREEN), ("brand-mark-mint.png", MINT)):
        canvas = bytearray(mark_width * mark_height * 4)

        draw_mark(
            canvas,
            mark_width,
            trimmed,
            trimmed_width,
            trimmed_height,
            (0, 0, mark_width, mark_height),
            color,
        )
        write_png(os.path.join(MOBILE_IMAGES, name), mark_width, mark_height, canvas)
        print(f"wrote mobile {name}")


if __name__ == "__main__":
    build()
