/**
 * Everything Xenkio ships or downloads that someone else made. /credits and THIRD_PARTY_NOTICES.md show this
 * list; credits.test.ts keeps both complete. Licences were read on each source's own page or package.
 */
import { enginePath } from '@/lib/engine-path';
import { TRANSLATION_MODELS } from '@/features/translator/models';
import { EMBEDDERS } from '@/features/chat-pdf/models';

export interface Credit {
    name: string;
    licence: string;
    url: string;
    note?: string;
    /** A second document the licence asks us to point to. */
    also?: { label: string; url: string };
}

export interface CreditGroup {
    title: string;
    entries: Credit[];
}

const hf = (repo: string) => `https://huggingface.co/${repo}`;
const gh = (repo: string) => `https://github.com/${repo}`;
const npm = (name: string, licence: string): Credit => ({
    name,
    licence,
    url: `https://www.npmjs.com/package/${name}`,
});
const python = (name: string, licence: string): Credit => ({
    name,
    licence,
    url: `https://pypi.org/project/${name}/`,
});

export const BUILTIN_AI_POLICY = 'https://policies.google.com/terms/generative-ai/use-policy';

const MODELS: Credit[] = [
    { name: 'bert-base-NER (dslim), ONNX', licence: 'MIT', url: hf('Xenova/bert-base-NER') },
    {
        name: 'distilbert-NER (dslim), ONNX',
        licence: 'Apache-2.0',
        url: hf('onnx-community/distilbert-NER-ONNX'),
    },
    ...TRANSLATION_MODELS.map((model) => ({
        name: `${model.label}, ONNX (${model.author})`,
        licence: model.licence,
        url: model.source,
    })),
    ...EMBEDDERS.map((model) => ({ name: model.name, licence: 'Apache-2.0', url: model.source })),
    {
        name: 'LibreOffice (The Document Foundation), WebAssembly build',
        licence: 'MPL-2.0',
        url: 'https://git.libreoffice.org/core',
        also: { label: 'Build scripts', url: 'https://github.com/matbeedotcom/libreoffice-document-converter' },
    },
    {
        name: '@bentopdf/libreoffice-wasm',
        licence: 'MPL-2.0',
        url: 'https://www.npmjs.com/package/@bentopdf/libreoffice-wasm',
    },
    { name: 'Whisper base and small (OpenAI), ONNX', licence: 'Apache-2.0', url: hf('openai/whisper-base') },
    { name: 'Whisper large v3 turbo (OpenAI), ONNX', licence: 'MIT', url: hf('openai/whisper-large-v3-turbo') },
    { name: 'Qwen3 0.6B and 4B (Alibaba Qwen team), ONNX', licence: 'Apache-2.0', url: hf('Qwen/Qwen3-0.6B') },
    {
        name: 'Gemini Nano, Chrome built-in AI (Google)',
        licence: 'Generative AI Prohibited Uses Policy',
        url: BUILTIN_AI_POLICY,
        note: 'Not shipped by Xenkio. Chrome downloads and runs it, where the browser has it.',
    },
    {
        name: 'wespeaker-voxceleb-resnet34-LM (WeSpeaker project)',
        licence: 'CC-BY-4.0',
        url: hf('Wespeaker/wespeaker-voxceleb-resnet34-LM'),
        note: 'Modified: converted to ONNX.',
        also: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    },
    { name: 'Pix2Text MFR and MFR 1.5 (breezedeus)', licence: 'MIT', url: hf('breezedeus/pix2text-mfr') },
    { name: 'BiRefNet lite (Zheng Peng and others), ONNX', licence: 'MIT', url: hf('ZhengPeng7/BiRefNet_lite') },
    {
        name: 'Real-ESRGAN (Xintao Wang and others)',
        licence: 'BSD-3-Clause',
        url: gh('xinntao/Real-ESRGAN'),
        note: 'Modified: converted to 16-bit ONNX.',
    },
    {
        name: 'RealPLKSR (dslisleedh/PLKSR, darktable ONNX export)',
        licence: 'MIT',
        url: gh('dslisleedh/PLKSR'),
        note: 'Modified: converted to 16-bit ONNX.',
    },
    { name: 'LaMa (OpenCV ONNX export)', licence: 'Apache-2.0', url: hf('opencv/inpainting_lama') },
    {
        name: 'Stable Diffusion Inpainting (Runway and Stability AI), ONNX',
        licence: 'CreativeML OpenRAIL-M',
        url: hf('stable-diffusion-v1-5/stable-diffusion-inpainting'),
        note: 'Modified: the 16-bit ONNX export by jdp8, with its CLIP ViT-L/14 text encoder (OpenAI, MIT) and tokenizer. AI Extend Photo uses a prompt encoded once ahead of time; AI Sketch to Image downloads the text encoder to read your description. The licence forbids unlawful, harmful, harassing, defamatory and deceptive uses; its full list of restrictions applies to everyone who uses the model.',
        also: { label: 'Licence text', url: 'https://huggingface.co/spaces/CompVis/stable-diffusion-license' },
    },
    {
        name: 'MI-GAN (Picsart AI Research)',
        licence: 'MIT',
        url: gh('Picsart-AI-Research/MI-GAN'),
        note: 'Modified: converted to 16-bit ONNX.',
    },
    {
        name: 'RIFE 4.9 and 4.17 lite (hzwer, Practical-RIFE), ONNX',
        licence: 'MIT',
        url: gh('hzwer/Practical-RIFE'),
        note: 'Modified: converted to ONNX. The files are the 4.9 export by edgetools and the 4.17 lite export by archgod94.',
        also: { label: 'RIFE (ECCV 2022)', url: gh('hzwer/ECCV2022-RIFE') },
    },
    {
        name: 'NAFNet for deblurring and denoising (megvii-research), ONNX',
        licence: 'MIT',
        url: gh('megvii-research/NAFNet'),
        note: 'Modified: exported to ONNX by kurzemnieks (blur, width 64) and by litert-community and mlboydaisuke (noise, width 32, 16-bit), all MIT. Trained on the GOPRO_Large dataset (CC BY 4.0, Seungjun Nah and others) and the SIDD dataset (MIT, Abdelrahman Abdelhamed and others).',
        also: { label: 'GOPRO_Large dataset, CC BY 4.0', url: 'https://seungjunnah.github.io/Datasets/gopro.html' },
    },
    {
        name: 'DDColor (piddnad and others), ONNX',
        licence: 'Apache-2.0',
        url: gh('piddnad/DDColor'),
        note: 'Modified: the published DDColor-T, DDColor-L (paper) and DDColor-L (artistic) weights exported to 16-bit ONNX for WebGPU, with normalisation kept at 32-bit. Trained on ImageNet; the artistic weights also on private data with many artistic images.',
        also: { label: 'DDColor (ICCV 2023)', url: 'https://arxiv.org/abs/2212.11613' },
    },
    {
        name: 'LivePortrait (Kuaishou Visual Generation and Interaction Center), ONNX',
        licence: 'MIT',
        url: gh('KlingAIResearch/LivePortrait'),
        note: "Modified: the FasterLivePortrait ONNX exports by warmshao (MIT), with the warper's 5D GridSample rewritten as 4D for WebGPU and the warper and motion models stored as 16-bit. The InsightFace models LivePortrait uses are not included.",
        also: { label: 'FasterLivePortrait ONNX', url: hf('warmshao/FasterLivePortrait') },
    },
    { name: 'YuNet (Shiqi Yu, OpenCV Zoo)', licence: 'MIT', url: hf('opencv/face_detection_yunet') },
    {
        name: 'SlimSAM-77 and Segment Anything ViT-B (Meta AI), ONNX',
        licence: 'Apache-2.0',
        url: hf('Xenova/slimsam-77-uniform'),
        also: { label: 'SAM ViT-B', url: hf('Xenova/sam-vit-base') },
    },
    {
        name: 'Depth Anything V2 Small, ONNX',
        licence: 'Apache-2.0',
        url: hf('onnx-community/depth-anything-v2-small'),
    },
    {
        name: 'Kokoro-82M (hexgrad), ONNX',
        licence: 'Apache-2.0',
        url: hf('onnx-community/Kokoro-82M-v1.0-ONNX'),
        note: 'Its training audio includes the SIWIS French Speech Synthesis Database (CC BY 4.0, https://datashare.ed.ac.uk/handle/10283/2353) and tnc from Koniwa (CC BY 3.0, https://github.com/koniwa/koniwa).',
    },
    {
        name: 'VoxCPM2 (OpenBMB), ONNX WebGPU port (danyalmalik)',
        licence: 'Apache-2.0',
        url: hf('danyalmalik/VoxCPM2-ONNX-WebGPU'),
        note: 'Modified: the port converts the weights to 4-bit and 8-bit ONNX, so its speech differs slightly from the original model, https://huggingface.co/openbmb/VoxCPM2. It must not be used to impersonate people, for fraud or for disinformation, and speech made with it should be labelled as AI-made.',
    },
    {
        name: 'o200k_base and cl100k_base encodings (OpenAI tiktoken)',
        licence: 'MIT',
        url: gh('openai/tiktoken'),
    },
    { name: 'DeepSeek R1 tokenizer', licence: 'MIT', url: hf('deepseek-ai/DeepSeek-R1') },
    { name: 'Phi-4 tokenizer (Microsoft)', licence: 'MIT', url: hf('microsoft/phi-4') },
    {
        name: 'Mistral Nemo tokenizer (Mistral AI)',
        licence: 'Apache-2.0',
        url: hf('mistralai/Mistral-Nemo-Instruct-2407'),
    },
    { name: 'GTCRN (Xiaobin Rong)', licence: 'MIT', url: gh('Xiaobin-Rong/gtcrn') },
    {
        name: 'Open-Unmix UMX-HQ vocals (Inria, ONNX export by MixDirective)',
        licence: 'MIT',
        url: 'https://zenodo.org/records/3370489',
    },
    {
        name: 'Open-Unmix UMX-HQ drums, bass and other (Inria, ONNX exports by MixDirective)',
        licence: 'MIT',
        url: 'https://zenodo.org/records/3370489',
    },
    {
        name: 'HTDemucs (Meta AI, ONNX conversion by smank)',
        licence: 'MIT',
        url: hf('smank/htdemucs-onnx'),
    },
    {
        name: 'Mel-Band RoFormer Duality student (musetric, distilled from Aname-Tommy)',
        licence: 'Apache-2.0',
        url: hf('musetric/mel-band-roformer-duality-student-onnx'),
    },
    {
        name: 'MediaPipe Face Landmarker (Google)',
        licence: 'Apache-2.0',
        url: 'https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker',
    },
    {
        name: 'MediaPipe Handpose (Google)',
        licence: 'Apache-2.0',
        url: 'https://www.kaggle.com/models/mediapipe/handpose-3d',
    },
    {
        name: 'Tesseract language data',
        licence: 'Apache-2.0',
        url: gh('tesseract-ocr/tessdata_best'),
    },
];

