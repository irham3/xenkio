# 027: jump cut, remove silences from a video (#450)

## Plan

1. Decode the sound with Web Audio (`decodeFile`), measure loudness in 10 ms windows and call a stretch
   silent when it stays under a threshold for a minimum length. A margin keeps sound on both sides of speech.
2. Show the waveform with each cut marked; a click keeps that stretch instead.
3. Snap the kept stretches to whole video frames. Cut the samples in JavaScript with 10 ms fades and let
   ffmpeg.wasm pick the same frames by number, so sound and picture cannot drift apart over many cuts.
4. Re-encode to H.264 and AAC. Stream copy is not used: it can only cut at keyframes.

## Measured

2026-12-17, Chrome on an Apple Silicon Mac. A 60.0 s, 720p30 clip with synthesized speech (nine sentences with
2.9 s pauses) over a test pattern, default settings.

- 10 cuts, 60.0 s became 30.53 s, picture and sound exactly the same length.
- Render time 23.5 s. A camera picture will take longer than a test pattern.
- No pause of 0.5 s or more under -35 dB was left (`silencedetect`).

The clicks at the joins and the speech edges were not checked by ear. Not compared with a competitor's site.
