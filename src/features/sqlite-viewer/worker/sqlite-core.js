// The queries of the SQLite viewer, apart from the worker so they can be tested with sql.js in Node.
(function (scope) {
    /** Bytes 18 and 19 of the header say whether a database uses a write-ahead log. */
    const VERSION_BYTES = [18, 19];

    function text(value) {
        if (value === null) return null;
        if (value instanceof Uint8Array) return `[blob, ${value.length} bytes]`;
        return String(value);
    }

    function openViewer(SQL, bytes) {
        // A database left in WAL mode cannot be opened without its side files; reading it as a plain one works
        for (const at of VERSION_BYTES) if (bytes[at] === 2) bytes[at] = 1;
        const db = new SQL.Database(bytes);

        /** Runs the first statement of `sql`, refusing any write, and calls `onRow` until it returns false. */
        function read(sql, onRow) {
            // Set every time, because a query could have turned it off
            db.run('PRAGMA query_only = ON');
            const statement = db.prepare(sql);
            try {
                const columns = statement.getColumnNames();
                while (statement.step()) {
                    if (onRow(statement.get(null, { useBigInt: true }).map(text)) === false) break;
                }
                return columns;
            } finally {
                statement.free();
            }
        }

        function page(sql, offset, limit) {
            const rows = [];
            let skipped = 0;
            let more = false;
            const columns = read(sql, (row) => {
                if (skipped < offset) skipped++;
                else if (rows.length < limit) rows.push(row);
                else more = true;
                return !more;
            });
            return { columns, rows, more };
        }

        function all(sql) {
            const rows = [];
            const columns = read(sql, (row) => void rows.push(row));
            return { columns, rows };
        }

        function schema() {
            const { rows } = all(
                "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type, name",
            );
            return rows.map(([name, type, sql]) => ({ name, type, sql }));
        }

        return { page, all, schema };
    }

    scope.openViewer = openViewer;
})(globalThis);