const ENGINES: Credit[] = [
    {
        name: 'MuPDF (Artifex)',
        licence: 'AGPL-3.0-or-later',
        url: '/vendor/mupdf/LICENSE-mupdf.txt',
    },
    {
        name: 'FFmpeg core (@ffmpeg/core 0.12.9, with x264, x265 and other libraries)',
        licence: 'GPL-2.0-or-later',
        url: '/vendor/ffmpeg/LICENSE-ffmpeg-core-GPL-2.0.txt',
        note: 'Source: https://github.com/ffmpegwasm/ffmpeg.wasm',
    },
    { name: 'ffmpeg.wasm wrapper', licence: 'MIT', url: '/vendor/ffmpeg/LICENSE-ffmpeg.wasm.txt' },
    {
        name: 'Tesseract and tesseract.js',
        licence: 'Apache-2.0',
        url: '/vendor/tesseract/LICENSE-tesseract-core.txt',
    },
    { name: 'Leptonica (inside Tesseract)', licence: 'BSD-2-Clause', url: '/vendor/tesseract/LICENSE-leptonica.txt' },
    { name: 'MozJPEG', licence: 'IJG, BSD-3-Clause and Zlib', url: '/vendor/mozjpeg/LICENSE-mozjpeg.txt' },
    { name: 'libavif', licence: 'BSD-2-Clause', url: '/vendor/avif/LICENSE-libavif.txt' },
    {
        name: 'libaom',
        licence: 'BSD-2-Clause and AOM Patent License 1.0',
        url: '/vendor/avif/LICENSE-libaom.txt',
        also: { label: 'Patent licence', url: '/vendor/avif/PATENTS-libaom.txt' },
    },
    {
        name: 'gifski (ImageOptim), built to WebAssembly by gifski-wasm',
        licence: 'AGPL-3.0-or-later',
        url: '/vendor/gifski/LICENSE-gifski.txt',
        note: 'Source: github.com/ImageOptim/gifski and github.com/jamsinclair/gifski-wasm.',
    },
    { name: 'libjxl', licence: 'BSD-3-Clause', url: '/vendor/jxl/LICENSE-libjxl.txt' },
    { name: 'Highway (inside libjxl)', licence: 'Apache-2.0 or BSD-3-Clause', url: '/vendor/jxl/LICENSE-highway.txt' },
    { name: 'Brotli (inside libjxl)', licence: 'MIT', url: '/vendor/jxl/LICENSE-brotli.txt' },
    { name: 'skcms (inside libjxl)', licence: 'BSD-3-Clause', url: '/vendor/jxl/LICENSE-skcms.txt' },
    { name: 'sql.js (SQLite built to WebAssembly)', licence: 'MIT', url: '/vendor/sqlite/LICENSE-sqljs.txt' },
    { name: 'SQLite (inside sql.js)', licence: 'Public domain', url: 'https://sqlite.org/copyright.html' },
    { name: 'VTracer', licence: 'MIT', url: '/vendor/vtracer/LICENSE-vtracer.txt' },
    { name: 'HarfBuzz', licence: 'MIT', url: '/vendor/font/LICENSE-harfbuzzjs.txt' },
    { name: 'WOFF2 (with Brotli)', licence: 'MIT', url: '/vendor/font/LICENSE-woff2.txt' },
    {
        name: 'archive-wasm (libarchive built to WebAssembly)',
        licence: 'GPL-3.0-or-later',
        url: 'https://github.com/spacedriveapp/archive-wasm',
    },
    {
        name: 'libarchive (inside archive-wasm)',
        licence: 'BSD-2-Clause',
        url: 'https://github.com/libarchive/libarchive/blob/v3.7.7/COPYING',
    },
    {
        name: 'Mbed TLS (inside archive-wasm)',
        licence: 'Apache-2.0 or GPL-2.0-or-later',
        url: 'https://github.com/Mbed-TLS/mbedtls/blob/v3.6.2/LICENSE',
    },
    {
        name: 'LZO (inside archive-wasm)',
        licence: 'GPL-2.0-or-later',
        url: 'https://www.oberhumer.com/opensource/lzo/',
    },
    {
        name: 'LZ4 library (inside archive-wasm)',
        licence: 'BSD-2-Clause',
        url: 'https://github.com/lz4/lz4/blob/v1.10.0/lib/LICENSE',
    },
    {
        name: 'Zstandard (inside archive-wasm)',
        licence: 'BSD-3-Clause',
        url: 'https://github.com/facebook/zstd/blob/v1.5.7/LICENSE',
    },
    {
        name: 'liblzma, zlib and bzip2 (inside archive-wasm)',
        licence: '0BSD, Zlib and bzip2 licence',
        url: 'https://github.com/tukaani-project/xz/blob/v5.6.4/COPYING',
    },
    { name: 'DuckDB', licence: 'MIT', url: '/vendor/duckdb/LICENSE-duckdb.txt' },
    {
        name: 'Apache Arrow (inside DuckDB-Wasm)',
        licence: 'Apache-2.0',
        url: '/vendor/duckdb/NOTICE-apache-arrow.txt',
    },
    { name: 'ONNX Runtime Web', licence: 'MIT', url: gh('microsoft/onnxruntime') },
    {
        name: 'eSpeak NG (inside phonemizer)',
        licence: 'GPL-3.0-or-later',
        url: gh('espeak-ng/espeak-ng'),
        note: 'Turns text into sounds for Kokoro. Build source: https://github.com/xenova/phonemizer.js',
    },
    { name: 'RNNoise (Xiph.Org)', licence: 'BSD-3-Clause', url: gh('xiph/rnnoise') },
    { name: 'PDF.js', licence: 'Apache-2.0', url: '/vendor/pdfjs/LICENSE-pdfjs.txt' },
    { name: 'gif.js worker', licence: 'MIT', url: gh('jnordberg/gif.js') },
    { name: 'Pyodide', licence: 'MPL-2.0', url: gh('pyodide/pyodide') },
    { name: 'CPython (inside Pyodide)', licence: 'PSF-2.0', url: 'https://docs.python.org/3/license.html' },
    {
        name: 'OpenSSL 1.1.1 (inside Pyodide)',
        licence: 'OpenSSL and SSLeay licences',
        url: 'https://openssl-library.org/source/license/',
    },
    python('micropip', 'MPL-2.0'),
    python('packaging', 'Apache-2.0 or BSD-2-Clause'),
    python('typing_extensions', 'PSF-2.0'),
    python('pdfminer.six', 'MIT'),
    python('pdfplumber', 'MIT'),
    python('pypdf', 'BSD-3-Clause'),
    python('python-docx', 'MIT'),
    python('python-pptx', 'MIT'),
    python('openpyxl', 'MIT'),
    python('et_xmlfile', 'MIT'),
    python('XlsxWriter', 'BSD-2-Clause'),
    python('xlrd', 'BSD'),
    python('striprtf', 'BSD-3-Clause'),
    python('markitdown', 'MIT'),
    python('markdownify', 'MIT'),
    python('mammoth', 'BSD-2-Clause'),
    python('cobble', 'BSD'),
    python('magika', 'Apache-2.0'),
    python('defusedxml', 'PSF'),
    python('charset-normalizer', 'MIT'),
    python('cryptography', 'Apache-2.0 or BSD-3-Clause'),
    python('cffi', 'MIT-0'),
    python('pycparser', 'BSD-3-Clause'),
    python('pillow', 'MIT-CMU'),
    python('lxml', 'BSD-3-Clause'),
    python('beautifulsoup4', 'MIT'),
    python('soupsieve', 'MIT'),
    python('numpy', 'BSD-3-Clause and others'),
    python('pandas', 'BSD-3-Clause'),
    python('python-dateutil', 'BSD-3-Clause or Apache-2.0'),
    python('pytz', 'MIT'),
    python('requests', 'Apache-2.0'),
    python('urllib3', 'MIT'),
    python('idna', 'BSD-3-Clause'),
    python('certifi', 'MPL-2.0'),
    python('click', 'BSD-3-Clause'),
    python('six', 'MIT'),
];

