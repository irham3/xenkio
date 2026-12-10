import type { OutlineNode } from './notes';

const COLUMN = 260;
export const NODE_WIDTH = 220;
export const LINE_HEIGHT = 18;
const PADDING = 9;
const GAP = 12;
const LINE_CHARS = 28;
const MAX_LINES = 10;

export interface MapNode {
    id: string;
    text: string;
    lines: string[];
    depth: number;
    x: number;
    y: number;
    height: number;
    /** Top-level branch, for its colour. */
    branch: number;
    hasChildren: boolean;
    collapsed: boolean;
    parent: MapNode | null;
}

export function wrap(text: string, size = LINE_CHARS): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        if (line && line.length + word.length + 1 > size) {
            lines.push(line);
            line = '';
        }
        line = line ? `${line} ${word}` : word;
        while (line.length > size) {
            lines.push(line.slice(0, size));
            line = line.slice(size);
        }
    }
    if (line) lines.push(line);
    if (lines.length <= MAX_LINES) return lines;
    return [...lines.slice(0, MAX_LINES - 1), `${lines[MAX_LINES - 1].slice(0, size - 1)}…`];
}

/** A left-to-right tree: leaves stack downwards and each parent sits beside the middle of its children. */
export function layoutMindMap(root: OutlineNode, collapsed: ReadonlySet<string>) {
    const nodes: MapNode[] = [];
    let bottom = 0;
    const place = (node: OutlineNode, id: string, depth: number, branch: number, parent: MapNode | null): MapNode => {
        const lines = wrap(node.text);
        const item: MapNode = {
            id,
            text: node.text,
            lines,
            depth,
            x: depth * COLUMN,
            y: 0,
            height: lines.length * LINE_HEIGHT + PADDING * 2,
            branch,
            hasChildren: node.children.length > 0,
            collapsed: collapsed.has(id),
            parent,
        };
        nodes.push(item);
        const children = item.collapsed
            ? []
            : node.children.map((child, i) => place(child, `${id}.${i}`, depth + 1, depth === 0 ? i : branch, item));
        const first = children[0];
        const last = children.at(-1);
        if (first && last) {
            item.y = (first.y + last.y + last.height - item.height) / 2;
            bottom = Math.max(bottom, item.y + item.height + GAP);
        } else {
            item.y = bottom;
            bottom += item.height + GAP;
        }
        return item;
    };
    place(root, '0', 0, 0, null);
    return {
        nodes,
        width: Math.max(...nodes.map((n) => n.x)) + NODE_WIDTH,
        height: Math.max(...nodes.map((n) => n.y + n.height)),
    };
}
