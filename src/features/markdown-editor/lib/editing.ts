export interface TextEdit {
    value: string;
    selectionStart: number;
    selectionEnd: number;
}

/** Applies `change` to every line touched by the selection. */
function editLines(
    value: string,
    selectionStart: number,
    selectionEnd: number,
    change: (line: string, index: number) => string,
): TextEdit {
    const blockStart = value.substring(0, selectionStart).lastIndexOf('\n') + 1;
    // A selection ending right after a newline does not include the next line.
    const lastIndex =
        selectionEnd > selectionStart && value[selectionEnd - 1] === '\n' ? selectionEnd - 1 : selectionEnd;
    const newline = value.indexOf('\n', lastIndex);
    const blockEnd = newline === -1 ? value.length : newline;

    const lines = value.substring(blockStart, blockEnd).split('\n');
    const changed = lines.map(change);
    const block = changed.join('\n');
    const next = value.substring(0, blockStart) + block + value.substring(blockEnd);

    if (selectionStart !== selectionEnd) {
        return { value: next, selectionStart: blockStart, selectionEnd: blockStart + block.length };
    }
    const cursor = Math.max(blockStart, selectionStart + changed[0].length - lines[0].length);
    return { value: next, selectionStart: cursor, selectionEnd: cursor };
}

export function prefixLines(value: string, start: number, end: number, prefix: string): TextEdit {
    const numbered = prefix === '1. ';
    return editLines(value, start, end, (line, index) => (numbered ? `${index + 1}. ` : prefix) + line);
}

export function indentLines(value: string, start: number, end: number, outdent: boolean): TextEdit {
    return editLines(value, start, end, (line) => (outdent ? line.replace(/^ {1,2}/, '') : `  ${line}`));
}

/** What Enter should do inside a list or indented line; null means the default newline. */
export function continueList(value: string, start: number, end: number): TextEdit | null {
    const lineStart = value.substring(0, start).lastIndexOf('\n') + 1;
    const line = value.substring(lineStart, start);
    const item = /^(\s*)(?:([-*+])|(\d+)([.)]))\s+(\[[ xX]\]\s+)?/.exec(line);

    if (item && item[0].length === line.length && start === end && /^(?:\n|$)/.test(value.substring(end))) {
        // Enter on an empty item ends the list.
        return {
            value: value.substring(0, lineStart) + value.substring(end),
            selectionStart: lineStart,
            selectionEnd: lineStart,
        };
    }

    let prefix: string;
    if (item) {
        const [, indent, bullet, number, delimiter, task] = item;
        const marker = bullet ?? `${Number(number) + 1}${delimiter}`;
        prefix = `${indent}${marker} ${task ? '[ ] ' : ''}`;
    } else {
        prefix = /^[ \t]*/.exec(line)?.[0] ?? '';
        if (!prefix) return null;
    }

    const cursor = start + 1 + prefix.length;
    return {
        value: value.substring(0, start) + '\n' + prefix + value.substring(end),
        selectionStart: cursor,
        selectionEnd: cursor,
    };
}
