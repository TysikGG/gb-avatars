/**
 * 2D Avatar Silhouette Contours & SVG Path Analytical Sampler
 *
 * Provides analytical mathematical curves (superellipses, polar metaballs,
 * rounded polygons, and smooth Bezier splines) for all 26 avatar geometries.
 */

import { sparklePath, STAR6_PATH } from './paths.js';

export const CANONICAL_CENTER = 114.2705; // Canonical center coordinate B in 228.541 coordinate space
const TAU = Math.PI * 2;
const SVG_VIEW_SPAN = 228.44;

export type Point2D = [number, number];

export interface SilhouetteSpans {
  top: number;
  bottom: number;
  spanAt: (y: number) => [number, number];
  outerAt: (y: number) => [number, number];
}

export interface AnalyzedPath {
  path: string;
  ring: Point2D[];
  top: number;
  bottom: number;
  spanAt: (y: number) => [number, number];
  beltRadius: number;
}

/**
 * Rounds a number to 2 decimal places for clean SVG output
 */
export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Clamps value between min and max
 */
export function clampNum(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

/**
 * SVG Path Builder helper class for constructing clean path strings
 */
export class SvgPathBuilder {
  private d = '';

  move(x: number, y: number): this {
    this.d += `M${round2(x)} ${round2(y)}`;
    return this;
  }

  line(x: number, y: number): this {
    this.d += `L${round2(x)} ${round2(y)}`;
    return this;
  }

  curve(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): this {
    this.d += `C${round2(cp1x)} ${round2(cp1y)} ${round2(cp2x)} ${round2(cp2y)} ${round2(x)} ${round2(y)}`;
    return this;
  }

  corner(prev: Point2D, curr: Point2D, next: Point2D, radius: number): this {
    const dir = (p1: Point2D, p0: Point2D): [number, number] => {
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy) || 1;
      return [dx / len, dy / len];
    };

    const dIn = dir(prev, curr);
    const dOut = dir(next, curr);

    const start: Point2D = [curr[0] + dIn[0] * radius, curr[1] + dIn[1] * radius];
    const end: Point2D = [curr[0] + dOut[0] * radius, curr[1] + dOut[1] * radius];

    if (this.d) {
      this.line(start[0], start[1]);
    } else {
      this.move(start[0], start[1]);
    }

    this.d += `Q${round2(curr[0])} ${round2(curr[1])} ${round2(end[0])} ${round2(end[1])}`;
    return this;
  }

  arc(cx: number, cy: number, rx: number, ry: number, startAngle: number, endAngle: number): this {
    const segments = Math.max(1, Math.ceil(Math.abs(endAngle - startAngle) / (Math.PI / 2)));
    const step = (endAngle - startAngle) / segments;
    const k = (4 / 3) * Math.tan(step / 4);
    let cur = startAngle;

    for (let i = 0; i < segments; i++) {
      const next = cur + step;
      const p0: Point2D = [cx + rx * Math.cos(cur), cy + ry * Math.sin(cur)];
      const p1: Point2D = [cx + rx * Math.cos(next), cy + ry * Math.sin(next)];

      this.curve(
        p0[0] - k * rx * Math.sin(cur),
        p0[1] + k * ry * Math.cos(cur),
        p1[0] + k * rx * Math.sin(next),
        p1[1] - k * ry * Math.cos(next),
        p1[0],
        p1[1]
      );
      cur = next;
    }
    return this;
  }

  close(): string {
    return this.d + 'Z';
  }
}

/**
 * Converts a sequence of 2D points into a closed Catmull-Rom cubic Bezier path
 */
export function catmullRomToBezier(points: Point2D[]): string {
  const len = points.length;
  let d = `M${round2(points[0][0])} ${round2(points[0][1])}`;

  for (let i = 0; i < len; i++) {
    const pPrev = points[(i - 1 + len) % len];
    const pCurr = points[i];
    const pNext = points[(i + 1) % len];
    const pNext2 = points[(i + 2) % len];

    const cp1x = pCurr[0] + (pNext[0] - pPrev[0]) / 6;
    const cp1y = pCurr[1] + (pNext[1] - pPrev[1]) / 6;
    const cp2x = pNext[0] - (pNext2[0] - pCurr[0]) / 6;
    const cp2y = pNext[1] - (pNext2[1] - pCurr[1]) / 6;

    d += `C${round2(cp1x)} ${round2(cp1y)} ${round2(cp2x)} ${round2(cp2y)} ${round2(pNext[0])} ${round2(pNext[1])}`;
  }

  return d + 'Z';
}

