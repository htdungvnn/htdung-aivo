/**
 * The rasterizer of the AIVO marks.
 *
 * The app icon, the splash icon and the favicons are raster assets, but they
 * must show the very same shape as the interface. So they are rendered from
 * the shared geometry of the marks, never hand-drawn and never cropped out of
 * a bitmap.
 *
 * The renderer has no third-party dependency. It reads a path as a set of
 * loops and fills it with the scanline algorithm, so the counter of a
 * shape stays a shape. Every pixel row is sampled several times, so
 * the edges of the shape are anti-aliased.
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
 * The number of segments a curve is flattened into.
 *
 * A curve is a continuous arc, but the scanline algorithm works on straight
 * edges. Sixteen segments are enough for the shapes of the brand: the error
 * stays far below the size of a pixel at every size the platform asks for.
 */
const CURVE_SEGMENTS = 16;

/**
 * The control point of a cubic curve that touches the end of the curve.
 *
 * The constant is the geometric approximation of a quarter of a circle with
 * cubic curves, so a rounded corner stays a rounded corner.
 */
const ARC_K = 0.5522847498307936;

/**
 * A point of the outline of a shape.
 */
export type Point = { x: number; y: number };

/**
 * A color, as its red, green, blue and alpha channels.
 *
 * The alpha channel is the opacity of the color, from 0 to 1.
 */
export type Rgba = [number, number, number, number];

/**
 * A command of a path, as its letter and its arguments.
 */
type PathCommand = {
  kind: string;
  args: number[];
};

/**
 * Read a path as a list of commands.
 *
 * The path holds the move, the line, the curve and the close commands. The
 * letter of a command says what it does and the numbers that follow are its
 * arguments.
 *
 * @param path The path of the shape.
 */
function readCommands(path: string): PathCommand[] {
  const tokens = path.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];

  const commands: PathCommand[] = [];

  let current: PathCommand | null = null;

  for (const token of tokens) {
    if (/^[a-zA-Z]$/.test(token)) {
      current = { kind: token, args: [] };
      commands.push(current);

      continue;
    }

    if (!current) {
      continue;
    }

    current.args.push(Number(token));
  }

  return commands;
}

/**
 * A cubic curve of a path.
 */
type Cubic = {
  from: Point;
  control1: Point;
  control2: Point;
  to: Point;
};

/**
 * A quadratic curve of a path.
 */
type Quadratic = {
  from: Point;
  control: Point;
  to: Point;
};

/**
 * Flatten a cubic curve into a list of points.
 */
function flattenCubic({ from, control1, control2, to }: Cubic): Point[] {
  const points: Point[] = [];

  for (let step = 1; step <= CURVE_SEGMENTS; step += 1) {
    const t = step / CURVE_SEGMENTS;
    const inverse = 1 - t;

    points.push({
      x:
        inverse ** 3 * from.x +
        3 * inverse ** 2 * t * control1.x +
        3 * inverse * t ** 2 * control2.x +
        t ** 3 * to.x,
      y:
        inverse ** 3 * from.y +
        3 * inverse ** 2 * t * control1.y +
        3 * inverse * t ** 2 * control2.y +
        t ** 3 * to.y,
    });
  }

  return points;
}

/**
 * Flatten a quadratic curve into a list of points.
 */
function flattenQuadratic({ from, control, to }: Quadratic): Point[] {
  const points: Point[] = [];

  for (let step = 1; step <= CURVE_SEGMENTS; step += 1) {
    const t = step / CURVE_SEGMENTS;
    const inverse = 1 - t;

    points.push({
      x: inverse ** 2 * from.x + 2 * inverse * t * control.x + t ** 2 * to.x,
      y: inverse ** 2 * from.y + 2 * inverse * t * control.y + t ** 2 * to.y,
    });
  }

  return points;
}

