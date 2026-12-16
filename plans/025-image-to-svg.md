# Image to SVG

Issue #453.

1. Engine: the official `@visioncortex/vtracer` 1.0.0 WebAssembly build (MIT or Apache-2.0, 705 KB), served from `/vendor/vtracer` and downloaded on request.
2. Tracing runs in a worker; Cancel ends it. Pictures are scaled to 2048 pixels at most.
3. Controls: mode, detail, smoothing, colour count or black threshold.