/**
 * Samples a continuous polar function at regular angular increments and builds a smooth Bezier path
 */
export function samplePolarSpline(fn: (theta: number) => Point2D, samples: number = 128): string {
  const pts: Point2D[] = [];
  for (let i = 0; i < samples; i++) {
    pts.push(fn((i / samples) * TAU));
  }
  return catmullRomToBezier(pts);
}

/**
 * Constructs a polygon with rounded corners
 */
export function createRoundedPolygon(vertices: Point2D[], radius: number | number[]): string {
  const builder = new SvgPathBuilder();
  const len = vertices.length;

  for (let i = 0; i < len; i++) {
    const r = typeof radius === 'number' ? radius : radius[i % radius.length];
    builder.corner(vertices[(i - 1 + len) % len], vertices[i], vertices[(i + 1) % len], r);
  }

  return builder.close();
}

/**
 * Regular n-gon with rounded corners
 */
export function createRegularPolygon(
  radius: number,
  sides: number,
  cornerRadius: number | number[],
  rotation: number = 0
): string {
  const vertices: Point2D[] = Array.from({ length: sides }, (_, i) => {
    const theta = rotation + (i / sides) * TAU;
    return [CANONICAL_CENTER + Math.cos(theta) * radius, CANONICAL_CENTER + Math.sin(theta) * radius];
  });
  return createRoundedPolygon(vertices, cornerRadius);
}

/**
 * Union of circles / metaballs sampled into a continuous contour (cloud, clover)
 */
export function createCircleMetaballs(
  circles: [x: number, y: number, r: number][],
  samples: number = 160
): string {
  return samplePolarSpline((theta) => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    let maxDist = 0;

    for (const [cx, cy, radius] of circles) {
      const dx = cx - CANONICAL_CENTER;
      const dy = cy - CANONICAL_CENTER;
      const proj = cosT * dx + sinT * dy;
      const discr = proj * proj - (dx * dx + dy * dy) + radius * radius;
      if (discr <= 0) continue;
      const dist = proj + Math.sqrt(discr);
      if (dist > maxDist) maxDist = dist;
    }

    return [CANONICAL_CENTER + cosT * maxDist, CANONICAL_CENTER + sinT * maxDist];
  }, samples);
}

/**
 * Lamé curve / Superellipse (squircle, gem)
 * |x/a|^n + |y/b|^n = 1
 */
export function createSuperellipse(rx: number, ry: number, power: number): string {
  return samplePolarSpline((theta) => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const exp = 2 / power;
    return [
      CANONICAL_CENTER + Math.sign(cosT) * Math.pow(Math.abs(cosT), exp) * rx,
      CANONICAL_CENTER + Math.sign(sinT) * Math.pow(Math.abs(sinT), exp) * ry
    ];
  });
}

/**
 * Tablet / Rounded stadium shape
 */
export function createTabletContour(rx: number, ry: number): string {
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx + ry, CANONICAL_CENTER - ry)
    .line(CANONICAL_CENTER + rx - ry, CANONICAL_CENTER - ry)
    .arc(CANONICAL_CENTER + rx - ry, CANONICAL_CENTER, ry, ry, -Math.PI / 2, Math.PI / 2)
    .line(CANONICAL_CENTER - rx + ry, CANONICAL_CENTER + ry)
    .arc(CANONICAL_CENTER - rx + ry, CANONICAL_CENTER, ry, ry, Math.PI / 2, (Math.PI * 3) / 2)
    .close();
}

/**
 * Capsule shape
 */
export function createCapsuleContour(rx: number, ry: number): string {
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx, CANONICAL_CENTER + ry - rx)
    .line(CANONICAL_CENTER - rx, CANONICAL_CENTER - ry + rx)
    .arc(CANONICAL_CENTER, CANONICAL_CENTER - ry + rx, rx, rx, Math.PI, TAU)
    .line(CANONICAL_CENTER + rx, CANONICAL_CENTER + ry - rx)
    .arc(CANONICAL_CENTER, CANONICAL_CENTER + ry - rx, rx, rx, 0, Math.PI)
    .close();
}

