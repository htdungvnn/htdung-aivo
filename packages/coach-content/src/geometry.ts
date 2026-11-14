/**
 * The geometry of a pose.
 *
 * Every measurement of the realtime coach comes from here. The functions are
 * pure and deterministic: the same landmarks always produce the same angle,
 * so a repetition can be replayed in a test and always counts the same.
 */

/** A point in the normalized image space of a pose. */
export type Point = {
  x: number;
  y: number;
  z?: number;
};

/**
 * Calculate the angle ABC, in degrees.
 *
 * The angle is 0 when the two vectors have no length: a degenerate pose must
 * never produce a NaN that silently poisons the state machine.
 */
export function calculateAngle(a: Point, b: Point, c: Point): number {
  const vectorBA = { x: a.x - b.x, y: a.y - b.y };
  const vectorBC = { x: c.x - b.x, y: c.y - b.y };

  const dot = vectorBA.x * vectorBC.x + vectorBA.y * vectorBC.y;
  const magnitudeBA = Math.sqrt(vectorBA.x ** 2 + vectorBA.y ** 2);
  const magnitudeBC = Math.sqrt(vectorBC.x ** 2 + vectorBC.y ** 2);

  const denominator = magnitudeBA * magnitudeBC;

  if (denominator === 0) {
    return 0;
  }

  const cosine = Math.max(-1, Math.min(1, dot / denominator));

  return Math.acos(cosine) * (180 / Math.PI);
}

/** The distance between two points. */
export function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/** The middle point between two points. */
export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * The signed tilt of a segment, in degrees.
 *
 * A positive value means the segment leans to the right. The tilt is measured
 * against the vertical, so a perfectly upright body has a tilt of 0. The
 * vertical distance is used as is, so the direction of the segment does not
 * change the result: the hip-to-shoulder segment and the shoulder-to-hip
 * segment have the same tilt.
 */
export function tiltFromVertical(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = Math.abs(b.y - a.y);

  if (dx === 0 && dy === 0) {
    return 0;
  }

  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

/**
 * The signed horizontal offset of a point relative to another one, in the same
 * unit as the input.
 *
 * The sign tells whether the point is on the right of the axis, when the axis
 * is read from its start to its end. The magnitude is normalized by the
 * length of the axis, so the value does not depend on how far the user stands
 * from the camera.
 */
export function normalizedLateralOffset(
  point: Point,
  reference: Point,
  axisStart: Point,
  axisEnd: Point,
): number {
  const axisLength = distance(axisStart, axisEnd);

  if (axisLength === 0) {
    return 0;
  }

  const axisX = (axisEnd.x - axisStart.x) / axisLength;
  const axisY = (axisEnd.y - axisStart.y) / axisLength;

  // The perpendicular of the axis, pointing to the right of it.
  const perpendicularX = axisY;
  const perpendicularY = -axisX;

  const dx = point.x - reference.x;
  const dy = point.y - reference.y;

  return (dx * perpendicularX + dy * perpendicularY) / axisLength;
}
