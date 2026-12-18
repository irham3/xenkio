/** How the scene's light casts a shadow, guessed from the photo; each can be overridden. */
export interface Light {
    /** The scene's own shadow colour, as CSS. */
    shadowColour: string;
    /** 0 to 1: how dark the shadows are. */
    strength: number;
    /** Degrees on the picture the cast shadow falls toward: 0 up (away from the camera), 90 right, 180 down. */
    angle: number;
    /** Cast shadow length as a share of the subject's height. */
    length: number;
    /** 0 to 1: sharp sunlight to soft, cloudy light. */
    softness: number;
}

/** Share of the brightest pixels taken as the light's side. */
const BRIGHT_SHARE = 0.08;
/** Sky this many times brighter than the ground means the light is in front of the camera. */
const BACKLIGHT_RATIO = 2.2;
/** How far, in degrees, the light's side swings the shadow away from straight back. */
const MAX_SWING = 60;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * A best guess from one photo. Contrast says how hard the light is: sunlight gives dark, sharp,
 * long shadows, cloud or indoor light faint and soft ones. The brightest part of the picture gives
 * the light's side, and a sky far brighter than the ground means the light is ahead, so the shadow
 * falls toward the camera. It cannot see the light itself, so the settings stay adjustable.
 */
export function estimateLight(data: Uint8ClampedArray, width: number, height: number): Light {
    const count = width * height;
    const lightness = new Float32Array(count);
    let upper = 0,
        lower = 0;
    for (let p = 0; p < count; p++) {
        const l = 0.2126 * data[p * 4] + 0.7152 * data[p * 4 + 1] + 0.0722 * data[p * 4 + 2];
        lightness[p] = l;
        if (p < count / 2) upper += l;
        else lower += l;
    }
    const sorted = Float32Array.from(lightness).sort();
    const at = (share: number) => sorted[Math.min(count - 1, Math.floor(share * count))];

    // Hard light leaves a wide gap between the lit and the shaded parts of the scene.
    const hardness = clamp01(((at(0.9) - at(0.1)) / 255 - 0.2) / 0.45);

    const bright = at(1 - BRIGHT_SHARE);
    let side = 0,
        brightCount = 0;
    for (let p = 0; p < count; p++)
        if (lightness[p] >= bright) {
            side += ((p % width) + 0.5) / width - 0.5;
            brightCount++;
        }
    // -1 when the light is on the left, 1 on the right; the shadow swings to the other side.
    const lightSide = Math.max(-1, Math.min(1, (2 * side) / Math.max(1, brightCount)));
    // A light only a little off centre still gives a clear lean; a strong one tops out at MAX_SWING.
    const swing = -Math.sign(lightSide) * MAX_SWING * Math.min(1, 1.6 * Math.abs(lightSide));
    const backlit = hardness > 0.3 && upper / Math.max(1, lower) > BACKLIGHT_RATIO;
    const angle = (((backlit ? 180 - swing : swing) % 360) + 360) % 360;

    // The darker third, scaled so its brightest channel sits at about 40 %: shadows keep the scene's hue.
    const cut = at(1 / 3);
    const sum = [0, 0, 0];
    let dark = 0;
    for (let p = 0; p < count; p++) {
        if (lightness[p] > cut) continue;
        for (let c = 0; c < 3; c++) sum[c] += data[p * 4 + c];
        dark++;
    }
    const mean = sum.map((v) => v / Math.max(1, dark));
    const peak = Math.max(1, ...mean);
    const [r, g, b] = mean.map((v) => Math.round((v / peak) * 100));

    return {
        shadowColour: `rgb(${r}, ${g}, ${b})`,
        strength: round2(0.35 + 0.45 * hardness),
        angle: Math.round(angle),
        length: round2(0.35 + 0.5 * hardness),
        softness: round2(1 - 0.75 * hardness),
    };
}
