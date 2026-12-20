/** How the picture is drawn: each style adds its own words to the description. */
export type StyleId = 'photo' | 'watercolour' | 'oil' | 'cartoon' | 'render' | 'pencil';

/** How closely the picture keeps to the drawing's shapes and colours. */
export type FollowId = 'close' | 'balanced' | 'free';

/** A drawing for the model: RGBA pixels, both sides a multiple of 64. */
export interface SketchCanvas {
    width: number;
    height: number;
    pixels: ArrayBuffer;
}

export type SketchRequest = {
    type: 'sketch';
    id: number;
    sketch: SketchCanvas;
    prompt: string;
    negative: string;
    /** Share of the denoising run the model gets, 0 to 1: higher leaves less of the drawing. */
    strength: number;
    seed: number;
};
