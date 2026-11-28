// Run: npx jiti src/features/json-formatter/lib/json-parse.selfcheck.ts
import assert from 'node:assert/strict';
import { parseJson, stringifyJson } from './json-parse';
import { jsonToTypeScript } from './json-utils';

const source = '{"b":[1,{"c":null},[]],"a":{"id":12345678901234567890,"pi":1.00000000000000000001},"s":"q\\"\\u00e9 😀","e":{}}';
assert.equal(stringifyJson(parseJson(source), ''), source);
assert.equal(
    stringifyJson(parseJson('{"b":[1,2],"a":{}}'), '  '),
    JSON.stringify({ b: [1, 2], a: {} }, null, 2),
);
assert.equal(stringifyJson(parseJson('\uFEFF{"b":1,"a":2}'), '', true), '{"a":2,"b":1}');

for (const bad of ['', '{"a":1,}', '[1 2]', '{a:1}', '"x\ny"', '01', '{"a":1} x', '['.repeat(5000)]) {
    assert.throws(() => parseJson(bad), { name: 'JsonSyntaxError' }, bad.slice(0, 20));
}
assert.throws(() => parseJson('{\n  "a": tru\n}'), /line 2, column 8/);

const types = jsonToTypeScript('{"my-key":1,"users":[{"name":"a"},{"name":null,"age":2}],"mix":[1,"a"]}');
assert.match(types, /"my-key": number;/);
assert.match(types, /users: User\[\];/);
assert.match(types, /name: string \| null;/);
assert.match(types, /age\?: number;/);
assert.match(types, /mix: \(number \| string\)\[\];/);

console.log('json-parse ok');
