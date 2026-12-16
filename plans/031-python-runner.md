# 031: Python runner and notebook viewer (#452)

## Plan

1. Reuse the pinned Pyodide that PDF to Word uses, as its own saved download without any library.
2. Run cells in a worker that loads the interpreter with the same integrity hash. Stop ends the worker.
3. Before user code runs, remove the worker's access to the Cache API, IndexedDB, private files and new workers,
   so a notebook cannot rewrite what the site has saved.
4. Read and write nbformat 4, keeping fields the tool does not use. Saved outputs go through the same HTML
   allowlist as converted documents; nothing in a file runs until a cell is run.
5. Libraries that ship with Pyodide load from jsDelivr when a cell imports them.

## Measured

2026-12-17, headless Chrome on the built site, Apple silicon, Python already saved (13 MB).

- First cell, which starts the interpreter: 0.8 s. Next run of the same cell: 0.05 s.
- First numpy cell (import, then a million-element sum), downloading numpy: 0.8 to 1.3 s. Again: 0.05 s.
- First pandas cell: 10 to 13 s. First matplotlib plot: 21 to 24 s. Both include their download.
- A million prints: cut off at 200,000 characters after 1.4 s. `while True: pass` left the page responsive, and
  Stop ended it.
- A notebook with scripts, event handlers, a `javascript:` link and a remote picture ran nothing and kept none
  of them in the page. Its outputs and metadata were unchanged after saving.
- From Python, `caches`, `indexedDB`, `Worker` and `navigator.storage` are not reachable.

Not compared with JupyterLite or another notebook viewer, and not tried on a phone or in Firefox or Safari.
