# Third-party notices

Xenkio is licensed under AGPL-3.0 (see [LICENSE](LICENSE)). It ships or downloads the work below, each under its own licence. The same list is on <https://xenkio.com/credits>.

The artwork in public/art and og-image.jpg is original work made for Xenkio. Xenkio is not affiliated with the brands named in tool titles.

## Models

- [bert-base-NER (dslim), ONNX](https://huggingface.co/Xenova/bert-base-NER): MIT
- [distilbert-NER (dslim), ONNX](https://huggingface.co/onnx-community/distilbert-NER-ONNX): Apache-2.0
- [Opus-MT Indonesian to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-id-en): Apache-2.0
- [Opus-MT English to Indonesian, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-id): Apache-2.0
- [Opus-MT Spanish to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-es-en): Apache-2.0
- [Opus-MT English to Spanish, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-es): Apache-2.0
- [Opus-MT French to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-fr-en): Apache-2.0
- [Opus-MT English to French, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-fr): Apache-2.0
- [Opus-MT German to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-de-en): Apache-2.0
- [Opus-MT English to German, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-de): CC-BY-4.0
- [Opus-MT Chinese to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-zh-en): CC-BY-4.0
- [Opus-MT English to Chinese, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-zh): Apache-2.0
- [Opus-MT Arabic to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-ar-en): Apache-2.0
- [Opus-MT English to Arabic, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-ar): Apache-2.0
- [Opus-MT Russian to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-ru-en): CC-BY-4.0
- [Opus-MT English to Russian, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-ru): Apache-2.0
- [Opus-MT Dutch to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-nl-en): Apache-2.0
- [Opus-MT English to Dutch, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-en-nl): Apache-2.0
- [Opus-MT Japanese to English, ONNX (Helsinki-NLP)](https://huggingface.co/Helsinki-NLP/opus-mt-ja-en): Apache-2.0
- [M2M100, any of these languages to any other, ONNX (Meta AI)](https://huggingface.co/facebook/m2m100_418M): MIT
- [all-MiniLM-L6-v2, ONNX (sentence-transformers)](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2): Apache-2.0
- [paraphrase-multilingual-MiniLM-L12-v2, ONNX (sentence-transformers)](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2): Apache-2.0
- [LibreOffice (The Document Foundation), WebAssembly build](https://git.libreoffice.org/core): MPL-2.0 [Build scripts](https://github.com/matbeedotcom/libreoffice-document-converter)
- [@bentopdf/libreoffice-wasm](https://www.npmjs.com/package/@bentopdf/libreoffice-wasm): MPL-2.0
- [Whisper base and small (OpenAI), ONNX](https://huggingface.co/openai/whisper-base): Apache-2.0
- [Whisper large v3 turbo (OpenAI), ONNX](https://huggingface.co/openai/whisper-large-v3-turbo): MIT
- [Qwen3 0.6B and 4B (Alibaba Qwen team), ONNX](https://huggingface.co/Qwen/Qwen3-0.6B): Apache-2.0
- [Gemini Nano, Chrome built-in AI (Google)](https://policies.google.com/terms/generative-ai/use-policy): Generative AI Prohibited Uses Policy. Not shipped by Xenkio. Chrome downloads and runs it, where the browser has it.
- [wespeaker-voxceleb-resnet34-LM (WeSpeaker project)](https://huggingface.co/Wespeaker/wespeaker-voxceleb-resnet34-LM): CC-BY-4.0. Modified: converted to ONNX. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Pix2Text MFR and MFR 1.5 (breezedeus)](https://huggingface.co/breezedeus/pix2text-mfr): MIT
- [BiRefNet lite (Zheng Peng and others), ONNX](https://huggingface.co/ZhengPeng7/BiRefNet_lite): MIT
- [Real-ESRGAN (Xintao Wang and others)](https://github.com/xinntao/Real-ESRGAN): BSD-3-Clause. Modified: converted to 16-bit ONNX.
- [RealPLKSR (dslisleedh/PLKSR, darktable ONNX export)](https://github.com/dslisleedh/PLKSR): MIT. Modified: converted to 16-bit ONNX.
- [LaMa (OpenCV ONNX export)](https://huggingface.co/opencv/inpainting_lama): Apache-2.0
- [Stable Diffusion Inpainting (Runway and Stability AI), ONNX](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-inpainting): CreativeML OpenRAIL-M ([licence](https://huggingface.co/spaces/CompVis/stable-diffusion-license)). Modified: the 16-bit ONNX export by [jdp8](https://huggingface.co/jdp8/sd-inpainting-onnx-notune-fp16). The weights are downloaded from there by the user's browser, not redistributed here. The prompt embeddings in `public/models/extend-photo/` were computed with the model's CLIP ViT-L/14 text encoder (OpenAI, MIT); AI Sketch to Image downloads that text encoder and its tokenizer from the same export. Attachment A of the licence restricts use: no unlawful use, harm to minors, harmful disinformation, harassment or defamation, harmful personal data, or the other listed uses, and every user of the model must follow it.
- [MI-GAN (Picsart AI Research)](https://github.com/Picsart-AI-Research/MI-GAN): MIT. Modified: converted to 16-bit ONNX.
- [RIFE 4.9 and 4.17 lite (hzwer, Practical-RIFE), ONNX](https://github.com/hzwer/Practical-RIFE): MIT. Modified: converted to ONNX. The files are the 4.9 export by edgetools and the 4.17 lite export by archgod94 ([RIFE, ECCV 2022](https://github.com/hzwer/ECCV2022-RIFE)).
- [NAFNet for deblurring and denoising (megvii-research), ONNX](https://github.com/megvii-research/NAFNet): MIT. Modified: exported to ONNX by kurzemnieks (blur, width 64) and by litert-community and mlboydaisuke (noise, width 32, 16-bit), all MIT. Trained on the GOPRO_Large dataset ([CC BY 4.0](https://seungjunnah.github.io/Datasets/gopro.html), Seungjun Nah and others) and the SIDD dataset (MIT, Abdelrahman Abdelhamed and others).
- [DDColor (piddnad and others), ONNX](https://github.com/piddnad/DDColor): Apache-2.0. Modified: the published DDColor-T, DDColor-L (paper) and DDColor-L (artistic) weights exported to 16-bit ONNX for WebGPU, with normalisation kept at 32-bit. Trained on ImageNet; the artistic weights also on private data with many artistic images. The licence text is in public/models/colorize-photo/LICENSE-DDColor.txt.
- [LivePortrait (Kuaishou Visual Generation and Interaction Center), ONNX](https://github.com/KlingAIResearch/LivePortrait): MIT. Modified: the [FasterLivePortrait ONNX exports](https://huggingface.co/warmshao/FasterLivePortrait) by warmshao (MIT), with the warper's 5D GridSample rewritten as 4D for WebGPU and the warper and motion models stored as 16-bit, by scripts/open-eyes-models. The InsightFace models LivePortrait uses are not included. The licence text is in public/models/fix-closed-eyes/LICENSE-LivePortrait.txt.
- [YuNet (Shiqi Yu, OpenCV Zoo)](https://huggingface.co/opencv/face_detection_yunet): MIT
- [SlimSAM-77 and Segment Anything ViT-B (Meta AI), ONNX](https://huggingface.co/Xenova/slimsam-77-uniform): Apache-2.0 ([SAM ViT-B](https://huggingface.co/Xenova/sam-vit-base))
- [Depth Anything V2 Small, ONNX](https://huggingface.co/onnx-community/depth-anything-v2-small): Apache-2.0
- [Kokoro-82M (hexgrad), ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX): Apache-2.0. Its training audio includes the SIWIS French Speech Synthesis Database ([CC BY 4.0](https://datashare.ed.ac.uk/handle/10283/2353)) and tnc from Koniwa ([CC BY 3.0](https://github.com/koniwa/koniwa)).
- [VoxCPM2 (OpenBMB), ONNX WebGPU port (danyalmalik)](https://huggingface.co/danyalmalik/VoxCPM2-ONNX-WebGPU): Apache-2.0. Modified: the port converts the weights to 4-bit and 8-bit ONNX, so its speech differs slightly from the original model ([VoxCPM2](https://huggingface.co/openbmb/VoxCPM2)). Its authors forbid impersonation, fraud and disinformation, and ask that speech made with it be labelled as AI-made.
- [o200k_base and cl100k_base encodings (OpenAI tiktoken)](https://github.com/openai/tiktoken): MIT
- [DeepSeek R1 tokenizer](https://huggingface.co/deepseek-ai/DeepSeek-R1): MIT
- [Phi-4 tokenizer (Microsoft)](https://huggingface.co/microsoft/phi-4): MIT
- [Mistral Nemo tokenizer (Mistral AI)](https://huggingface.co/mistralai/Mistral-Nemo-Instruct-2407): Apache-2.0
- [GTCRN (Xiaobin Rong)](https://github.com/Xiaobin-Rong/gtcrn): MIT
- [Open-Unmix UMX-HQ vocals (Inria, ONNX export by MixDirective)](https://zenodo.org/records/3370489): MIT
- [Open-Unmix UMX-HQ drums, bass and other (Inria, ONNX exports by MixDirective)](https://zenodo.org/records/3370489): MIT
- [HTDemucs (Meta AI, ONNX conversion by smank)](https://huggingface.co/smank/htdemucs-onnx): MIT
- [Mel-Band RoFormer Duality student (musetric, distilled from Aname-Tommy)](https://huggingface.co/musetric/mel-band-roformer-duality-student-onnx): Apache-2.0
- [MediaPipe Face Landmarker (Google)](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker): Apache-2.0
- [MediaPipe Handpose (Google)](https://www.kaggle.com/models/mediapipe/handpose-3d): Apache-2.0
- [Tesseract language data](https://github.com/tesseract-ocr/tessdata_best): Apache-2.0

## Engines

- [MuPDF (Artifex)](https://xenkio.com/vendor/mupdf/LICENSE-mupdf.txt): AGPL-3.0-or-later
- [FFmpeg core (@ffmpeg/core 0.12.9, with x264, x265 and other libraries)](https://xenkio.com/vendor/ffmpeg/LICENSE-ffmpeg-core-GPL-2.0.txt): GPL-2.0-or-later. Source: https://github.com/ffmpegwasm/ffmpeg.wasm
- [ffmpeg.wasm wrapper](https://xenkio.com/vendor/ffmpeg/LICENSE-ffmpeg.wasm.txt): MIT
- [Tesseract and tesseract.js](https://xenkio.com/vendor/tesseract/LICENSE-tesseract-core.txt): Apache-2.0
- [Leptonica (inside Tesseract)](https://xenkio.com/vendor/tesseract/LICENSE-leptonica.txt): BSD-2-Clause
- [MozJPEG](https://xenkio.com/vendor/mozjpeg/LICENSE-mozjpeg.txt): IJG, BSD-3-Clause and Zlib
- [libavif](https://xenkio.com/vendor/avif/LICENSE-libavif.txt): BSD-2-Clause
- [libaom](https://xenkio.com/vendor/avif/LICENSE-libaom.txt): BSD-2-Clause and AOM Patent License 1.0 [Patent licence](https://xenkio.com/vendor/avif/PATENTS-libaom.txt)
- [gifski (ImageOptim), built to WebAssembly by gifski-wasm](https://xenkio.com/vendor/gifski/LICENSE-gifski.txt): AGPL-3.0-or-later. Source: github.com/ImageOptim/gifski and github.com/jamsinclair/gifski-wasm.
- [libjxl](https://xenkio.com/vendor/jxl/LICENSE-libjxl.txt): BSD-3-Clause
- [Highway (inside libjxl)](https://xenkio.com/vendor/jxl/LICENSE-highway.txt): Apache-2.0 or BSD-3-Clause
- [Brotli (inside libjxl)](https://xenkio.com/vendor/jxl/LICENSE-brotli.txt): MIT
- [skcms (inside libjxl)](https://xenkio.com/vendor/jxl/LICENSE-skcms.txt): BSD-3-Clause
- [sql.js (SQLite built to WebAssembly)](https://xenkio.com/vendor/sqlite/LICENSE-sqljs.txt): MIT
- [SQLite (inside sql.js)](https://sqlite.org/copyright.html): Public domain
- [VTracer](https://xenkio.com/vendor/vtracer/LICENSE-vtracer.txt): MIT
- [HarfBuzz](https://xenkio.com/vendor/font/LICENSE-harfbuzzjs.txt): MIT
- [WOFF2 (with Brotli)](https://xenkio.com/vendor/font/LICENSE-woff2.txt): MIT
- [archive-wasm (libarchive built to WebAssembly)](https://github.com/spacedriveapp/archive-wasm): GPL-3.0-or-later
- [libarchive (inside archive-wasm)](https://github.com/libarchive/libarchive/blob/v3.7.7/COPYING): BSD-2-Clause
- [Mbed TLS (inside archive-wasm)](https://github.com/Mbed-TLS/mbedtls/blob/v3.6.2/LICENSE): Apache-2.0 or GPL-2.0-or-later
- [LZO (inside archive-wasm)](https://www.oberhumer.com/opensource/lzo/): GPL-2.0-or-later
- [LZ4 library (inside archive-wasm)](https://github.com/lz4/lz4/blob/v1.10.0/lib/LICENSE): BSD-2-Clause
- [Zstandard (inside archive-wasm)](https://github.com/facebook/zstd/blob/v1.5.7/LICENSE): BSD-3-Clause
- [liblzma, zlib and bzip2 (inside archive-wasm)](https://github.com/tukaani-project/xz/blob/v5.6.4/COPYING): 0BSD, Zlib and bzip2 licence
- [DuckDB](https://xenkio.com/vendor/duckdb/LICENSE-duckdb.txt): MIT
- [Apache Arrow (inside DuckDB-Wasm)](https://xenkio.com/vendor/duckdb/NOTICE-apache-arrow.txt): Apache-2.0
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime): MIT
- [eSpeak NG (inside phonemizer)](https://github.com/espeak-ng/espeak-ng): GPL-3.0-or-later. Turns text into sounds for Kokoro. Build source: https://github.com/xenova/phonemizer.js
- [RNNoise (Xiph.Org)](https://github.com/xiph/rnnoise): BSD-3-Clause
- [PDF.js](https://xenkio.com/vendor/pdfjs/LICENSE-pdfjs.txt): Apache-2.0
- [gif.js worker](https://github.com/jnordberg/gif.js): MIT
- [Pyodide](https://github.com/pyodide/pyodide): MPL-2.0
- [CPython (inside Pyodide)](https://docs.python.org/3/license.html): PSF-2.0
- [OpenSSL 1.1.1 (inside Pyodide)](https://openssl-library.org/source/license/): OpenSSL and SSLeay licences. The document engines load it from jsDelivr. The Python Runner does not preload `ssl` or `openssl`: if a notebook imports them, Pyodide fetches them from its CDN, and this project does not ship them
- [micropip](https://pypi.org/project/micropip/): MPL-2.0
- [packaging](https://pypi.org/project/packaging/): Apache-2.0 or BSD-2-Clause
- [typing_extensions](https://pypi.org/project/typing_extensions/): PSF-2.0
- [pdfminer.six](https://pypi.org/project/pdfminer.six/): MIT
- [pdfplumber](https://pypi.org/project/pdfplumber/): MIT
- [pypdf](https://pypi.org/project/pypdf/): BSD-3-Clause
- [python-docx](https://pypi.org/project/python-docx/): MIT
- [python-pptx](https://pypi.org/project/python-pptx/): MIT
- [openpyxl](https://pypi.org/project/openpyxl/): MIT
- [et_xmlfile](https://pypi.org/project/et_xmlfile/): MIT
- [XlsxWriter](https://pypi.org/project/XlsxWriter/): BSD-2-Clause
- [xlrd](https://pypi.org/project/xlrd/): BSD
- [striprtf](https://pypi.org/project/striprtf/): BSD-3-Clause
- [markitdown](https://pypi.org/project/markitdown/): MIT
- [markdownify](https://pypi.org/project/markdownify/): MIT
- [mammoth](https://pypi.org/project/mammoth/): BSD-2-Clause
- [cobble](https://pypi.org/project/cobble/): BSD
- [magika](https://pypi.org/project/magika/): Apache-2.0
- [defusedxml](https://pypi.org/project/defusedxml/): PSF
- [charset-normalizer](https://pypi.org/project/charset-normalizer/): MIT
- [cryptography](https://pypi.org/project/cryptography/): Apache-2.0 or BSD-3-Clause
- [cffi](https://pypi.org/project/cffi/): MIT-0
- [pycparser](https://pypi.org/project/pycparser/): BSD-3-Clause
- [pillow](https://pypi.org/project/pillow/): MIT-CMU
- [lxml](https://pypi.org/project/lxml/): BSD-3-Clause
- [beautifulsoup4](https://pypi.org/project/beautifulsoup4/): MIT
- [soupsieve](https://pypi.org/project/soupsieve/): MIT
- [numpy](https://pypi.org/project/numpy/): BSD-3-Clause and others
- [pandas](https://pypi.org/project/pandas/): BSD-3-Clause
- [python-dateutil](https://pypi.org/project/python-dateutil/): BSD-3-Clause or Apache-2.0
- [pytz](https://pypi.org/project/pytz/): MIT
- [requests](https://pypi.org/project/requests/): Apache-2.0
- [urllib3](https://pypi.org/project/urllib3/): MIT
- [idna](https://pypi.org/project/idna/): BSD-3-Clause
- [certifi](https://pypi.org/project/certifi/): MPL-2.0
- [click](https://pypi.org/project/click/): BSD-3-Clause
- [six](https://pypi.org/project/six/): MIT

## Libraries

- [@dnd-kit/core](https://www.npmjs.com/package/@dnd-kit/core): MIT
- [@dnd-kit/sortable](https://www.npmjs.com/package/@dnd-kit/sortable): MIT
- [@dnd-kit/utilities](https://www.npmjs.com/package/@dnd-kit/utilities): MIT
- [@duckdb/duckdb-wasm](https://www.npmjs.com/package/@duckdb/duckdb-wasm): MIT
- [@expo-google-fonts/gabarito](https://www.npmjs.com/package/@expo-google-fonts/gabarito): MIT and OFL-1.1
- [@expo-google-fonts/source-serif-4](https://www.npmjs.com/package/@expo-google-fonts/source-serif-4): MIT and OFL-1.1
- [@ffmpeg/ffmpeg](https://www.npmjs.com/package/@ffmpeg/ffmpeg): MIT
- [@ffmpeg/util](https://www.npmjs.com/package/@ffmpeg/util): MIT
- [@gsap/react](https://gsap.com/standard-license): GSAP Standard "No Charge" License
- [@huggingface/transformers](https://www.npmjs.com/package/@huggingface/transformers): Apache-2.0
- [@jsquash/avif](https://www.npmjs.com/package/@jsquash/avif): Apache-2.0
- [@jsquash/jpeg](https://www.npmjs.com/package/@jsquash/jpeg): Apache-2.0
- [@jsquash/jxl](https://www.npmjs.com/package/@jsquash/jxl): Apache-2.0
- [@mediapipe/hands](https://www.npmjs.com/package/@mediapipe/hands): Apache-2.0
- [@mediapipe/tasks-vision](https://www.npmjs.com/package/@mediapipe/tasks-vision): Apache-2.0
- [@noble/ciphers](https://www.npmjs.com/package/@noble/ciphers): MIT
- [@noble/hashes](https://www.npmjs.com/package/@noble/hashes): MIT
- [@pdf-lib/fontkit](https://www.npmjs.com/package/@pdf-lib/fontkit): MIT
- [@phosphor-icons/react](https://www.npmjs.com/package/@phosphor-icons/react): MIT
- [@radix-ui/react-checkbox](https://www.npmjs.com/package/@radix-ui/react-checkbox): MIT
- [@radix-ui/react-dialog](https://www.npmjs.com/package/@radix-ui/react-dialog): MIT
- [@radix-ui/react-dropdown-menu](https://www.npmjs.com/package/@radix-ui/react-dropdown-menu): MIT
- [@radix-ui/react-hover-card](https://www.npmjs.com/package/@radix-ui/react-hover-card): MIT
- [@radix-ui/react-label](https://www.npmjs.com/package/@radix-ui/react-label): MIT
- [@radix-ui/react-select](https://www.npmjs.com/package/@radix-ui/react-select): MIT
- [@radix-ui/react-slider](https://www.npmjs.com/package/@radix-ui/react-slider): MIT
- [@radix-ui/react-slot](https://www.npmjs.com/package/@radix-ui/react-slot): MIT
- [@radix-ui/react-switch](https://www.npmjs.com/package/@radix-ui/react-switch): MIT
- [@radix-ui/react-tabs](https://www.npmjs.com/package/@radix-ui/react-tabs): MIT
- [@radix-ui/react-tooltip](https://www.npmjs.com/package/@radix-ui/react-tooltip): MIT
- [@shiguredo/rnnoise-wasm](https://www.npmjs.com/package/@shiguredo/rnnoise-wasm): Apache-2.0
- [@tensorflow-models/hand-pose-detection](https://www.npmjs.com/package/@tensorflow-models/hand-pose-detection): Apache-2.0
- [@tensorflow/tfjs](https://www.npmjs.com/package/@tensorflow/tfjs): Apache-2.0
- [@tensorflow/tfjs-backend-webgl](https://www.npmjs.com/package/@tensorflow/tfjs-backend-webgl): Apache-2.0
- [@tensorflow/tfjs-converter](https://www.npmjs.com/package/@tensorflow/tfjs-converter): Apache-2.0
- [@tensorflow/tfjs-core](https://www.npmjs.com/package/@tensorflow/tfjs-core): Apache-2.0
- [age-encryption](https://www.npmjs.com/package/age-encryption): BSD-3-Clause
- [archive-wasm](https://www.npmjs.com/package/archive-wasm): GPL-3.0-or-later
- [browser-image-compression](https://www.npmjs.com/package/browser-image-compression): MIT
- [class-variance-authority](https://www.npmjs.com/package/class-variance-authority): Apache-2.0
- [client-zip](https://www.npmjs.com/package/client-zip): MIT
- [clsx](https://www.npmjs.com/package/clsx): MIT
- [crypto-js](https://www.npmjs.com/package/crypto-js): MIT
- [date-fns](https://www.npmjs.com/package/date-fns): MIT
- [diff](https://www.npmjs.com/package/diff): BSD-3-Clause
- [docx-preview](https://www.npmjs.com/package/docx-preview): Apache-2.0
- [exifr](https://www.npmjs.com/package/exifr): MIT
- [file-saver](https://www.npmjs.com/package/file-saver): MIT
- [file-selector](https://www.npmjs.com/package/file-selector): MIT
- [fuse.js](https://www.npmjs.com/package/fuse.js): Apache-2.0
- [gif.js](https://www.npmjs.com/package/gif.js): MIT
- [gsap](https://gsap.com/standard-license): GSAP Standard "No Charge" License
- [hash-wasm](https://www.npmjs.com/package/hash-wasm): MIT
- [heic2any](https://www.npmjs.com/package/heic2any): MIT
- [html2canvas](https://www.npmjs.com/package/html2canvas): MIT
- [imagetracerjs](https://www.npmjs.com/package/imagetracerjs): Unlicense
- [jose](https://www.npmjs.com/package/jose): MIT
- [js-yaml](https://www.npmjs.com/package/js-yaml): MIT
- [jsbarcode](https://www.npmjs.com/package/jsbarcode): MIT
- [js-tiktoken](https://www.npmjs.com/package/js-tiktoken): MIT
- [jspdf](https://www.npmjs.com/package/jspdf): MIT
- [jsqr](https://www.npmjs.com/package/jsqr): Apache-2.0
- [gifski-wasm](https://www.npmjs.com/package/gifski-wasm): AGPL-3.0-or-later
- [jszip](https://www.npmjs.com/package/jszip): MIT or GPL-3.0-or-later
- [kokoro-js](https://www.npmjs.com/package/kokoro-js): Apache-2.0
- [leaflet](https://www.npmjs.com/package/leaflet): BSD-2-Clause
- [lenis](https://www.npmjs.com/package/lenis): MIT
- [katex](https://www.npmjs.com/package/katex): MIT
- [marked](https://www.npmjs.com/package/marked): MIT
- [mediabunny](https://www.npmjs.com/package/mediabunny): MPL-2.0
- [motion](https://www.npmjs.com/package/motion): MIT
- [mp4box](https://www.npmjs.com/package/mp4box): BSD-3-Clause
- [mupdf](https://www.npmjs.com/package/mupdf): AGPL-3.0-or-later
- [next](https://www.npmjs.com/package/next): MIT
- [onnxruntime-common](https://www.npmjs.com/package/onnxruntime-common): MIT
- [onnxruntime-web](https://www.npmjs.com/package/onnxruntime-web): MIT
- [onnxruntime-web-next](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1): MIT
- [openpgp](https://www.npmjs.com/package/openpgp): LGPL-3.0-or-later
- [phonemizer](https://www.npmjs.com/package/phonemizer): Apache-2.0 (contains eSpeak NG, GPL-3.0-or-later)
- [pdf-lib](https://www.npmjs.com/package/pdf-lib): MIT
- [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist): Apache-2.0
- [peerjs](https://www.npmjs.com/package/peerjs): MIT
- [posthog-js](https://www.npmjs.com/package/posthog-js): Apache-2.0 and MIT
- [qrcode.react](https://www.npmjs.com/package/qrcode.react): ISC
- [react](https://www.npmjs.com/package/react): MIT
- [react-dom](https://www.npmjs.com/package/react-dom): MIT
- [react-dropzone](https://www.npmjs.com/package/react-dropzone): MIT
- [react-image-crop](https://www.npmjs.com/package/react-image-crop): ISC
- [recharts](https://www.npmjs.com/package/recharts): MIT
- [sonner](https://www.npmjs.com/package/sonner): MIT
- [sql-formatter](https://www.npmjs.com/package/sql-formatter): MIT
- [@visioncortex/vtracer](https://www.npmjs.com/package/@visioncortex/vtracer): MIT OR Apache-2.0
- [harfbuzzjs](https://www.npmjs.com/package/harfbuzzjs): MIT
- [sql.js](https://www.npmjs.com/package/sql.js): MIT
- [wawoff2](https://www.npmjs.com/package/wawoff2): MIT
- [svgo](https://www.npmjs.com/package/svgo): MIT
- [tailwind-merge](https://www.npmjs.com/package/tailwind-merge): MIT
- [@yume-chan/adb](https://www.npmjs.com/package/@yume-chan/adb): MIT
- [@yume-chan/adb-credential-web](https://www.npmjs.com/package/@yume-chan/adb-credential-web): MIT
- [@yume-chan/adb-daemon-webusb](https://www.npmjs.com/package/@yume-chan/adb-daemon-webusb): MIT
- [@yume-chan/stream-extra](https://www.npmjs.com/package/@yume-chan/stream-extra): MIT
- [android-fastboot](https://www.npmjs.com/package/android-fastboot): MIT
- [tesseract.js](https://www.npmjs.com/package/tesseract.js): Apache-2.0
- [utif](https://www.npmjs.com/package/utif): MIT
- [uuid](https://www.npmjs.com/package/uuid): MIT
- [wasm-feature-detect](https://www.npmjs.com/package/wasm-feature-detect): Apache-2.0
- [xlsx](https://www.npmjs.com/package/xlsx): Apache-2.0
- [zod](https://www.npmjs.com/package/zod): MIT

## Fonts

- [Gabarito](https://xenkio.com/fonts/captions/OFL.txt): OFL-1.1
- [Source Serif 4 (Adobe)](https://xenkio.com/vendor/cv-fonts/LICENSE-source-serif-4.txt): OFL-1.1
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono): OFL-1.1
- [Font Pairing and Sign PDF typefaces, from Google Fonts](https://fonts.google.com): OFL-1.1 or Apache-2.0
- [Liberation and Foxit fonts (used by PDF.js)](https://github.com/mozilla/pdf.js/tree/master/external): OFL-1.1 and BSD-3-Clause

## Ported code

- [YuNet post-processing, ported from OpenCV FaceDetectorYN](https://github.com/opencv/opencv): Apache-2.0. Modified: rewritten in TypeScript. Copyright OpenCV authors.
- [Video Telemetry Map by Tio Haidar](https://github.com/atiohaidar/video-telemetry-map): Used with permission

## Photos

- [Rocky Coastal, StockSnap](https://stocksnap.io/photo/rocky-coastal-5YJ319ZRIV): CC0-1.0. The object eraser sample photo, cropped. The photo without the man was made with Xenkio.
- [Bruce McCandless Floating Free, NASA](https://www.nasa.gov/image-article/astronaut-bruce-mccandless-floating-free/): Public domain. The sample photo. The cutout and the photo without the astronaut were made with Xenkio.

## Apache NOTICE: Apache Arrow

```text
Apache Arrow
Copyright 2016-2024 The Apache Software Foundation

This product includes software developed at
The Apache Software Foundation (http://www.apache.org/).

This product includes software from the SFrame project (BSD, 3-clause).
* Copyright (C) 2015 Dato, Inc.
* Copyright (c) 2009 Carnegie Mellon University.

This product includes software from the Feather project (Apache 2.0)
https://github.com/wesm/feather

This product includes software from the DyND project (BSD 2-clause)
https://github.com/libdynd

This product includes software from the LLVM project
 * distributed under the University of Illinois Open Source

This product includes software from the google-lint project
 * Copyright (c) 2009 Google Inc. All rights reserved.

This product includes software from the mman-win32 project
 * Copyright https://code.google.com/p/mman-win32/
 * Licensed under the MIT License;

This product includes software from the LevelDB project
 * Copyright (c) 2011 The LevelDB Authors. All rights reserved.
 * Use of this source code is governed by a BSD-style license that can be
 * Moved from Kudu http://github.com/cloudera/kudu

This product includes software from the CMake project
 * Copyright 2001-2009 Kitware, Inc.
 * Copyright 2012-2014 Continuum Analytics, Inc.
 * All rights reserved.

This product includes software from https://github.com/matthew-brett/multibuild (BSD 2-clause)
 * Copyright (c) 2013-2016, Matt Terry and Matthew Brett; all rights reserved.

This product includes software from the Ibis project (Apache 2.0)
 * Copyright (c) 2015 Cloudera, Inc.
 * https://github.com/cloudera/ibis

This product includes software from Dremio (Apache 2.0)
  * Copyright (C) 2017-2018 Dremio Corporation
  * https://github.com/dremio/dremio-oss

This product includes software from Google Guava (Apache 2.0)
  * Copyright (C) 2007 The Guava Authors
  * https://github.com/google/guava

This product include software from CMake (BSD 3-Clause)
  * CMake - Cross Platform Makefile Generator
  * Copyright 2000-2019 Kitware, Inc. and Contributors

The web site includes files generated by Jekyll.

--------------------------------------------------------------------------------

This product includes code from Apache Kudu, which includes the following in
its NOTICE file:

  Apache Kudu
  Copyright 2016 The Apache Software Foundation

  This product includes software developed at
  The Apache Software Foundation (http://www.apache.org/).

  Portions of this software were developed at
  Cloudera, Inc (http://www.cloudera.com/).

--------------------------------------------------------------------------------

This product includes code from Apache ORC, which includes the following in
its NOTICE file:

  Apache ORC
  Copyright 2013-2019 The Apache Software Foundation

  This product includes software developed by The Apache Software
  Foundation (http://www.apache.org/).

  This product includes software developed by Hewlett-Packard:
  (c) Copyright [2014-2015] Hewlett-Packard Development Company, L.P
```
