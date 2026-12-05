import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { jsonToYaml, validateAndFormatYaml, yamlToJson } from './yaml-utils';

describe('yaml-validator', () => {
    it('behaves as specified', () => {
        const dates = "day: 2024-01-01\ntext: '2024-01-01'\nat: 2024-01-01 10:00:00 +07:00";
        assert.equal(validateAndFormatYaml(dates).output, dates);
        assert.deepEqual(JSON.parse(yamlToJson(`${dates}\nbin: !!binary aGk=\n2024-02-02: x`).output), {
            day: '2024-01-01',
            text: '2024-01-01',
            at: '2024-01-01 10:00:00 +07:00',
            bin: 'aGk=',
            '2024-02-02': 'x',
        });

        assert.equal(validateAndFormatYaml('a: |+\n  x\n\n').output, 'a: |+\n  x\n');
        assert.equal(validateAndFormatYaml('a: 1\n---\nb: 2').output, 'a: 1\n---\nb: 2');
        assert.equal(yamlToJson('# nothing').output, 'null');
        assert.deepEqual(JSON.parse(yamlToJson('b: &b {x: 1}\nc:\n  <<: *b\nd: *b').output).d, { x: 1 });

        const cycle = 'a: &a [*a]';
        assert.equal(validateAndFormatYaml(cycle).isValid, true);
        assert.match(yamlToJson(cycle).error?.message ?? '', /circular/);

        let bomb = 'l0: &l0 [x,x,x,x,x,x,x,x,x,x]\n';
        for (let i = 1; i < 10; i++)
            bomb += `l${i}: &l${i} [${Array(10)
                .fill(`*l${i - 1}`)
                .join(',')}]\n`;
        assert.ok(validateAndFormatYaml(bomb).output.length < bomb.length * 3);
        assert.match(yamlToJson(bomb).error?.message ?? '', /expand/);

        const longString = `a: &a ${'x'.repeat(100_000)}\nb: [${Array(100).fill('*a').join(',')}]`;
        assert.match(validateAndFormatYaml(longString).error?.message ?? '', /expand/);

        assert.deepEqual(validateAndFormatYaml('a: 1\n b: 2').error?.line, 2);
        assert.equal(yamlToJson('x: .inf').isValid, false);
        assert.equal(validateAndFormatYaml(`${'['.repeat(50_000)}`).isValid, false);
        assert.equal(jsonToYaml(`${'['.repeat(100_000)}${']'.repeat(100_000)}`).isValid, false);
        assert.equal(jsonToYaml('{"a":"2024-01-01","b":"yes"}').output, "a: '2024-01-01'\nb: 'yes'");
        assert.equal(jsonToYaml('{\n  "a": 1,\n}').error?.line, 3);
    });
});
