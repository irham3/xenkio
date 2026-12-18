/**
 * How far a scene may move a subject's colours. The scene's light tints the subject and changes its
 * exposure a little; it does not repaint it. A blue shirt stays blue in front of a pink wall, and a
 * dark coat stays darker than a bright sky, which a full mean transfer would undo.
 */

/** Share of the colour difference taken as the light's tint, and its largest size in Lab a*b* units. */
const CAST_SHARE = 0.5;
const MAX_CAST = 14;
/** Share of the lightness difference taken as exposure, and its largest size in L* units. */
const EXPOSURE_SHARE = 0.6;
const MAX_EXPOSURE = 25;

/** The tint the scene's light adds, from the scene's mean a*b* minus the subject's. */
export function castOf(da: number, db: number): [number, number] {
    const size = Math.hypot(da, db) * CAST_SHARE;
    if (size === 0) return [0, 0];
    const scale = (Math.min(size, MAX_CAST) / size) * CAST_SHARE;
    return [da * scale, db * scale];
}

/** The exposure change, from the scene's lightness minus the subject's. */
export function exposureOf(dl: number) {
    return Math.max(-MAX_EXPOSURE, Math.min(MAX_EXPOSURE, dl * EXPOSURE_SHARE));
}