const LIBRARIES: Credit[] = [
    npm('@dnd-kit/core', 'MIT'),
    npm('@dnd-kit/sortable', 'MIT'),
    npm('@dnd-kit/utilities', 'MIT'),
    npm('@duckdb/duckdb-wasm', 'MIT'),
    npm('@expo-google-fonts/gabarito', 'MIT and OFL-1.1'),
    npm('@expo-google-fonts/source-serif-4', 'MIT and OFL-1.1'),
    npm('@ffmpeg/ffmpeg', 'MIT'),
    npm('@ffmpeg/util', 'MIT'),
    { name: '@gsap/react', licence: 'GSAP Standard "No Charge" License', url: 'https://gsap.com/standard-license' },
    npm('@huggingface/transformers', 'Apache-2.0'),
    npm('@jsquash/avif', 'Apache-2.0'),
    npm('@jsquash/jpeg', 'Apache-2.0'),
    npm('@jsquash/jxl', 'Apache-2.0'),
    npm('@mediapipe/hands', 'Apache-2.0'),
    npm('@mediapipe/tasks-vision', 'Apache-2.0'),
    npm('@noble/ciphers', 'MIT'),
    npm('@noble/hashes', 'MIT'),
    npm('@pdf-lib/fontkit', 'MIT'),
    npm('@phosphor-icons/react', 'MIT'),
    npm('@radix-ui/react-checkbox', 'MIT'),
    npm('@radix-ui/react-dialog', 'MIT'),
    npm('@radix-ui/react-dropdown-menu', 'MIT'),
    npm('@radix-ui/react-hover-card', 'MIT'),
    npm('@radix-ui/react-label', 'MIT'),
    npm('@radix-ui/react-select', 'MIT'),
    npm('@radix-ui/react-slider', 'MIT'),
    npm('@radix-ui/react-slot', 'MIT'),
    npm('@radix-ui/react-switch', 'MIT'),
    npm('@radix-ui/react-tabs', 'MIT'),
    npm('@radix-ui/react-tooltip', 'MIT'),
    npm('@shiguredo/rnnoise-wasm', 'Apache-2.0'),
    npm('@tensorflow-models/hand-pose-detection', 'Apache-2.0'),
    npm('@tensorflow/tfjs', 'Apache-2.0'),
    npm('@tensorflow/tfjs-backend-webgl', 'Apache-2.0'),
    npm('@tensorflow/tfjs-converter', 'Apache-2.0'),
    npm('@tensorflow/tfjs-core', 'Apache-2.0'),
    npm('age-encryption', 'BSD-3-Clause'),
    npm('archive-wasm', 'GPL-3.0-or-later'),
    npm('browser-image-compression', 'MIT'),
    npm('class-variance-authority', 'Apache-2.0'),
    npm('client-zip', 'MIT'),
    npm('clsx', 'MIT'),
    npm('crypto-js', 'MIT'),
    npm('date-fns', 'MIT'),
    npm('diff', 'BSD-3-Clause'),
    npm('docx-preview', 'Apache-2.0'),
    npm('exifr', 'MIT'),
    npm('file-saver', 'MIT'),
    npm('file-selector', 'MIT'),
    npm('fuse.js', 'Apache-2.0'),
    npm('gif.js', 'MIT'),
    { name: 'gsap', licence: 'GSAP Standard "No Charge" License', url: 'https://gsap.com/standard-license' },
    npm('hash-wasm', 'MIT'),
    npm('heic2any', 'MIT'),
    npm('html2canvas', 'MIT'),
    npm('imagetracerjs', 'Unlicense'),
    npm('jose', 'MIT'),
    npm('js-yaml', 'MIT'),
    npm('jsbarcode', 'MIT'),
    npm('js-tiktoken', 'MIT'),
    npm('jspdf', 'MIT'),
    npm('jsqr', 'Apache-2.0'),
    npm('gifski-wasm', 'AGPL-3.0-or-later'),
    npm('jszip', 'MIT or GPL-3.0-or-later'),
    npm('kokoro-js', 'Apache-2.0'),
    npm('leaflet', 'BSD-2-Clause'),
    npm('lenis', 'MIT'),
    npm('katex', 'MIT'),
    npm('marked', 'MIT'),
    npm('mediabunny', 'MPL-2.0'),
    npm('motion', 'MIT'),
    npm('mp4box', 'BSD-3-Clause'),
    npm('mupdf', 'AGPL-3.0-or-later'),
    npm('next', 'MIT'),
    npm('onnxruntime-common', 'MIT'),
    npm('onnxruntime-web', 'MIT'),
    { name: 'onnxruntime-web-next', licence: 'MIT', url: 'https://www.npmjs.com/package/onnxruntime-web/v/1.31.1' },
    npm('openpgp', 'LGPL-3.0-or-later'),
    npm('phonemizer', 'Apache-2.0 (contains eSpeak NG, GPL-3.0-or-later)'),
    npm('pdf-lib', 'MIT'),
    npm('pdfjs-dist', 'Apache-2.0'),
    npm('peerjs', 'MIT'),
    npm('posthog-js', 'Apache-2.0 and MIT'),
    npm('qrcode.react', 'ISC'),
    npm('react', 'MIT'),
    npm('react-dom', 'MIT'),
    npm('react-dropzone', 'MIT'),
    npm('react-image-crop', 'ISC'),
    npm('recharts', 'MIT'),
    npm('sonner', 'MIT'),
    npm('sql-formatter', 'MIT'),
    npm('@visioncortex/vtracer', 'MIT OR Apache-2.0'),
    npm('harfbuzzjs', 'MIT'),
    npm('sql.js', 'MIT'),
    npm('wawoff2', 'MIT'),
    npm('svgo', 'MIT'),
    npm('tailwind-merge', 'MIT'),
    npm('@yume-chan/adb', 'MIT'),
    npm('@yume-chan/adb-credential-web', 'MIT'),
    npm('@yume-chan/adb-daemon-webusb', 'MIT'),
    npm('@yume-chan/stream-extra', 'MIT'),
    npm('android-fastboot', 'MIT'),
    npm('tesseract.js', 'Apache-2.0'),
    npm('utif', 'MIT'),
    npm('uuid', 'MIT'),
    npm('wasm-feature-detect', 'Apache-2.0'),
    npm('xlsx', 'Apache-2.0'),
    npm('zod', 'MIT'),
];

