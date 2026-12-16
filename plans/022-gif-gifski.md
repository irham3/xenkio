# Better GIF colours with gifski

Issue #466.

1. Encoder: the single-threaded WebAssembly build from `gifski-wasm` (AGPL-3.0-or-later), served from `/vendor/gifski` and run in a worker. Downloaded only when chosen.
2. Frames: ffmpeg writes them as RGBA PAM images; a 400 MB cap keeps a tab alive.
3. Keep ffmpeg's two-pass palette as the Fast option and the default.
4. Measure one clip with both: file size and a frame crop.
