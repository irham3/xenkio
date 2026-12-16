/** Sizes and revisions as listed on Hugging Face, 2026-12-17. */
export interface Embedder {
    id: 'english' | 'multilingual';
    label: string;
    repo: string;
    revision: string;
    downloadId: string;
    name: string;
    source: string;
    files: [string, number][];
    /** A passage less like the question than this does not count as found. Measured, see plans/032. */
    threshold: number;
}

export const EMBEDDERS: Embedder[] = [
    {
        id: 'english',
        label: 'English',
        repo: 'Xenova/all-MiniLM-L6-v2',
        revision: '751bff37182d3f1213fa05d7196b954e230abad9',
        downloadId: 'search-english',
        name: 'all-MiniLM-L6-v2, ONNX (sentence-transformers)',
        source: 'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2',
        files: [
            ['config.json', 650],
            ['tokenizer.json', 711_661],
            ['tokenizer_config.json', 366],
            ['onnx/model_quantized.onnx', 22_972_370],
        ],
        threshold: 0.3,
    },
    {
        id: 'multilingual',
        label: 'Indonesian and other languages',
        repo: 'Xenova/paraphrase-multilingual-MiniLM-L12-v2',
        revision: '2c4055b12046f11709e9df2c122e59ffbdc2f900',
        downloadId: 'search-multilingual',
        name: 'paraphrase-multilingual-MiniLM-L12-v2, ONNX (sentence-transformers)',
        source: 'https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
        files: [
            ['config.json', 673],
            ['tokenizer.json', 17_082_913],
            ['tokenizer_config.json', 496],
            ['onnx/model_quantized.onnx', 118_308_126],
        ],
        threshold: 0.3,
    },
];
