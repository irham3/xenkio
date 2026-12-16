# 020: CSV editor formats, TSV, JSON Lines and Excel (issue #469)

Status: DONE.

The editor already read and wrote all three through DuckDB. Testing them with awkward input showed the gaps.

## Steps

1. Read `.tsv` and `.tab` with a tab delimiter, so commas in values do not split them.
2. Read XLSX with the first row as header, continue past empty rows, and fall back to text on mixed types.
3. Open every worksheet as its own table. SheetJS (already a dependency, Apache-2.0) lists the sheet names.
4. Name the line-delimited export "JSON Lines" with `.jsonl`.

## Measured

`scripts/qa/e2e/csv-editor.mjs` covers quotes, tabs inside fields and empty lines against the built site.
No comparison with a competitor, so no claim of being better.
