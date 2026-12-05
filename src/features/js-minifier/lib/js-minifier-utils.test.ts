import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { beautifyJs, minifyJs } from './js-minifier-utils';

describe('js-minifier', () => {
    it('behaves as specified', () => {
        const program = `
// comment
const url = "http://x//y /* z */", re = /[/]"'{ +\\//g, half = 4 / 2 / 1 // tail
let a = 1
let b = a
++b
const t = \`line  one
  \${ \`nested \${ a + +b } }\` } // not a comment\`
function f(x) {
  if (x) /ab c/.test("ab c") && (a += 10)
  return
  x
}
const o = { k: { "}": [1, 2.5, .5, 1 .toString()] } }
class C { static #n = 1;
  *gen() { yield /y/.source }
  get n() { return C.#n }
}
;[a, b] = [b - -1, a < !--b]
const q = a ? .5 : o?.k
return [url, String(re), half, a, b, t, f(true), JSON.stringify(o), [...new C().gen()], new C().n, q.toString()]
`;

        // The compiled output must behave exactly like the source.
        const run = (code: string): unknown => new Function(code)();
        const expected = run(program);
        const minified = minifyJs(program);
        assert.deepEqual(run(minified), expected, minified);
        assert.deepEqual(run(beautifyJs(program, '  ')), expected);
        assert.deepEqual(run(beautifyJs(minified, '\t')), expected);
        assert.ok(!minified.includes('comment\n') && !minified.includes('// tail'));

        assert.equal(minifyJs('/*! MIT */\nvar a = 1 + 2 ;\n\n/* x */ a ++ ;'), '/*! MIT */var a=1+2;a++;');
        assert.equal(minifyJs('#!/usr/bin/env node\nrun()'), '#!/usr/bin/env node\nrun()');
        assert.equal(
            beautifyJs('p.catch(f);x=a?b:{c:"d"};return"$"', '  '),
            'p.catch(f);\nx = a ? b : {\n  c: "d"\n};\nreturn "$"\n',
        );
        assert.equal(
            beautifyJs('if(a){b=1;for(;;){c({d:1,e:[]})}}else{}', '  '),
            'if (a) {\n  b = 1;\n  for (;;) {\n    c({\n      d: 1,\n      e: []\n    })\n  }\n} else {}\n',
        );
        for (const bad of ['a("x)', '`x', '/* x', 'f(]', '{']) assert.throws(() => minifyJs(bad), /on line 1/, bad);
    });
});
