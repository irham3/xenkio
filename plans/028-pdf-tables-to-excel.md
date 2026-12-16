# 028: PDF tables to Excel (#456)

## Plan

1. Read each page's text and positions with pdf.js, group it into lines, and treat a run of lines that have two
   or more separate pieces of text as a table.
2. Find the columns from the gaps that almost no line crosses. Text that crosses a split is a merged cell.
3. Join a table with the one at the top of the next page when their columns line up, and drop a repeated header.
4. Show the page with the splits drawn on it so they can be moved, added or removed, with the cells below.
5. Write XLSX and CSV with SheetJS. Scanned pages have no text and are out of scope.

## Measured

2026-12-17, in Chrome with default splits. Three PDFs generated with pdf-lib, cells compared with the XLSX.

| PDF                                                            | Cells right |
| -------------------------------------------------------------- | ----------- |
| Ruled grid, right-aligned numbers, IDs with leading zeros      | 55 / 55     |
| Two merged headings over pairs of columns, empty cells         | 40 / 40     |
| No ruling lines, two pages with a repeated header, empty cells | 52 / 52     |

These are clean, generated files. Wrapped cells, very tight columns and tables beside body text were not
measured. Not compared with a competitor's site.
