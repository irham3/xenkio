import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { generateCsvData, toCsv, type ConvertOptions } from './converter';

describe('json-to-csv', () => {
    it('behaves as specified', () => {
        const options: ConvertOptions = { delimiter: ',', flatten: true, escapeFormulas: true };
        const convert = (json: string, overrides: Partial<ConvertOptions> = {}) => {
            const merged = { ...options, ...overrides };
            return toCsv(generateCsvData(json, merged), merged.delimiter);
        };

        assert.equal(
            convert('[{"id":12345678901234567890,"a,b":"x\\ry","n":{"c":"say \\"hi\\""}},{"extra":null,"id":-5}]'),
            'id,"a,b",n.c,extra\n12345678901234567890,"x\ry","say ""hi""",\n-5,,,',
        );
        assert.equal(convert('[{"=h":"=1+1","n":"-5"}]'), "'=h,n\n'=1+1,-5");
        assert.equal(convert('[{"a":"=1+1"}]', { escapeFormulas: false }), 'a\n=1+1');
        // Leading newlines and full-width operators start formulas too.
        assert.equal(convert('[{"a":"\\n=1+1"},{"a":"\uff1d1+1"}]'), 'a\n"\'\n=1+1"\n\'\uff1d1+1');
        assert.equal(convert('[1,"two"]'), 'value\n1\ntwo');
        assert.equal(convert('{"__proto__":1,"a.b":2,"a":{"b":3},"e":{}}'), '__proto__,a.b,a.b_2,e\n1,2,3,{}');
        assert.equal(convert('{"a":{"b":1}}', { flatten: false, delimiter: ';' }), 'a\n"{""b"":1}"');
        assert.equal(convert('[]'), '');
    });
});
