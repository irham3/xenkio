# Click to cut

Issue #446.

1. SlimSAM or SAM ViT-B (both Apache-2.0) through transformers.js in a worker: 16-bit on WebGPU, int8 on the processor.
2. The photo is encoded once; each click runs only the small decoder.
3. The exported decoder has no box input, so a box is a click in its middle, the best fitting of the three masks, clipped to the box.
4. The background remover has no edge-feather code to share, so grow and soften are a small box blur here.

## Measured

A generated 1600 x 1200 photo (one object among three others) on a 15-core Mac, in the built site. Overlap is
intersection over union with the true outline, after two or three clicks.

| Model     | Where     | Encode photo | Each click          | Overlap      |
| --------- | --------- | ------------ | ------------------- | ------------ |
| SlimSAM   | WebGPU    | 0.9 to 1.2 s | 0.1 s (0.5 s first) | 0.98 to 0.99 |
| SlimSAM   | processor | 3.4 s        | 0.14 s              | 0.995        |
| SAM ViT-B | WebGPU    | 0.9 to 1.1 s | 0.1 s               | 0.97         |
| SAM ViT-B | processor | 18.3 s       | 0.15 s              | 0.99         |

A box alone scored 0.99 with SlimSAM. The test picture is flat shapes on a plain table, so real photos will score
lower, and it does not show where ViT-B is better. No comparison with another tool was run.