/**
 * Read a path as a list of loops of points.
 *
 * The path holds the move, the line, the curve and the close commands. Every
 * close command ends a loop, so the outline of the shape and the counter of
 * the shape come back as two loops.
 *
 * The curves are flattened into straight segments, so the loops can be filled
 * with the scanline algorithm.
 *
 * @param path The path of the shape.
 */
export function readLoops(path: string): Point[][] {
  const commands = readCommands(path);

  const loops: Point[][] = [];

  let loop: Point[] = [];

  let cursor: Point = { x: 0, y: 0 };
  let start: Point = { x: 0, y: 0 };

  /**
   * The control point of the last curve, for the smooth commands.
   */
  let lastControl: Point | null = null;

  /**
   * End the current loop and keep it.
   */
  const closeLoop = () => {
    if (loop.length > 0) {
      loops.push(loop);
    }

    loop = [];
  };

  /**
   * Add points to the current loop.
   */
  const add = (...points: Point[]) => {
    loop.push(...points);
  };

  for (const command of commands) {
    const kind = command.kind;
    const upper = kind.toUpperCase();
    const relative = kind !== upper;
    const args = command.args;

    /**
     * The current position of the pen, relative to the origin of the command.
     */
    const at = (x: number, y: number): Point =>
      relative ? { x: cursor.x + x, y: cursor.y + y } : { x, y };

    if (upper === "Z") {
      closeLoop();

      cursor = start;
      lastControl = null;

      continue;
    }

    if (upper === "M") {
      for (let index = 0; index + 1 < args.length; index += 2) {
        const point = at(args[index] ?? 0, args[index + 1] ?? 0);

        // The first pair of a move opens a new loop. Every other pair of
        // the same move is a line, as the format defines them.
        if (index === 0) {
          closeLoop();
          start = point;
          lastControl = null;
        }

        cursor = point;

        add(point);
      }

      continue;
    }

    if (upper === "L") {
      for (let index = 0; index + 1 < args.length; index += 2) {
        cursor = at(args[index] ?? 0, args[index + 1] ?? 0);
        add(cursor);
      }

      lastControl = null;

      continue;
    }

    if (upper === "H") {
      for (const value of args) {
        cursor = { x: relative ? cursor.x + value : value, y: cursor.y };
        add(cursor);
      }

      lastControl = null;

      continue;
    }

    if (upper === "V") {
      for (const value of args) {
        cursor = { x: cursor.x, y: relative ? cursor.y + value : value };
        add(cursor);
      }

      lastControl = null;

      continue;
    }

    if (upper === "C") {
      for (let index = 0; index + 5 < args.length; index += 6) {
        const control1 = at(args[index] ?? 0, args[index + 1] ?? 0);
        const control2 = at(args[index + 2] ?? 0, args[index + 3] ?? 0);
        const to = at(args[index + 4] ?? 0, args[index + 5] ?? 0);

        add(
          ...flattenCubic({
            from: cursor,
            control1,
            control2,
            to,
          }),
        );

        cursor = to;
        lastControl = control2;
      }

      continue;
    }

    if (upper === "S") {
      for (let index = 0; index + 3 < args.length; index += 4) {
        const control1 = lastControl
          ? {
              x: 2 * cursor.x - lastControl.x,
              y: 2 * cursor.y - lastControl.y,
            }
          : cursor;

        const control2 = at(args[index] ?? 0, args[index + 1] ?? 0);
        const to = at(args[index + 2] ?? 0, args[index + 3] ?? 0);

        add(
          ...flattenCubic({
            from: cursor,
            control1,
            control2,
            to,
          }),
        );

        cursor = to;
        lastControl = control2;
      }

      continue;
    }

    if (upper === "Q") {
      for (let index = 0; index + 3 < args.length; index += 4) {
        const control = at(args[index] ?? 0, args[index + 1] ?? 0);
        const to = at(args[index + 2] ?? 0, args[index + 3] ?? 0);

        add(...flattenQuadratic({ from: cursor, control, to }));

        cursor = to;
        lastControl = control;
      }

      continue;
    }

    if (upper === "T") {
      for (let index = 0; index + 1 < args.length; index += 2) {
        const control = lastControl
          ? {
              x: 2 * cursor.x - lastControl.x,
              y: 2 * cursor.y - lastControl.y,
            }
          : cursor;

        const to = at(args[index] ?? 0, args[index + 1] ?? 0);

        add(...flattenQuadratic({ from: cursor, control, to }));

        cursor = to;
        lastControl = control;
      }

      continue;
    }
  }

  closeLoop();

  return loops;
}

