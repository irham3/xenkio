# 019: Merge tools that do the same job (issue #471)

Status: DONE.

## Steps

1. Compare the registry (`src/data/tools.ts`) for pairs that do the same job.
2. Move any missing feature into the kept tool.
3. Delete the other tool and 301 its URL in `public/_redirects`.

## Result

Duplicate Line Remover merged into Text Sorter: Text Sorter gained "Keep order", and
`/tools/duplicate-remover` redirects to `/tools/text-sorter?dedupe`, which opens with the old defaults.
No other pair did the same job (candidates are listed in the pull request).

No claim of being better than a competitor, so the quality gate's measurement does not apply.
