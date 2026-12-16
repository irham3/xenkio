/** Generated from the Hugging Face file listings, 2026-12-17: pinned revisions and exact sizes. */
export const LANGUAGES = {
    id: 'Indonesian',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    zh: 'Chinese',
    ar: 'Arabic',
    ru: 'Russian',
    nl: 'Dutch',
    ja: 'Japanese',
} as const;

export type Language = keyof typeof LANGUAGES;

export interface TranslationModel {
    downloadId: string;
    label: string;
    repo: string;
    revision: string;
    licence: string;
    /** Where the model and its licence are described. */
    source: string;
    author: string;
    files: [string, number][];
    /** Set for a model that serves many languages and has to be told which. */
    multilingual: boolean;
}

interface Pair {
    from: Language;
    to: Language;
    licence: string;
    revision: string;
    files: [string, number][];
}

/** One Opus-MT model for each direction. */
const PAIRS: Pair[] = [
    {
        from: 'id',
        to: 'en',
        licence: 'Apache-2.0',
        revision: 'c38ef36c843b71177da903442835c3c870975fd6',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_291_338],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 47_674_782],
            ['onnx/decoder_model_merged_quantized.onnx', 54_947_024],
        ],
    },
    {
        from: 'en',
        to: 'id',
        licence: 'Apache-2.0',
        revision: 'b3b41f654c2fb3286d007dee1da7b0f47fd27d82',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_291_338],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 47_674_781],
            ['onnx/decoder_model_merged_quantized.onnx', 54_947_023],
        ],
    },
    {
        from: 'es',
        to: 'en',
        licence: 'Apache-2.0',
        revision: 'eadfd7c658a9d8929ac3b8e996b68a68e2c7d480',
        files: [
            ['config.json', 1_433],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_262_682],
            ['tokenizer_config.json', 282],
            ['onnx/encoder_model_quantized.onnx', 52_899_742],
            ['onnx/decoder_model_merged_quantized.onnx', 60_212_804],
        ],
    },
    {
        from: 'en',
        to: 'es',
        licence: 'Apache-2.0',
        revision: '4b002a4c7edd54a7ced58877258b87f7efd3f892',
        files: [
            ['config.json', 1_468],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_262_682],
            ['tokenizer_config.json', 282],
            ['onnx/encoder_model_quantized.onnx', 52_899_742],
            ['onnx/decoder_model_merged_quantized.onnx', 60_212_804],
        ],
    },
    {
        from: 'fr',
        to: 'en',
        licence: 'Apache-2.0',
        revision: '6b166a182780e118c997879d0ad5be4b53671644',
        files: [
            ['config.json', 1_411],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_637_839],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 50_090_398],
            ['onnx/decoder_model_merged_quantized.onnx', 57_381_512],
        ],
    },
    {
        from: 'en',
        to: 'fr',
        licence: 'Apache-2.0',
        revision: '28726206f80896b90035bd99cccd5cc1e151f916',
        files: [
            ['config.json', 1_411],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_637_839],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 50_090_398],
            ['onnx/decoder_model_merged_quantized.onnx', 57_381_512],
        ],
    },
    {
        from: 'de',
        to: 'en',
        licence: 'Apache-2.0',
        revision: '399dfd68706739fffd503f876093e455ae268a06',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_498_450],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 49_366_942],
            ['onnx/decoder_model_merged_quantized.onnx', 56_652_404],
        ],
    },
    {
        from: 'en',
        to: 'de',
        licence: 'CC-BY-4.0',
        revision: '1ca130c44c4c5441ef16d48aae521a424ab644f7',
        files: [
            ['config.json', 1_411],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_498_450],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 49_366_942],
            ['onnx/decoder_model_merged_quantized.onnx', 56_652_404],
        ],
    },
    {
        from: 'zh',
        to: 'en',
        licence: 'CC-BY-4.0',
        revision: '39d480d52a9ea3065a1f117adfe4dbc55de10e6f',
        files: [
            ['config.json', 1_389],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_381_339],
            ['tokenizer_config.json', 282],
            ['onnx/encoder_model_quantized.onnx', 52_899_742],
            ['onnx/decoder_model_merged_quantized.onnx', 60_212_804],
        ],
    },
    {
        from: 'en',
        to: 'zh',
        licence: 'Apache-2.0',
        revision: '046f55aec303cdee3e0318604406d4df20f1e8ea',
        files: [
            ['config.json', 1_503],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_380_952],
            ['tokenizer_config.json', 282],
            ['onnx/encoder_model_quantized.onnx', 52_899_742],
            ['onnx/decoder_model_merged_quantized.onnx', 60_212_804],
        ],
    },
    {
        from: 'ar',
        to: 'en',
        licence: 'Apache-2.0',
        revision: '09c7556866400dcc53562ba8d7035119e7d9a2c1',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_734_647],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 51_790_238],
            ['onnx/decoder_model_merged_quantized.onnx', 59_094_632],
        ],
    },
    {
        from: 'en',
        to: 'ar',
        licence: 'Apache-2.0',
        revision: '034a684356c19021a187cda4d7f823298b913921',
        files: [
            ['config.json', 1_389],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_748_848],
            ['tokenizer_config.json', 282],
            ['onnx/encoder_model_quantized.onnx', 51_773_854],
            ['onnx/decoder_model_merged_quantized.onnx', 59_078_120],
        ],
    },
    {
        from: 'ru',
        to: 'en',
        licence: 'CC-BY-4.0',
        revision: 'afe8c6c738ec81b6d033fd8f44f9678a639a7c67',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 7_205_388],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 51_628_446],
            ['onnx/decoder_model_merged_quantized.onnx', 58_931_576],
        ],
    },
    {
        from: 'en',
        to: 'ru',
        licence: 'Apache-2.0',
        revision: 'e050376e960175e8ddc5cff85025dc8436cddd68',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 7_205_388],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 51_628_446],
            ['onnx/decoder_model_merged_quantized.onnx', 58_931_576],
        ],
    },
    {
        from: 'nl',
        to: 'en',
        licence: 'Apache-2.0',
        revision: '82c42d95d1508037cbe7172d85fd4e940a2f3584',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_433_167],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 53_937_566],
            ['onnx/decoder_model_merged_quantized.onnx', 61_258_736],
        ],
    },
    {
        from: 'en',
        to: 'nl',
        licence: 'Apache-2.0',
        revision: 'c3a0541231a7329b4492809fc2bd7ab7d2ceb0bc',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 6_433_167],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 53_937_565],
            ['onnx/decoder_model_merged_quantized.onnx', 61_258_735],
        ],
    },
    {
        from: 'ja',
        to: 'en',
        licence: 'Apache-2.0',
        revision: '1a906cfaaf7c8f4193f67f5885c082aa6dbd9d16',
        files: [
            ['config.json', 1_376],
            ['generation_config.json', 293],
            ['tokenizer.json', 5_991_485],
            ['tokenizer_config.json', 280],
            ['onnx/encoder_model_quantized.onnx', 50_705_822],
            ['onnx/decoder_model_merged_quantized.onnx', 58_001_744],
        ],
    },
];

