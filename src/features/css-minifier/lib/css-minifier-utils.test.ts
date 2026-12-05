import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { beautifyCss, minifyCss } from './css-minifier-utils';

describe('css-minifier', () => {
    it('behaves as specified', () => {
        assert.equal(
            minifyCss(`
/*! keep */
.a  :hover , .b > .c ~ .d { color : red ; width: calc( 100% - (2px + 1em) ) ; }
.e::after { content: "  /* not a comment */ ; } " }
.f { background: url(data:image/svg+xml;utf8,<svg a='/*'/>); margin: 0 auto !important; }
@media screen and (max-width : 768px) { .g { --x: { a : b } ; } }
`),
            '/*! keep */.a :hover,.b>.c~.d{color:red;width:calc(100% - (2px + 1em))}' +
                '.e::after{content:"  /* not a comment */ ; } "}' +
                ".f{background:url(data:image/svg+xml;utf8,<svg a='/*'/>);margin:0 auto!important}" +
                '@media screen and (max-width :768px){.g{--x:{ a : b }}}',
        );
        assert.equal(minifyCss('.a/**/.b .c/* x */ .d{margin:1px/**/2px}'), '.a.b .c .d{margin:1px 2px}');
        assert.equal(minifyCss('.\\31 0 .x{}'), '.\\31 0 .x{}');
        assert.throws(() => minifyCss('a{content:"x}'), /Unterminated string/);
        assert.throws(() => minifyCss('a{color:red}}'), /Unexpected/);
        assert.throws(() => minifyCss('a{color:red'), /Missing/);

        assert.equal(
            beautifyCss('/* c */a,b>c{color:red;margin:0!important}@media (min-width:1px){d{e:rgb(0,0,0)}}', '  '),
            '/* c */\na,\nb > c {\n  color: red;\n  margin: 0 !important;\n}\n\n@media (min-width: 1px) {\n  d {\n    e: rgb(0, 0, 0);\n  }\n}\n',
        );
    });
});
