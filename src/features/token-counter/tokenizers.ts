/**
 * The tokenizers offered. Llama and Gemma are left out: their tokenizer files come with their makers' own
 * terms of use.
 */
interface Base {
    id: string;
    name: string;
    /** Which models count this way. */
    detail: string;
    licence: string;
}

/** An OpenAI encoding, shipped with this site and loaded when chosen. */
export interface TiktokenTokenizer extends Base {
    kind: 'tiktoken';
    encoding: 'o200k_base' | 'cl100k_base';
    bytes: number;
}

/** A tokenizer.json from Hugging Face, saved with a download button first. */
export interface HubTokenizer extends Base {
    kind: 'hub';
    repo: string;
    revision: string;
    files: [string, number][];
}

export type Tokenizer = TiktokenTokenizer | HubTokenizer;

export const TOKENIZERS: Tokenizer[] = [
    {
        kind: 'tiktoken',
        id: 'o200k',
        name: 'OpenAI o200k_base',
        detail: 'GPT-4o, GPT-4.1 and GPT-5 models',
        licence: 'MIT',
        encoding: 'o200k_base',
        bytes: 2_325_563,
    },
    {
        kind: 'tiktoken',
        id: 'cl100k',
        name: 'OpenAI cl100k_base',
        detail: 'GPT-4 and GPT-3.5 Turbo',
        licence: 'MIT',
        encoding: 'cl100k_base',
        bytes: 1_090_808,
    },
    {
        kind: 'hub',
        id: 'qwen3',
        name: 'Qwen3',
        detail: 'Alibaba Qwen3 models',
        licence: 'Apache-2.0',
        repo: 'Qwen/Qwen3-0.6B',
        revision: 'c1899de289a04d12100db370d81485cdf75e47ca',
        files: [
            ['tokenizer.json', 11_422_654],
            ['tokenizer_config.json', 9_732],
        ],
    },
    {
        kind: 'hub',
        id: 'deepseek',
        name: 'DeepSeek R1',
        detail: 'The R1 reasoning model, not its smaller distills',
        licence: 'MIT',
        repo: 'deepseek-ai/DeepSeek-R1',
        revision: '56d4cbbb4d29f4355bab4b9a39ccb717a14ad5ad',
        files: [
            ['tokenizer.json', 7_847_602],
            ['tokenizer_config.json', 3_594],
        ],
    },
    {
        kind: 'hub',
        id: 'phi4',
        name: 'Phi-4',
        detail: 'Microsoft Phi-4',
        licence: 'MIT',
        repo: 'microsoft/phi-4',
        revision: '2db69c1c3e91a05d2c64a3185acfbaf36f744e25',
        files: [
            ['tokenizer.json', 4_253_055],
            ['tokenizer_config.json', 17_737],
        ],
    },
    {
        kind: 'hub',
        id: 'mistral-nemo',
        name: 'Mistral Nemo',
        detail: 'Mistral Nemo 12B',
        licence: 'Apache-2.0',
        repo: 'mistralai/Mistral-Nemo-Instruct-2407',
        revision: '04d8a90549d23fc6bd7f642064003592df51e9b3',
        files: [
            ['tokenizer.json', 9_264_445],
            ['tokenizer_config.json', 181_297],
        ],
    },
];

export const tokenizerDownloadId = (id: string) => `tokenizer-${id}`;