const opus = ({ from, to, licence, revision, files }: Pair): TranslationModel => ({
    downloadId: `translate-${from}-${to}`,
    label: `Opus-MT ${LANGUAGES[from]} to ${LANGUAGES[to]}`,
    repo: `Xenova/opus-mt-${from}-${to}`,
    revision,
    licence,
    source: `https://huggingface.co/Helsinki-NLP/opus-mt-${from}-${to}`,
    author: 'Helsinki-NLP',
    files,
    multilingual: false,
});

export const M2M100: TranslationModel = {
    downloadId: 'translate-m2m100',
    label: 'M2M100, any of these languages to any other',
    repo: 'Xenova/m2m100_418M',
    revision: '9c374f0b7aca709787cea97b047bfbbd1559d177',
    licence: 'MIT',
    source: 'https://huggingface.co/facebook/m2m100_418M',
    author: 'Meta AI',
    files: [
        ['config.json', 908],
        ['generation_config.json', 233],
        ['tokenizer.json', 7_988_527],
        ['tokenizer_config.json', 1_813],
        ['onnx/encoder_model_quantized.onnx', 287_856_370],
        ['onnx/decoder_model_merged_quantized.onnx', 344_128_178],
    ],
    multilingual: true,
};

export const TRANSLATION_MODELS: TranslationModel[] = [...PAIRS.map(opus), M2M100];

/** The models that translate `from` one language `to` another, the small one first. */
export const modelsFor = (from: Language, to: Language): TranslationModel[] => {
    if (from === to) return [];
    const pair = PAIRS.find((entry) => entry.from === from && entry.to === to);
    return pair ? [opus(pair), M2M100] : [M2M100];
};

export const modelSize = (model: TranslationModel) => model.files.reduce((sum, [, bytes]) => sum + bytes, 0);
