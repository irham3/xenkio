# SQLite viewer

Issue #459.

1. Engine: sql.js (MIT, about 750 KB), served from `/vendor/sqlite` and downloaded on request. DuckDB's sqlite extension is not among the files this site serves, so it would not work offline without adding it to the 8 MB engine.
2. One worker holds the database. Queries run with `PRAGMA query_only`; stopping one restarts the worker.
3. Tables, schema, paged results and CSV export.
