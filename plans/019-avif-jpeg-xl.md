# 019: AVIF and JPEG XL in the Image Converter (issue #470)

1. Vendor the single-threaded jSquash codecs (`@jsquash/avif`, `@jsquash/jxl`) into `/vendor/avif` and `/vendor/jxl`, each with a worker, the same way MozJPEG is served.
2. List both as downloads with their real sizes; nothing is fetched until the person asks.
3. Write AVIF and JPEG XL from the converter. Open them with the browser first and with the codec only when the browser cannot.
4. Measure against the converter's best current output (the browser's WebP).

## Result (2048x1152 aerial photo, Chrome 156, SSIM on 8x8 luma blocks)

| Output at slider 90% | Size | PSNR (dB) | SSIM |
|---|---|---|---|
| JPEG (browser) | 531 KB | 37.67 | 0.9814 |
| WebP (browser) | 460 KB | 38.87 | 0.9825 |
| AVIF (libavif 82) | 396 KB | 39.05 | 0.9844 |
| JPEG XL (libjxl 90) | 360 KB | 37.60 | 0.9816 |

At 100% the four crops look the same. No other online converter was measured. One photo only.
