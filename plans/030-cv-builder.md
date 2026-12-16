# 030: CV and résumé builder (#454)

## Plan

1. Keep the CV as one small JSON document: contact, summary, experience, education, skills and extra sections.
2. Lay it out with the repo's pdf-lib and fontkit, so the text stays selectable and no engine has to be
   downloaded. Typst's WebAssembly compiler was the other option; it adds many megabytes for three simple layouts.
3. Three layouts of our own, in one column of reading order so that software that reads CVs gets the text in the
   right order. Fonts: Gabarito (the site's face) and Source Serif 4, both OFL and served from this site.
4. The preview is the exported PDF drawn with pdf.js. JSON export and import; saved in the browser only on request.

## Measured

To be filled in.
