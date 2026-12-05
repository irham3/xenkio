/**
 * Shim to fix "@tensorflow-models/hand-pose-detection" build error in Next.js/Turbopack.
 */
// @ts-expect-error - no types available for mediapipe hands
import * as HandsNS from '../../node_modules/@mediapipe/hands/hands.js';

const namespace = HandsNS as { Hands?: unknown; default?: { Hands?: unknown } };
const HandsConstructor = namespace.Hands || namespace.default?.Hands || HandsNS;

export const Hands = HandsConstructor;
export default HandsNS;