/**
 * Cylinder shape with rounded caps
 */
export function createCylinderContour(rx: number, ry: number, capR: number): string {
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx, CANONICAL_CENTER - ry + capR)
    .arc(CANONICAL_CENTER, CANONICAL_CENTER - ry + capR, rx, capR, Math.PI, TAU)
    .line(CANONICAL_CENTER + rx, CANONICAL_CENTER + ry - capR)
    .arc(CANONICAL_CENTER, CANONICAL_CENTER + ry - capR, rx, capR, 0, Math.PI)
    .close();
}

/**
 * Dome shape
 */
export function createDomeContour(rx: number, ry: number, cornerR: number): string {
  const bottomY = CANONICAL_CENTER + ry;
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx, bottomY - cornerR)
    .arc(CANONICAL_CENTER, bottomY - cornerR, rx, 2 * ry - cornerR, Math.PI, TAU)
    .line(CANONICAL_CENTER + rx, bottomY - cornerR)
    .curve(CANONICAL_CENTER + rx, bottomY, CANONICAL_CENTER + rx, bottomY, CANONICAL_CENTER + rx - cornerR, bottomY)
    .line(CANONICAL_CENTER - rx + cornerR, bottomY)
    .curve(CANONICAL_CENTER - rx, bottomY, CANONICAL_CENTER - rx, bottomY, CANONICAL_CENTER - rx, bottomY - cornerR)
    .close();
}

/**
 * Arch shape
 */
export function createArchContour(rx: number, ry: number, cornerR: number): string {
  const bottomY = CANONICAL_CENTER + ry;
  const topY = CANONICAL_CENTER - ry + rx;
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx, topY)
    .arc(CANONICAL_CENTER, topY, rx, rx, Math.PI, TAU)
    .line(CANONICAL_CENTER + rx, bottomY - cornerR)
    .curve(CANONICAL_CENTER + rx, bottomY, CANONICAL_CENTER + rx, bottomY, CANONICAL_CENTER + rx - cornerR, bottomY)
    .line(CANONICAL_CENTER - rx + cornerR, bottomY)
    .curve(CANONICAL_CENTER - rx, bottomY, CANONICAL_CENTER - rx, bottomY, CANONICAL_CENTER - rx, bottomY - cornerR)
    .close();
}

/**
 * Shield shape
 */
export function createShieldContour(rx: number, ry: number, waist: number): string {
  const topY = CANONICAL_CENTER - ry;
  const bottomY = CANONICAL_CENTER + ry;
  return new SvgPathBuilder()
    .move(CANONICAL_CENTER - rx, topY + waist)
    .curve(CANONICAL_CENTER - rx, topY - 2, CANONICAL_CENTER - rx * 0.5, topY - 10, CANONICAL_CENTER, topY - 10)
    .curve(CANONICAL_CENTER + rx * 0.5, topY - 10, CANONICAL_CENTER + rx, topY - 2, CANONICAL_CENTER + rx, topY + waist)
    .curve(CANONICAL_CENTER + rx, CANONICAL_CENTER + ry * 0.42, CANONICAL_CENTER + rx * 0.62, bottomY, CANONICAL_CENTER, bottomY)
    .curve(CANONICAL_CENTER - rx * 0.62, bottomY, CANONICAL_CENTER - rx, CANONICAL_CENTER + ry * 0.42, CANONICAL_CENTER - rx, topY + waist)
    .close();
}

/**
 * Egg shape (vertically tapered)
 */
export function createEggContour(rx: number, ry: number, taper: number): string {
  return samplePolarSpline((theta) => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const factor = (1 - sinT) / 2;
    return [CANONICAL_CENTER + cosT * rx * (1 - taper * factor * factor), CANONICAL_CENTER + sinT * ry];
  });
}

/**
 * Teardrop contour
 */
