import { centreOf, distance, eyeSpan, MESH, pointAt, type Point } from '@/lib/face-landmarks/mesh';
import type { Control } from '@/lib/face-landmarks/warp';

/** Each setting runs from -1 to 1; 0 leaves the face as it is. */
export interface Expression {
    smile: number;
    eyesOpen: number;
    eyeSize: number;
    brows: number;
}

export const NEUTRAL: Expression = { smile: 0, eyesOpen: 0, eyeSize: 0, brows: 0 };

/** Ready-made expressions to start from; the sliders then fine-tune them. */
export const PRESETS: { id: string; label: string; expression: Expression }[] = [
    { id: 'original', label: 'Original', expression: NEUTRAL },
    { id: 'soft-smile', label: 'Soft smile', expression: { smile: 0.45, eyesOpen: 0, eyeSize: 0, brows: 0 } },
    { id: 'big-smile', label: 'Big smile', expression: { smile: 0.9, eyesOpen: 0.1, eyeSize: 0, brows: 0.1 } },
    { id: 'happy', label: 'Happy', expression: { smile: 0.7, eyesOpen: 0.25, eyeSize: 0.2, brows: 0.2 } },
    { id: 'bright-eyes', label: 'Bright eyes', expression: { smile: 0, eyesOpen: 0.5, eyeSize: 0.35, brows: 0 } },
    { id: 'surprised', label: 'Surprised', expression: { smile: 0, eyesOpen: 0.9, eyeSize: 0.4, brows: 0.9 } },
    { id: 'calm', label: 'Calm', expression: { smile: 0.2, eyesOpen: -0.3, eyeSize: 0, brows: -0.2 } },
    { id: 'serious', label: 'Serious', expression: { smile: -0.35, eyesOpen: 0, eyeSize: 0, brows: -0.4 } },
];

export const sameExpression = (a: Expression, b: Expression): boolean =>
    (Object.keys(a) as (keyof Expression)[]).every((key) => Math.abs(a[key] - b[key]) < 1e-6);

export const isNeutral = (expression: Expression): boolean => Object.values(expression).every((value) => value === 0);

/** How far each setting moves at its end, in eye spans (the distance between the eye centres). */
const SMILE_LIFT = 0.1;
const SMILE_WIDEN = 0.045;
const CHEEK_LIFT = 0.035;
const BROW_LIFT = 0.07;
/** In eye widths. */
const LID_LIFT = 0.13;
const LID_DROP = 0.05;
const EYE_GROWTH = 0.16;

/** The face's own across and up directions, so tilted faces move the right way. */
function frame(points: Float32Array): { across: Point; up: Point } {
    const right = centreOf(points, MESH.rightIris);
    const left = centreOf(points, MESH.leftIris);
    const length = distance(left, right) || 1;
    const across = { x: (left.x - right.x) / length, y: (left.y - right.y) / length };
    return { across, up: { x: across.y, y: -across.x } };
}

/** Adds up the moves asked of each point, keeping the tightest reach. */
class Moves {
    private readonly moves = new Map<number, Control>();

    constructor(private readonly points: Float32Array) {}

    add(index: number, dx: number, dy: number, sigma: number) {
        const current = this.moves.get(index);
        if (current) {
            current.dx += dx;
            current.dy += dy;
            current.sigma = Math.min(current.sigma, sigma);
            return;
        }
        const { x, y } = pointAt(this.points, index);
        this.moves.set(index, { x, y, dx, dy, sigma });
    }

    /** Points that hold the skin around them still unless something else moves them. */
    hold(indices: readonly number[], sigma: number) {
        for (const index of indices) this.add(index, 0, 0, sigma);
    }

    controls(): Control[] {
        return [...this.moves.values()];
    }
}

function smile(moves: Moves, points: Float32Array, amount: number, span: number, across: Point, up: Point) {
    const [rightCorner, leftCorner] = MESH.mouthCorners.map((index) => pointAt(points, index));
    const centre = { x: (rightCorner.x + leftCorner.x) / 2, y: (rightCorner.y + leftCorner.y) / 2 };
    const half = distance(rightCorner, leftCorner) / 2 || 1;
    const sigma = 0.12 * span;
    for (const index of [...MESH.lipsOuter, ...MESH.lipsInner]) {
        const point = pointAt(points, index);
        // -1 at the right corner, 1 at the left; the corners move most and the middle stays.
        const along = Math.max(
            -1,
            Math.min(1, ((point.x - centre.x) * across.x + (point.y - centre.y) * across.y) / half),
        );
        const weight = along * along;
        const lift = SMILE_LIFT * span * amount * weight;
        const widen = SMILE_WIDEN * span * amount * weight * Math.sign(along);
        moves.add(index, up.x * lift + across.x * widen, up.y * lift + across.y * widen, sigma);
    }
    const cheek = CHEEK_LIFT * span * amount;
    for (const index of [...MESH.rightCheek, ...MESH.leftCheek]) {
        moves.add(index, up.x * cheek, up.y * cheek, 0.18 * span);
    }
}

function eyes(moves: Moves, points: Float32Array, expression: Expression, up: Point) {
    const sides = [
        { upper: MESH.rightEyeUpper, lower: MESH.rightEyeLower, iris: MESH.rightIris },
        { upper: MESH.leftEyeUpper, lower: MESH.leftEyeLower, iris: MESH.leftIris },
    ];
    for (const { upper, lower, iris } of sides) {
        const width = distance(pointAt(points, upper[0]), pointAt(points, upper[upper.length - 1])) || 1;
        const sigma = 0.2 * width;
        const centre = centreOf(points, [...upper, ...lower]);
        const lids: [readonly number[], number][] = [
            [upper, LID_LIFT * width * expression.eyesOpen],
            [lower, -LID_DROP * width * expression.eyesOpen],
        ];
        for (const [lid, reach] of lids) {
            lid.forEach((index, position) => {
                // The corners stay; the middle of the lid moves most.
                const lift = reach * Math.sin((Math.PI * position) / (lid.length - 1));
                moves.add(index, up.x * lift, up.y * lift, sigma);
            });
        }
        for (const index of [...upper, ...lower, ...iris]) {
            const { x, y } = pointAt(points, index);
            const grow = EYE_GROWTH * expression.eyeSize;
            moves.add(index, (x - centre.x) * grow, (y - centre.y) * grow, sigma);
        }
    }
}

/** The moves that give a face the expression asked for. `points` are the face's mesh points in pixels. */
export function expressionControls(points: Float32Array, expression: Expression): Control[] {
    const span = eyeSpan(points);
    const { across, up } = frame(points);
    const moves = new Moves(points);
    smile(moves, points, expression.smile, span, across, up);
    eyes(moves, points, expression, up);
    const brow = BROW_LIFT * span * expression.brows;
    for (const index of [...MESH.rightBrow, ...MESH.leftBrow]) {
        moves.add(index, up.x * brow, up.y * brow, 0.1 * span);
    }
    moves.hold(MESH.faceOval, 0.1 * span);
    moves.hold(MESH.noseBridge, 0.08 * span);
    moves.hold(MESH.aroundMouth, 0.08 * span);
    return moves.controls();
}
