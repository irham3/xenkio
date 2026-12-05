import { describe, expect, it } from 'vitest';
import { analyzeCode } from './analyze';
import { COMMON_PATTERNS } from './patterns';

const check = (code: string, time: string, space?: string) => {
    const result = analyzeCode(code);
    expect(result.time.label, `time of:\n${code}\n${result.explanation.join('\n')}`).toBe(time);
    if (space) expect(result.space.label, `space of:\n${code}`).toBe(space);
};

describe('time complexity analyzer', () => {
    it.each(COMMON_PATTERNS.map((p) => [p.label, p] as const))('pattern %s', (_name, pattern) => {
        check(pattern.code, pattern.time, pattern.space);
    });

    it('ignores comments and strings', () => {
        check('// for i while\nconst s = "for (;;) {";\nreturn s;', 'O(1)', 'O(1)');
    });

    it.each<[string, string, string?]>([
        ['for (let i = 0; i < 10; i++) { x++; }', 'O(1)'],
        ['for (let i = 0; i < n; i++) { if (a) { b(); } for (let j = 1; j < n; j *= 2) {} }', 'O(n log n)'],
        ['for (i = 0; i < n; i++)\n  for (j = 0; j < i; j++)\n    s++;\nfor (k = 0; k < n; k++) s++;', 'O(n²)'],
        ['for (let i = 2; i * i <= n; i++) {}', 'O(√n)'],
        ['while (n > 0) { n = Math.floor(n / 10); }', 'O(log n)'],
        ['while (!done) { step(); }', 'Unknown'],
        ['while (queue.length) { const x = queue.shift(); for (const y of g[x]) queue.push(y); }', 'Unknown'],
        ['items.forEach(x => { if (other.includes(x)) out.push(x); });', 'O(n²)', 'O(n)'],
        ['function factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}', 'O(n)', 'O(n)'],
        ['const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);', 'O(log n)'],
        ['function sub(start) { for (let i = start; i < n; i++) { path.push(i); sub(i + 1); path.pop(); } }', 'O(2ⁿ)'],
        [
            'def merge_sort(a):\n    if len(a) <= 1:\n        return a\n    mid = len(a) // 2\n    left = merge_sort(a[:mid])\n    right = merge_sort(a[mid:])\n    return merge(left, right)',
            'O(n log n)',
            'O(n)',
        ],
        ['def pairs(a):\n    for x in a:  # each\n        for y in a:\n            print(x, y)', 'O(n²)', 'O(1)'],
        ['def grid(n):\n    return [[0] * n for _ in range(n)]', 'O(n²)', 'O(n²)'],
        ['int[][] t = new int[n][n];', 'O(n²)', 'O(n²)'],
        ['function h(node) { if (!node) return 0; return 1 + Math.max(h(node.left), h(node.right)); }', 'O(n)'],
        ['function dfs(u) { seen.add(u); for (const v of g[u]) if (!seen.has(v)) dfs(v); }', 'Unknown'],
        [
            'def fib(n, memo={}):\n    if n in memo: return memo[n]\n    memo[n] = fib(n-1, memo) + fib(n-2, memo)\n    return memo[n]',
            'O(n)',
            'O(n)',
        ],
        ['const m = {}; for (const x of a) m[x] = 1;', 'O(n)', 'O(n)'],
        ['class A { constructor(a) { for (const x of a) this.toString(x); } }', 'O(n)'],
        ['hello world', 'Unknown'],
        ['for (;;) {', 'Unknown'],
    ])('%s', (code, time, space) => {
        check(code, time, space);
    });

    it('survives pathological input', () => {
        expect(() => analyzeCode(`${'/*'.repeat(5000)}${'('.repeat(5000)}`)).not.toThrow();
        expect(() => analyzeCode('for(;;)'.repeat(2800))).not.toThrow();
        check('a=x=>'.repeat(100), 'O(1)');
    });
});
