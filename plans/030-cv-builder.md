# 030: CV and résumé builder (#454)

## Plan

1. Keep the CV as one small JSON document: contact, summary, experience, education, skills and extra sections.
2. Lay it out with the repo's pdf-lib and fontkit, so the text stays selectable and no engine has to be
   downloaded. Typst's WebAssembly compiler was the other option; it adds many megabytes for three simple layouts.
3. Three layouts of our own, in one column of reading order so that software that reads CVs gets the text in the
   right order. Fonts: Gabarito (the site's face) and Source Serif 4, both OFL and served from this site.
4. The preview is the exported PDF drawn with pdf.js. JSON export and import; saved in the browser only on request.

## Measured

2026-12-17, Chrome on an Apple Silicon Mac, with the built-in sample CV. Each of the three layouts gave one A4
page whose text pdf.js extracts, with Experience, Education and Skills in that order (7 of 7 checked phrases).
JSON export and import, saving on the device and removing it again worked, and there was no sideways scroll at
375 px.

Libertinus Serif was tried and rejected: letters went missing when pdf-lib subset it. The fonts cover Latin;
other characters are reported and left out. Not checked in a CV screening product, and not compared with a
competitor's site.