/**
 * The box of the space of a shape.
 *
 * It is either the size of the space, as `[width, height]`, or the full box
 * of the space, as `[x, y, width, height]`. The full box carries an origin,
 * so a renderer can draw the shape in a tight crop of a larger space.
 */
export type ViewBox =
  | [number, number]
  | [number, number, number, number];

/**
 * Scale a list of loops into the pixel space of an image.
 *
 * @param loops The loops of the shape.
 * @param viewBox The box of the space of the shape.
 * @param size The size of the image, in pixels.
 * @param ratio The share of the image the shape covers, from 0 to 1.
 */
export function scaleLoops(
  loops: Point[][],
  viewBox: ViewBox,
  size: number,
  ratio: number,
): Point[][] {
  const [originX, originY, viewWidth, viewHeight] =
    viewBox.length === 4
      ? viewBox
      : [0, 0, viewBox[0] ?? 0, viewBox[1] ?? 0];

  const scale = (size * ratio) / viewWidth;

  // The shape is centered, so the center of the view box lands on the center
  // of the image.
  const offsetX = (size - viewWidth * scale) / 2;
  const offsetY = (size - viewHeight * scale) / 2;

  return loops.map((loop) =>
    loop.map((point) => ({
      x: (point.x - originX) * scale + offsetX,
      y: (point.y - originY) * scale + offsetY,
    })),
  );
}

/**
 * The coverage of every pixel of an image, for one shape.
 *
 * The coverage of a pixel is the share of the shape that covers it, from 0 to
 * 1. The shape is filled with the even-odd rule, so a counter stays a
 * counter.
 *
 * @param loops The loops of the shape, in the pixel space of the image.
 * @param size The size of the image, in pixels.
 */
export function rasterizeLoops(
  loops: Point[][],
  size: number,
): Float32Array {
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

  // The coverage of every pixel of the image.
  const coverage = new Float32Array(size * size);

  // The coverage of every pixel of the row, filled by the scanlines.
  const row = new Float32Array(size);

  for (let y = 0; y < size; y += 1) {
    row.fill(0);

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
      // crossing, so the counter of a shape stays empty.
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

          row[x] = (row[x] ?? 0) + (right - left) / SAMPLES;
        }
      }
    }

    for (let x = 0; x < size; x += 1) {
      const alpha = Math.max(0, Math.min(1, row[x] ?? 0));

      coverage[y * size + x] = alpha;
    }
  }

  return coverage;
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

  const loops = scaleLoops(readLoops(path), viewBox, size, ratio);
  const coverage = rasterizeLoops(loops, size);

  for (let index = 0; index < coverage.length; index += 1) {
    const alpha = coverage[index] ?? 0;
    const pixel = index * 4;

    if (background) {
      // The mark is blended into the background, so the icon keeps its
      // solid field.
      for (let channel = 0; channel < 3; channel += 1) {
        pixels[pixel + channel] = Math.round(
          (color[channel] ?? 0) * alpha +
            (background[channel] ?? 0) * (1 - alpha),
        );
      }

      pixels[pixel + 3] = 255;

      continue;
    }

    // On a transparent canvas the coverage becomes the alpha of the pixel.
    pixels[pixel] = color[0] ?? 0;
    pixels[pixel + 1] = color[1] ?? 0;
    pixels[pixel + 2] = color[2] ?? 0;
    pixels[pixel + 3] = Math.round(alpha * 255);
  }

  return pixels;
}