export function createTeardropContour(rx: number, ry: number, tipY: number, cornerR: number): string {
  const clampedRatio = clampNum(rx / (tipY - ry), -1, 1);
  const cosRatio = Math.sqrt(1 - clampedRatio * clampedRatio);
  const pRight: Point2D = [CANONICAL_CENTER + rx * cosRatio, tipY - rx * clampedRatio];
  const pLeft: Point2D = [CANONICAL_CENTER - rx * cosRatio, tipY - rx * clampedRatio];
  const angle = Math.atan2(pRight[1] - tipY, pRight[0] - CANONICAL_CENTER);

  return new SvgPathBuilder()
    .corner(pRight, [CANONICAL_CENTER, ry], pLeft, cornerR)
    .line(pLeft[0], pLeft[1])
    .arc(CANONICAL_CENTER, tipY, rx, rx, Math.PI - angle, angle)
    .close();
}

/**
 * House contour
 */
export function createHouseContour(rx: number, ry: number, roofH: number, cornerR: number): string {
  return createRoundedPolygon(
    [
      [CANONICAL_CENTER - rx, CANONICAL_CENTER + ry],
      [CANONICAL_CENTER + rx, CANONICAL_CENTER + ry],
      [CANONICAL_CENTER + rx, CANONICAL_CENTER - ry + roofH],
      [CANONICAL_CENTER, CANONICAL_CENTER - ry],
      [CANONICAL_CENTER - rx, CANONICAL_CENTER - ry + roofH]
    ],
    cornerR
  );
}

/**
 * Leaf contour
 */
export function createLeafContour(rx: number, ry: number, power: number): string {
  return samplePolarSpline((theta) => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    return [
      CANONICAL_CENTER + cosT * rx * Math.pow(Math.max(1 - sinT * sinT, 0), power / 2 - 0.5),
      CANONICAL_CENTER + sinT * ry
    ];
  });
}

/**
 * Kidney bean contour
 */
export function createBeanContour(rx: number, ry: number, dent: number, angle: number): string {
  return samplePolarSpline((theta) => {
    const gaussian = (mean: number): number => {
      const diff = Math.abs((((theta - mean + Math.PI) % TAU) + TAU) % TAU - Math.PI);
      return Math.exp(-(diff * diff) / 0.4232);
    };
    const mod = 1 - dent * gaussian(angle) + dent * 0.34 * gaussian(angle + Math.PI);
    return [CANONICAL_CENTER + Math.cos(theta) * rx * mod, CANONICAL_CENTER + Math.sin(theta) * ry * mod];
  });
}

/**
 * Pebble contour with harmonic perturbation
 */
export function createPebbleContour(radius: number, noise: number, eccentricity: number): string {
  return samplePolarSpline((theta) => {
    const r = radius * (1 + noise * (Math.sin(theta * 2 + eccentricity) * 0.6 + Math.sin(theta * 3 - eccentricity) * 0.4));
    return [CANONICAL_CENTER + Math.cos(theta) * r, CANONICAL_CENTER + Math.sin(theta) * r * 0.98];
  });
}

/**
 * Static Bezier paths for heart, sparkle, and 6-point star
 */
export const HEART_PATH =
  'M79.4511 11.5693C94.8767 -3.85636 119.887 -3.85622 135.312 11.5693C150.738 26.995 150.738 52.0049 135.312 67.4306L129.302 73.4404L129.303 73.4414L83.7724 118.972C81.8111 120.933 79.4309 122.22 76.9199 122.833C76.463 122.944 76.0018 123.034 75.538 123.101C74.1477 123.301 72.734 123.301 71.3437 123.101C70.8802 123.034 70.4194 122.944 69.9628 122.833C69.8486 122.805 69.7347 122.776 69.621 122.745C69.3938 122.684 69.1679 122.616 68.9433 122.544C67.4837 122.073 66.0831 121.367 64.8017 120.426C64.6047 120.281 64.4108 120.13 64.2197 119.975C63.837 119.662 63.466 119.328 63.1093 118.972L11.5693 67.4306C-3.85643 52.0049 -3.85642 26.995 11.5693 11.5693C26.995 -3.85643 52.0049 -3.85643 67.4306 11.5693L73.4404 17.579L79.4511 11.5693Z';

export { STAR6_PATH };
export const SPARKLE_PATH = sparklePath();

/**
 * Registry of 2D silhouette path generators for all shapes
 */
