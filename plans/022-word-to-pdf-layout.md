# 022: Word to PDF keeps the layout (#464)

## Decision

The converter already renders with docx-preview. Keep that and fix what the downloaded PDF lost: its text, and
its headers and footers on continuation pages. Each page stays a picture (so it looks as rendered) with the
words written invisibly on top. Headers and footers repeat on every page, PAGE and NUMPAGES fields are filled
in per page, table rows are not split, and cells get Word's default side margins. No new dependency.

Real vector text was not taken: the document's fonts cannot be read from the browser, so redrawing glyphs would
move them. The print dialog remains the route for sharper text.

## Measured (2026-12-16, headless Chrome, three generated documents)

| Document                            | Pages (before / after) | Selectable characters | Size (kB)    |
| ----------------------------------- | ---------------------- | --------------------- | ------------ |
| report: header, footer, long table  | 2 / 2                  | 0 / 2,623             | 1,180 / 874  |
| images: four pictures, Greek, Cyril | 2 / 2                  | 0 / 1,101             | 946 / 841    |
| landscape: 40-row table             | 3 / 3                  | 0 / 1,900             | 992 / 1,349  |

Before, the header showed on page 1 only and the footer on the last page only. After, both are on every page.
Not compared with Word's own export or with a competitor's site.

## Limits

- Text outside Latin, Greek and Cyrillic is visible but not selectable.
- Page numbering runs through the whole document; section restarts are ignored.
