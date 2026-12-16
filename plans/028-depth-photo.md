# Depth map and 3D photo

Issue #447.

1. Depth Anything V2 Small (Apache-2.0) through transformers.js in a worker: int8 on the processor (27 MB) or 16-bit on WebGPU (50 MB). Base and Large are CC BY-NC and are not used.
2. A WebGL shader moves near pixels more than far ones, for the preview and for the clip.
3. The clip is one seamless loop, encoded with mediabunny (MP4, or WebM where H.264 is not available).

## Measured

A 1024 x 1024 photo on a 15-core Mac, in the built site (inference only, model already loaded):

| Model       | Where                        | Time                                |
| ----------- | ---------------------------- | ----------------------------------- |
| int8, 27 MB | processor (WASM, one thread) | 2.2 to 2.5 s                        |
| fp16, 50 MB | WebGPU                       | 0.1 s (0.8 s on the very first run) |

The 4 s clip (1024 x 1024, MP4) encoded in 1 s. No comparison with another depth tool was run.