export const SHAPE_CONTOURS: Record<string, () => string> = {
  square: () =>
    createRoundedPolygon(
      [
        [CANONICAL_CENTER - 107, CANONICAL_CENTER - 107],
        [CANONICAL_CENTER + 107, CANONICAL_CENTER - 107],
        [CANONICAL_CENTER + 107, CANONICAL_CENTER + 107],
        [CANONICAL_CENTER - 107, CANONICAL_CENTER + 107]
      ],
      28
    ),
  pebble: () => createPebbleContour(108, 0.075, 1.1),
  bean: () => createBeanContour(94, 112, 0.34, Math.PI),
  egg: () => createEggContour(98, 113, 0.22),
  squircle: () => createSuperellipse(107, 107, 3.2),
  tablet: () => createTabletContour(114, 74),
  capsule: () => createCapsuleContour(72, 113),
  cylinder: () => createCylinderContour(94, 110, 48),
  hex: () => createRegularPolygon(114, 6, 20, Math.PI / 6),
  gem: () => createSuperellipse(112, 113, 1.5),
  shield: () => createShieldContour(98, 108, 30),
  dome: () => createDomeContour(114, 82, 26),
  arch: () => createArchContour(76, 113, 42),
  cloud: () =>
    createCircleMetaballs([
      [CANONICAL_CENTER - 62, CANONICAL_CENTER + 26, 56],
      [CANONICAL_CENTER + 62, CANONICAL_CENTER + 26, 54],
      [CANONICAL_CENTER, CANONICAL_CENTER + 34, 62],
      [CANONICAL_CENTER - 24, CANONICAL_CENTER - 30, 62],
      [CANONICAL_CENTER + 38, CANONICAL_CENTER - 26, 54]
    ]),
  leaf: () => createLeafContour(88, 113, 1.5),
  clover: () =>
    createCircleMetaballs([
      [CANONICAL_CENTER - 38, CANONICAL_CENTER - 38, 58],
      [CANONICAL_CENTER + 38, CANONICAL_CENTER - 38, 58],
      [CANONICAL_CENTER + 38, CANONICAL_CENTER + 38, 58],
      [CANONICAL_CENTER - 38, CANONICAL_CENTER + 38, 58]
    ]),
  house: () => createHouseContour(100, 110, 78, 29),
  teardrop: () => createTeardropContour(88, CANONICAL_CENTER - 114, CANONICAL_CENTER + 26, 48),
  wedge: () => createRegularPolygon(130, 3, [80, 60, 60], -Math.PI / 2),
  heart: () => HEART_PATH,
  sparkle: () => SPARKLE_PATH,
  star6: () => STAR6_PATH
};

/**
 * Samples SVG path string commands (M, L, Q, C, Z) into a discrete polygon ring
 *
 * @param path - SVG path d string
 * @param maxSegmentLength - Maximum segment length for curve subdivisions
 */
