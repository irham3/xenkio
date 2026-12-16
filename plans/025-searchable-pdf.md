# 025: Searchable PDF (OCR text layer)

Issue: #455. Source: plan 018.

## Steps

1. For each page without text (pdf.js), render it at 300 DPI as a viewer shows it.
2. Tesseract (the worker and language downloads PDF to Word uses) returns a text-only PDF: invisible glyphless text at the word positions, for every script.
3. Draw that page over the original with pdf-lib, undoing the page's rotation and crop. The original content is not re-encoded.
4. Pages that already have text are left alone.

## Out of scope

Deskewing or cleaning scans, redoing an existing text layer, batch of files.

## Quality gate

Recognised words are searched for and located in the output; results are in the pull request.

Status: DONE.
