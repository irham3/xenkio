// Run: npx jiti src/features/case-converter/lib/convert-case.selfcheck.ts
import assert from 'node:assert/strict';
import { convertCase } from './convert-case';

assert.equal(convertCase("Hello, world's HTMLParser2Go!", 'camel'), 'helloWorldsHtmlParser2Go');
assert.equal(convertCase('éléphantÉtoile ABC', 'snake'), 'éléphant_étoile_abc');
assert.equal(convertCase('first name\nlast name', 'constant'), 'FIRST_NAME\nLAST_NAME');
assert.equal(convertCase('(hello) "world" well-known don\'t', 'title'), '(Hello) "World" Well-Known Don\'t');
assert.equal(convertCase('élan vital. "ça va?" yes\n\nnext', 'sentence'), 'Élan vital. "Ça va?" Yes\n\nNext');
assert.equal(convertCase('3.14 is pi. 2 go', 'sentence'), '3.14 is pi. 2 go');
assert.equal(convertCase(`a.${'\n'.repeat(100_000)}1 b`, 'sentence').slice(-3), '1 b');
assert.equal(convertCase('hello world', 'alternating'), 'hElLo WoRlD');
assert.equal(convertCase('Héllo É 1', 'inverse'), 'hÉLLO é 1');

console.log('convert-case ok');