export function sampleSvgPath(path: string, maxSegmentLength: number = 4): Point2D[] {
  const tokens = path.match(/[MLCQZmlcqz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [];
  const points: Point2D[] = [];
  let index = 0;
  let cmd = '';
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;

  const nextNum = (): number => parseFloat(tokens[index++]);

  const subdivide = (evalFn: (t: number) => Point2D, approxLen: number) => {
    const steps = Math.max(2, Math.ceil(approxLen / maxSegmentLength));
    for (let s = 1; s <= steps; s++) {
      points.push(evalFn(s / steps));
    }
  };

  while (index < tokens.length) {
    if (/[a-z]/i.test(tokens[index])) {
      cmd = tokens[index++].toUpperCase();
    }

    if (cmd === 'Z') {
      const dist = Math.hypot(startX - curX, startY - curY);
      if (dist > 0.01) {
        subdivide((t) => [curX + (startX - curX) * t, curY + (startY - curY) * t], dist);
      }
      curX = startX;
      curY = startY;
      continue;
    }

    if (index >= tokens.length) break;

    if (cmd === 'M') {
      curX = nextNum();
      curY = nextNum();
      startX = curX;
      startY = curY;
      points.push([curX, curY]);
      cmd = 'L';
    } else if (cmd === 'L') {
      const targetX = nextNum();
      const targetY = nextNum();
      const dist = Math.hypot(targetX - curX, targetY - curY);
      subdivide((t) => [curX + (targetX - curX) * t, curY + (targetY - curY) * t], dist);
      curX = targetX;
      curY = targetY;
    } else if (cmd === 'Q') {
      const cpx = nextNum();
      const cpy = nextNum();
      const targetX = nextNum();
      const targetY = nextNum();
      const p0x = curX;
      const p0y = curY;
      const approxDist = Math.hypot(cpx - p0x, cpy - p0y) + Math.hypot(targetX - cpx, targetY - cpy);

      subdivide((t) => {
        const inv = 1 - t;
        return [
          inv * inv * p0x + 2 * inv * t * cpx + t * t * targetX,
          inv * inv * p0y + 2 * inv * t * cpy + t * t * targetY
        ];
      }, approxDist);

      curX = targetX;
      curY = targetY;
    } else {
      // Cubic Bezier 'C'
      const cp1x = nextNum();
      const cp1y = nextNum();
      const cp2x = nextNum();
      const cp2y = nextNum();
      const targetX = nextNum();
      const targetY = nextNum();
      const p0x = curX;
      const p0y = curY;
      const approxDist =
        Math.hypot(cp1x - p0x, cp1y - p0y) +
        Math.hypot(cp2x - cp1x, cp2y - cp1y) +
        Math.hypot(targetX - cp2x, targetY - cp2y);

      subdivide((t) => {
        const inv = 1 - t;
        const inv2 = inv * inv;
        const inv3 = inv2 * inv;
        const t2 = t * t;
        const t3 = t2 * t;
        return [
          inv3 * p0x + 3 * inv2 * t * cp1x + 3 * inv * t2 * cp2x + t3 * targetX,
          inv3 * p0y + 3 * inv2 * t * cp1y + 3 * inv * t2 * cp2y + t3 * targetY
        ];
      }, approxDist);

      curX = targetX;
      curY = targetY;
    }
  }

  return points;
}

/**
 * Computes silhouette spans, top, bottom, and ray intersections
 */
export function computeSilhouetteSpans(points: Point2D[], samples: number = 160): SilhouetteSpans {
  let top = Infinity;
  let bottom = -Infinity;

  for (const pt of points) {
    if (pt[1] < top) top = pt[1];
    if (pt[1] > bottom) bottom = pt[1];
  }

  const height = bottom - top;
  const sampleY = (idx: number): number => top + (height * (idx + 0.5)) / samples;

  const leftSpans = new Float64Array(samples);
  const rightSpans = new Float64Array(samples);
  const outerLeft = new Float64Array(samples);
  const outerRight = new Float64Array(samples);

  for (let s = 0; s < samples; s++) {
    const yVal = sampleY(s);
    let innerL = -Infinity;
    let innerR = Infinity;
    let outL = Infinity;
    let outR = -Infinity;

    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];

      if ((p1[1] <= yVal) === (p2[1] <= yVal)) continue;

      const intersectX = p1[0] + ((p2[0] - p1[0]) * (yVal - p1[1])) / (p2[1] - p1[1]);

      if (intersectX <= CANONICAL_CENTER) {
        if (intersectX > innerL) innerL = intersectX;
      } else {
        if (intersectX < innerR) innerR = intersectX;
      }

      if (intersectX < outL) outL = intersectX;
      if (intersectX > outR) outR = intersectX;
    }

    leftSpans[s] = Number.isFinite(innerL) ? innerL : CANONICAL_CENTER;
    rightSpans[s] = Number.isFinite(innerR) ? innerR : CANONICAL_CENTER;
    outerLeft[s] = Number.isFinite(outL) ? outL : CANONICAL_CENTER;
    outerRight[s] = Number.isFinite(outR) ? outR : CANONICAL_CENTER;
  }

  const interpolate = (arrL: Float64Array, arrR: Float64Array) => (y: number): [number, number] => {
    const norm = clampNum(((y - top) / height) * samples - 0.5, 0, samples - 1);
    const idx0 = Math.floor(norm);
    const frac = norm - idx0;
    const idx1 = Math.min(idx0 + 1, samples - 1);

    return [
      arrL[idx0] + (arrL[idx1] - arrL[idx0]) * frac,
      arrR[idx0] + (arrR[idx1] - arrR[idx0]) * frac
    ];
  };

  return {
    top,
    bottom,
    spanAt: interpolate(leftSpans, rightSpans),
    outerAt: interpolate(outerLeft, outerRight)
  };
}

