/** The side of the square picture the models read. */
export const IMAGE_SIZE = 384;

/** Formula readers with MIT-licensed weights, each pinned to a revision. */
export const MATH_MODELS = {
    mfr: {
        label: 'Pix2Text MFR',
        hint: 'Best on single printed formulas',
        repo: 'breezedeus/pix2text-mfr',
        revision: 'bea257edb2653f2ae413b084f2ac0e8299d08df0',
        files: { encoder: 87_496_990, decoder: 30_114_937, tokenizer: 39_161 },
        startToken: 2,
    },
    mfr15: {
        label: 'Pix2Text MFR 1.5',
        hint: 'Newer, knows more symbols, may wrap the answer in extra commands',
        repo: 'breezedeus/pix2text-mfr-1.5',
        revision: '1cef9f0bdcd6a4c63df7de1311fb0894593340cc',
        files: { encoder: 87_510_770, decoder: 32_026_253, tokenizer: 113_168 },
        startToken: 1,
    },
} as const;

export type MathModelId = keyof typeof MATH_MODELS;

export const MATH_MODEL_IDS = Object.keys(MATH_MODELS) as MathModelId[];

export const mathDownloadId = (id: MathModelId): string => `math-ocr-${id}`;

export function mathModelUrls(id: MathModelId) {
    const { repo, revision } = MATH_MODELS[id];
    const base = `https://huggingface.co/${repo}/resolve/${revision}/`;
    return {
        encoder: `${base}encoder_model.onnx`,
        decoder: `${base}decoder_model.onnx`,
        tokenizer: `${base}tokenizer.json`,
    };
}
