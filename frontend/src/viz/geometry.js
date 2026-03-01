/**
 * Interpolate position along a line from (x1,y1) to (x2,y2).
 * progress in [0, 1].
 */
export function lerp(x1, y1, x2, y2, progress) {
  return {
    x: x1 + (x2 - x1) * progress,
    y: y1 + (y2 - y1) * progress,
  };
}

/** Max perpendicular offset in pixels for path variance (peak at progress 0.5). */
const PATH_VARIANCE_PX = 18;
const LANE_OFFSET_Y = 12;

/**
 * Like lerp but add a perpendicular offset for variance and an optional lane offset.
 * pathOffset in [-1, 1] (e.g. random per request). Offset is 0 at start/end, peak at progress 0.5.
 * status: 'outbound' = lane slightly higher, 'return' = lane slightly lower.
 */
export function lerpWithVariance(x1, y1, x2, y2, progress, pathOffset = 0, status = null) {
  const base = lerp(x1, y1, x2, y2, progress);
  let x = base.x;
  let y = base.y;
  if (pathOffset !== 0) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const perpX = -dy / len;
    const perpY = dx / len;
    const curve = Math.sin(progress * Math.PI);
    const offset = pathOffset * PATH_VARIANCE_PX * curve;
    x += perpX * offset;
    y += perpY * offset;
  }
  if (status === 'outbound') {
    y -= LANE_OFFSET_Y;
  } else if (status === 'return') {
    y += LANE_OFFSET_Y;
  }
  return { x, y };
}