/**
 * Resamples a polygon ring into 96 radial rays from canonical center
 */
export function resamplePolygonRadially(points: Point2D[], numRays: number = 96): Point2D[] {
  return Array.from({ length: numRays }, (_, idx) => {
    const angle = (idx / numRays) * TAU;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    let maxR = 0;

    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];

      const x1 = p1[0] - CANONICAL_CENTER;
      const y1 = p1[1] - CANONICAL_CENTER;
      const x2 = p2[0] - CANONICAL_CENTER;
      const y2 = p2[1] - CANONICAL_CENTER;

      const cross = (x2 - x1) * sinA - (y2 - y1) * cosA;
      if (Math.abs(cross) < 1e-9) continue;

      const t = (x1 * sinA - y1 * cosA) / -cross;
      if (t < 0 || t > 1) continue;

      const r = (x1 + (x2 - x1) * t) * cosA + (y1 + (y2 - y1) * t) * sinA;
      if (r > maxR) maxR = r;
    }

    return [CANONICAL_CENTER + cosA * maxR, CANONICAL_CENTER + sinA * maxR];
  });
}

/**
 * Scales and translates path coordinates to match canonical coordinate frame
 */
export function transformPathCoordinates(
  path: string,
  scale: number,
  dx: number,
  dy: number
): string {
  let isY = 0;
  return path.replace(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi, (match) => {
    isY ^= 1;
    const val = parseFloat(match) + (isY ? dx : dy);
    return String(round2(CANONICAL_CENTER + (val - CANONICAL_CENTER) * scale));
  });
}

/**
 * Normalizes SVG path so its bounding box fits cleanly into 228.44 span
 */
export function normalizePathString(path: string, polygon: Point2D[]): string {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of polygon) {
    if (pt[0] < minX) minX = pt[0];
    if (pt[0] > maxX) maxX = pt[0];
    if (pt[1] < minY) minY = pt[1];
    if (pt[1] > maxY) maxY = pt[1];
  }

  const dx = CANONICAL_CENTER - (minX + maxX) / 2;
  const dy = CANONICAL_CENTER - (minY + maxY) / 2;
  const scale = clampNum(SVG_VIEW_SPAN / Math.max(maxX - minX, maxY - minY), 0.9, 1.35);

  if (Math.abs(scale - 1) < 5e-3 && Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
    return path;
  }

  return transformPathCoordinates(path, scale, dx, dy);
}

/**
 * Analyzes and normalizes shape path geometry
 */
export function analyzeShapePath(rawPath: string): AnalyzedPath {
  const normPath = normalizePathString(rawPath, sampleSvgPath(rawPath));
  const polygon = sampleSvgPath(normPath);
  const spans = computeSilhouetteSpans(polygon);

  let maxRadius = 0;
  for (let y = spans.top; y <= spans.bottom; y += 2) {
    const [left, right] = spans.outerAt(y);
    maxRadius = Math.max(maxRadius, (right - left) / 2);
  }

  return {
    path: normPath,
    ring: resamplePolygonRadially(polygon),
    top: round2(spans.top),
    bottom: round2(spans.bottom),
    spanAt: spans.spanAt,
    beltRadius: round2(maxRadius)
  };
}

/**
 * Memoization cache for analyzed shape paths
 */
const analyzedCache = new Map<string, AnalyzedPath>();

/**
 * Get analyzed path descriptor for given shape identifier
 */
export function getAnalyzedShapePath(shape: string): AnalyzedPath {
  const cached = analyzedCache.get(shape);
  if (cached) return cached;

  const fn = SHAPE_CONTOURS[shape];
  if (!fn) {
    throw new Error(`getAnalyzedShapePath: unknown shape "${shape}"`);
  }

  const analyzed = analyzeShapePath(fn());
  analyzedCache.set(shape, analyzed);
  return analyzed;
}

/**
 * Invalidate contour cache (used when custom shapes are registered)
 */
export function invalidateContourCache(shape: string): void {
  analyzedCache.delete(shape);
}
