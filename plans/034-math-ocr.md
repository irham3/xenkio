# 034: Math OCR, photo to LaTeX (#451)

## Plan

1. Use only models whose weights allow commercial use. Texify's are CC BY-SA (CC BY-NC-SA for the newer
   release), so it is out. pix2tex ships no ONNX weights of its own.
2. Run the Pix2Text formula readers (MIT) with onnxruntime-web in a worker, decoding one token at a time.
3. Let the user crop to one formula first, then edit the LaTeX beside a KaTeX preview and copy it or MathML.

## Measured

2026-12-17, Chrome, built site, Apple silicon. Ten formulas typeset with KaTeX and two simulated phone photos
(tilted, unevenly lit, blurred, JPEG), cropped by dragging. "Same on paper" means the answer typesets to the
identical picture.

| Model            | Download | Same on paper, typeset | Same on paper, photos | Per formula |
| ---------------- | -------- | ---------------------- | --------------------- | ----------- |
| Pix2Text MFR     | 139 MB   | 10 / 10                | 2 / 2                 | 2.4 s       |
| Pix2Text MFR 1.5 | 139 MB   | 7 / 10                 | 1 / 2                 | 2.6 s       |

Sizes include the 22 MB runtime the tools share. TexTeller3 (Apache-2.0, 317 MB in 8 bits) garbled most
answers when run this way and is not offered; the cause was not established.

The photos are simulations, not camera photos. Handwriting was not tested, and no competitor was compared.
