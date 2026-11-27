// Run: npx jiti src/features/time-complexity-calculator/lib/analyze.selfcheck.ts
import assert from 'node:assert/strict';
import { COMMON_PATTERNS } from './patterns';
import { analyzeCode } from './analyze';

const check = (code: string, time: string, space?: string) => {
    const result = analyzeCode(code);
    assert.equal(result.time.label, time, `time of:\n${code}\n${result.explanation.join('\n')}`);
    if (space) assert.equal(result.space.label, space, `space of:\n${code}`);
};

for (const pattern of COMMON_PATTERNS) check(pattern.code, pattern.time, pattern.space);

check('// for i while\nconst s = "for (;;) {";\nreturn s;', 'O(1)', 'O(1)');
check('for (let i = 0; i < 10; i++) { x++; }', 'O(1)');
check('for (let i = 0; i < n; i++) { if (a) { b(); } for (let j = 1; j < n; j *= 2) {} }', 'O(n log n)');
check('for (i = 0; i < n; i++)\n  for (j = 0; j < i; j++)\n    s++;\nfor (k = 0; k < n; k++) s++;', 'O(n²)');
check('for (let i = 2; i * i <= n; i++) {}', 'O(√n)');
check('while (n > 0) { n = Math.floor(n / 10); }', 'O(log n)');
check('while (!done) { step(); }', 'Unknown');
check('while (queue.length) { const x = queue.shift(); for (const y of g[x]) queue.push(y); }', 'Unknown');
check('items.forEach(x => { if (other.includes(x)) out.push(x); });', 'O(n²)', 'O(n)');
check('function factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}', 'O(n)', 'O(n)');
check('const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);', 'O(log n)');
check('function h(node) { if (!node) return 0; return 1 + Math.max(h(node.left), h(node.right)); }', 'O(n)');
check('function dfs(u) { seen.add(u); for (const v of g[u]) if (!seen.has(v)) dfs(v); }', 'Unknown');
check('function sub(start) { for (let i = start; i < n; i++) { path.push(i); sub(i + 1); path.pop(); } }', 'O(2ⁿ)');
check('def merge_sort(a):\n    if len(a) <= 1:\n        return a\n    mid = len(a) // 2\n    left = merge_sort(a[:mid])\n    right = merge_sort(a[mid:])\n    return merge(left, right)', 'O(n log n)', 'O(n)');
check('def pairs(a):\n    for x in a:  # each\n        for y in a:\n            print(x, y)', 'O(n²)', 'O(1)');
check('def grid(n):\n    return [[0] * n for _ in range(n)]', 'O(n²)', 'O(n²)');
check('int[][] t = new int[n][n];', 'O(n²)', 'O(n²)');
check('def fib(n, memo={}):\n    if n in memo: return memo[n]\n    memo[n] = fib(n-1, memo) + fib(n-2, memo)\n    return memo[n]', 'O(n)', 'O(n)');
check('const m = {}; for (const x of a) m[x] = 1;', 'O(n)', 'O(n)');
check('class A { constructor(a) { for (const x of a) this.toString(x); } }', 'O(n)');
check('hello world', 'Unknown');
check('for (;;) {', 'Unknown');
analyzeCode(`${'/*'.repeat(5000)}${'('.repeat(5000)}`);
check('a=x=>'.repeat(100), 'O(1)');
analyzeCode('for(;;)'.repeat(2800));

console.log('analyze ok');
