/**
 * The rasterizer of the AIVO mark.
 *
 * The app icon, the splash icon and the favicons are raster assets, but they
 * must show the very same shape as the interface. So they are rendered from
 * the shared geometry of the mark, never hand-drawn and never cropped out of
 * a bitmap.
 *
 * The renderer has no third-party dependency. It reads the path of the mark
 * as a set of loops and fills it with the scanline algorithm, so the counter
 * of the letterform stays a counter. Every pixel row is sampled several
 * times, so the edges of the shape are anti-aliased.
 *
 * The module imports nothing, so the generator scripts can load it with the
 * Node type stripper.
 */

/**
 * The number of samples every pixel row is covered by.
 *
 * The coverage of a pixel is the share of its samples that fall inside the
 * shape, so the edges of the mark are smooth instead of stepped.
 */
const SAMPLES = 4;

/**
 * A point of the outline of the mark.
 */
type Point = { x: number; y: number };

/**
 * Read a path as a list of loops of points.
 *
 * The path holds only the move, the line and the close commands. Every close
 * command ends a loop, so the outline of the shape and the counter of the
 * letterform come back as two loops.
 *
 * @param path The path of the mark.
 */
export function readLoops(path: string): Point[][] {
  const commands = path.match(/[MLZ][^MLZ]*/gi) ?? [];

  const loops: Point[][] = [];
  let loop: Point[] = [];

  for (const command of commands) {
    const kind = command[0]?.toUpperCase();

    if (kind === "Z") {
      if (loop.length > 0) {
        loops.push(loop);
      }

      loop = [];

      continue;
    }

    const numbers = command.slice(1).match(/-?\d*\.?\d+/g)?.map(Number) ?? [];

    for (let index = 0; index + 1 < numbers.length; index += 2) {
      loop.push({ x: numbers[index] ?? 0, y: numbers[index + 1] ?? 0 });
    }
  }

  if (loop.length > 0) {
    loops.push(loop);
  }

  return loops;
}

/**
 * The options of a render.
 */
export type MarkRenderOptions = {
  /** The path of the mark, in the space of its view box. */
  path: string;
  /** The view box of the mark, as `[width, height]`. */
  viewBox: [number, number];
  /** The size of the image, in pixels. */
  size: number;
  /** The share of the image the mark covers, from 0 to 1. */
  ratio: number;
  /** The color of the mark, as `[red, green, blue]`. */
  color: [number, number, number];
  /** The color behind the mark, or `null` for a transparent image. */
  background: [number, number, number] | null;
};

/**
 * Render a mark.
 *
 * The mark is scaled to the share of the image the caller asks for and
 * centered inside it, so the mark never touches the edge of the icon.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderMark({
  path,
  viewBox,
  size,
  ratio,
  color,
  background,
}: MarkRenderOptions): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);

  const [viewWidth, viewHeight] = viewBox;

  const scale = (size * ratio) / viewWidth;

  // The mark is centered, so the center of the view box lands on the center
  // of the image.
  const offsetX = (size - viewWidth * scale) / 2;
  const offsetY = (size - viewHeight * scale) / 2;

  const loops = readLoops(path).map((loop) =>
    loop.map((point) => ({
      x: point.x * scale + offsetX,
      y: point.y * scale + offsetY,
    })),
  );

  // The edges of every loop, as the pairs of their ends.
  const edges: { from: Point; to: Point }[] = [];

  for (const loop of loops) {
    for (let index = 0; index < loop.length; index += 1) {
      const from = loop[index];
      const to = loop[(index + 1) % loop.length];

      if (!from || !to) {
        continue;
      }

      edges.push({ from, to });
    }
  }

  // The coverage of every pixel of the row, filled by the scanlines.
  const coverage = new Float32Array(size);

  for (let y = 0; y < size; y += 1) {
    coverage.fill(0);

    for (let sample = 0; sample < SAMPLES; sample += 1) {
      const scanY = y + (sample + 0.5) / SAMPLES;

      // The crossings of the scanline with the edges of the shape.
      const crossings: number[] = [];

      for (const edge of edges) {
        const { from, to } = edge;

        // A horizontal edge never crosses the scanline.
        if (from.y === to.y) {
          continue;
        }

        const top = Math.min(from.y, to.y);
        const bottom = Math.max(from.y, to.y);

        if (scanY < top || scanY >= bottom) {
          continue;
        }

        const t = (scanY - from.y) / (to.y - from.y);

        crossings.push(from.x + t * (to.x - from.x));
      }

      crossings.sort((a, b) => a - b);

      // The even-odd rule: the shape is filled between every second
      // crossing, so the counter of the letterform stays empty.
      for (let index = 0; index + 1 < crossings.length; index += 2) {
        const start = crossings[index] ?? 0;
        const end = crossings[index + 1] ?? 0;

        if (end <= start) {
          continue;
        }

        const first = Math.max(0, Math.floor(start));
        const last = Math.min(size - 1, Math.ceil(end) - 1);

        for (let x = first; x <= last; x += 1) {
          // The share of the pixel that the span covers.
          const left = Math.max(start, x);
          const right = Math.min(end, x + 1);

          if (right <= left) {
            continue;
          }

          coverage[x] = (coverage[x] ?? 0) + (right - left) / SAMPLES;
        }
      }
    }

    for (let x = 0; x < size; x += 1) {
      const alpha = Math.max(0, Math.min(1, coverage[x] ?? 0));

      const index = (y * size + x) * 4;

      if (background) {
        // The mark is blended into the background, so the icon keeps its
        // solid field.
        for (let channel = 0; channel < 3; channel += 1) {
          pixels[index + channel] = Math.round(
            (color[channel] ?? 0) * alpha +
              (background[channel] ?? 0) * (1 - alpha),
          );
        }

        pixels[index + 3] = 255;

        continue;
      }

      // On a transparent canvas the coverage becomes the alpha of the pixel.
      pixels[index] = color[0] ?? 0;
      pixels[index + 1] = color[1] ?? 0;
      pixels[index + 2] = color[2] ?? 0;
      pixels[index + 3] = Math.round(alpha * 255);
    }
  }

  return pixels;
}