/**
 * A layer of a render: a shape and the color it is painted with.
 */
export type RenderLayer = {
  /**
   * The loops of the shape, in the pixel space of the image.
   */
  loops: Point[][];

  /**
   * The color of the layer.
   *
   * A function receives the position of the pixel, so a layer can carry a
   * gradient.
   */
  color: Rgba | ((x: number, y: number) => Rgba);

};

/**
 * The options of a layered render.
 */
export type LayeredRenderOptions = {
  /** The layers of the render, from the back to the front. */
  layers: RenderLayer[];
  /** The size of the image, in pixels. */
  size: number;
  /** The color behind the layers, or `null` for a transparent image. */
  background: [number, number, number] | null;
};

/**
 * Render several shapes on top of each other.
 *
 * The layers are painted from the back to the front, so a layer can cover
 * another one. The color of a layer can be transparent, so a shape can also
 * be cut out of the shape below it.
 *
 * @param options The options of the render.
 * @returns The pixels of the image, as RGBA bytes.
 */
export function renderLayers({
  layers,
  size,
  background,
}: LayeredRenderOptions): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);

  if (background) {
    for (let index = 0; index < size * size; index += 1) {
      const pixel = index * 4;

      pixels[pixel] = background[0] ?? 0;
      pixels[pixel + 1] = background[1] ?? 0;
      pixels[pixel + 2] = background[2] ?? 0;
      pixels[pixel + 3] = 255;
    }
  }

  for (const layer of layers) {
    const coverage = rasterizeLoops(layer.loops, size);

    for (let index = 0; index < coverage.length; index += 1) {
      const alpha = coverage[index] ?? 0;

      if (alpha <= 0) {
        continue;
      }

      const x = index % size;
      const y = Math.floor(index / size);

      const color =
        typeof layer.color === "function" ? layer.color(x, y) : layer.color;

      const pixel = index * 4;

      const opacity = (color[3] ?? 1) * alpha;

      const currentAlpha = (pixels[pixel + 3] ?? 0) / 255;

      const nextAlpha = opacity + currentAlpha * (1 - opacity);

      if (nextAlpha <= 0) {
        continue;
      }

      for (let channel = 0; channel < 3; channel += 1) {
        const source = (color[channel] ?? 0) * opacity;
        const target = (pixels[pixel + channel] ?? 0) * currentAlpha * (1 - opacity);

        pixels[pixel + channel] = Math.round(
          (source + target) / nextAlpha,
        );
      }

      pixels[pixel + 3] = Math.round(nextAlpha * 255);
    }
  }

  return pixels;
}

/**
 * Build the path of a rounded rectangle.
 *
 * The corners are drawn with cubic curves, so the shape is a true rounded
 * rectangle and not a polygon that only looks like one.
 *
 * @param width The width of the rectangle.
 * @param height The height of the rectangle.
 * @param radius The radius of the corners.
 */
export function roundedRectPath(
  width: number,
  height: number,
  radius: number,
): string {
  const limit = Math.min(width, height) / 2;
  const corner = Math.min(radius, limit);

  const control = corner * ARC_K;

  return [
    `M ${corner} 0`,
    `L ${width - corner} 0`,
    `C ${width - corner + control} 0 ${width} ${corner - control} ${width} ${corner}`,
    `L ${width} ${height - corner}`,
    `C ${width} ${height - corner + control} ${width - corner + control} ${height} ${width - corner} ${height}`,
    `L ${corner} ${height}`,
    `C ${corner - control} ${height} 0 ${height - corner + control} 0 ${height - corner}`,
    `L 0 ${corner}`,
    `C 0 ${corner - control} ${corner - control} 0 ${corner} 0`,
    "Z",
  ].join(" ");
}
