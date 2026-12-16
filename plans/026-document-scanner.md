# Document scanner

Issue #449.

1. No OpenCV.js: its 8 to 10 MB is too much for this. The page is found as the largest light region of a small copy (Otsu threshold), and its corners as the largest four points of that region's hull. No download.
2. A perspective transform flattens the page; shadows are evened out from a coarse grid of paper brightness.
3. PDF with `pdf-lib`, already a dependency. Text reading hands one page to Image to Text.

Measured on three generated test photos (2250 x 3000, a text page seen at an angle, with uneven light,
blur and noise; no real photos were available). All three pages were found. Corner error against the
true corners, in photo pixels, before the small inward margin was added:

| Photo         | Surface    | Corner errors |
| ------------- | ---------- | ------------- |
| Tilted        | dark brown | 13, 9, 18, 10 |
| Turned        | dark grey  | 3, 11, 14, 11 |
| Light surface | beige      | 9, 13, 61, 6  |

Reading and finding the pages took 0.2 s; a three-page PDF took about 2 s (colour 1.9 MB, black and white 0.5 MB).