const FONTS: Credit[] = [
    { name: 'Gabarito', licence: 'OFL-1.1', url: '/fonts/captions/OFL.txt' },
    {
        name: 'Source Serif 4 (Adobe)',
        licence: 'OFL-1.1',
        url: enginePath('/vendor/cv-fonts/LICENSE-source-serif-4.txt'),
    },
    { name: 'JetBrains Mono', licence: 'OFL-1.1', url: gh('JetBrains/JetBrainsMono') },
    {
        name: 'Font Pairing and Sign PDF typefaces, from Google Fonts',
        licence: 'OFL-1.1 or Apache-2.0',
        url: 'https://fonts.google.com',
    },
    {
        name: 'Liberation and Foxit fonts (used by PDF.js)',
        licence: 'OFL-1.1 and BSD-3-Clause',
        url: gh('mozilla/pdf.js/tree/master/external'),
    },
];

const CODE: Credit[] = [
    {
        name: 'YuNet post-processing, ported from OpenCV FaceDetectorYN',
        licence: 'Apache-2.0',
        url: gh('opencv/opencv'),
        note: 'Modified: rewritten in TypeScript. Copyright OpenCV authors.',
    },
    {
        name: 'Video Telemetry Map by Tio Haidar',
        licence: 'Used with permission',
        url: gh('atiohaidar/video-telemetry-map'),
    },
];

const PHOTOS: Credit[] = [
    {
        name: 'Rocky Coastal, StockSnap',
        licence: 'CC0-1.0',
        url: 'https://stocksnap.io/photo/rocky-coastal-5YJ319ZRIV',
        note: 'The object eraser sample photo, cropped. The photo without the man was made with Xenkio.',
    },
    {
        name: 'Bruce McCandless Floating Free, NASA',
        licence: 'Public domain',
        url: 'https://www.nasa.gov/image-article/astronaut-bruce-mccandless-floating-free/',
        note: 'The sample photo. The cutout and the photo without the astronaut were made with Xenkio.',
    },
];

export const CREDIT_GROUPS: CreditGroup[] = [
    { title: 'Models', entries: MODELS },
    { title: 'Engines', entries: ENGINES },
    { title: 'Libraries', entries: LIBRARIES },
    { title: 'Fonts', entries: FONTS },
    { title: 'Ported code', entries: CODE },
    { title: 'Photos', entries: PHOTOS },
];

export const ARTWORK_NOTE = 'The artwork in public/art and og-image.jpg is original work made for Xenkio.';
export const TRADEMARK_NOTE = 'Xenkio is not affiliated with the brands named in tool titles.';
