# 023: Face Anonymizer for video

Issue #467. Status: DONE.

## Plan

1. Same YuNet detector and blur/pixelate code as photos; generalise both to any canvas source.
2. First pass: decode every frame with mediabunny and detect faces.
3. Link detections into tracks, fill missed frames, hold each box briefly before and after, so the cover never blinks.
4. Second pass: mediabunny `Conversion` draws the covers, keeps the audio and drops the file's metadata tags.
5. UI: frame preview with a time slider, box padding, progress and cancel.

## Out of scope

- Choosing which faces to cover in a video (all are covered) and boxes drawn by hand.
- Writing straight to disk; the result is built in memory.

## Quality gate

Measured on the same 10 s 720p clip against deface; numbers are in the pull request.
