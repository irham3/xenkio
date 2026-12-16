# Duplicate photo finder

Issue #448.

1. pHash and dHash (128 bits) in plain TypeScript, no download. The middle 85% is hashed too, for cropped copies; average colour rules out look-alike shapes in other colours.
2. Up to four workers decode and hash. Grouping compares each photo with the best copy of a group.
3. No embedding model for now: the hashes need no download and cover copies of the same file, which is the job. Finding "same subject" photos would need one.
4. Deleting is offered only for a folder opened with the directory picker, after a confirm step and the browser's permission prompt.

## Measured

131 files from 43 macOS wallpaper pictures (one per family, 356 x 356): 22 originals with a half-size, a quality-30, a
5% centre-cropped and an 8% corner-cropped copy, and 21 pictures with no copy. Precision and recall count pairs.

| How alike    | Precision | Recall | Resized | Recompressed | Centre crop | Corner crop |
| ------------ | --------- | ------ | ------- | ------------ | ----------- | ----------- |
| 78           | 1.00      | 0.82   | 22/22   | 22/22        | 22/22       | 12/22       |
| 82 (default) | 1.00      | 0.76   | 22/22   | 22/22        | 22/22       | 9/22        |
| 85           | 1.00      | 0.66   | 22/22   | 22/22        | 21/22       | 4/22        |
| 92           | 1.00      | 0.43   | 22/22   | 21/22        | 10/22       | 0/22        |

The unrelated pictures here are very different from each other, so precision on a real camera roll, with many shots
of one scene, will be lower. No comparison with another finder was run.

Time: 1,000 photos of 356 x 356 took 0.3 s, and 1,000 of 4000 x 3000 (450 to 900 KB files) took 5 s, on a 15-core Mac.
Real camera files are larger and will take longer.
