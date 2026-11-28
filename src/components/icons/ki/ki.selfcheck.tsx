// Run: JITI_JSX=1 npx jiti src/components/icons/ki/ki.selfcheck.tsx
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TOOLS } from '../../../data/tools';
import { CATEGORY_COLORS, CATEGORY_TINTS, GLYPHS, ToolIcon } from './index';

// jiti compiles JSX to the classic runtime, which expects a global React.
Object.assign(globalThis, { React });

const slugs = TOOLS.map((tool) => tool.href.split('/').pop() ?? '');

assert.deepEqual(Object.keys(GLYPHS).sort(), [...slugs].sort(), 'glyphs and tool slugs differ');

const bodies = new Set<string>();
for (const [index, tool] of TOOLS.entries()) {
    assert.ok(CATEGORY_COLORS[tool.categoryId], `no colour: ${tool.categoryId}`);
    assert.ok(CATEGORY_TINTS[tool.categoryId], `no tint: ${tool.categoryId}`);
    const body = renderToStaticMarkup(GLYPHS[slugs[index]]('#000'));
    assert.ok(!body.includes(' id='), `id in glyph: ${slugs[index]}`);
    bodies.add(body);
}
assert.equal(bodies.size, TOOLS.length, 'two tools share a glyph');

const unknown = renderToStaticMarkup(<ToolIcon slug="toString" categoryId="documents" />);
assert.equal(unknown.match(/<path/g)?.length, 1, 'unknown slug must render the bare tile');

console.log(`ok: ${bodies.size} glyphs`);
