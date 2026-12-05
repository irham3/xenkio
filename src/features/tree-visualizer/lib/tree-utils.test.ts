import { describe, expect, it } from 'vitest';
import {
    buildTreeFromArray,
    generateBSTInsertSteps,
    generateBSTSearchSteps,
    generateInorderSteps,
    generateRandomTree,
    invertTreeObj,
    layoutTree,
    MAX_NODES,
    parseArrayInput,
    rebuildAsBST,
    toLevelOrderString,
} from './tree-utils';

const build = (input: string) => buildTreeFromArray(parseArrayInput(input));
const output = (steps: { outputVals: number[] }[]) => steps[steps.length - 1].outputVals;

describe('tree utils', () => {
    const tree = build('[1, 2, 3, null, 5, null, 7]');

    it('round-trips LeetCode arrays and traverses in order', () => {
        expect(toLevelOrderString(tree)).toBe('[1, 2, 3, null, 5, null, 7]');
        expect(output(generateInorderSteps(tree))).toEqual([2, 5, 1, 3, 7]);
        expect(toLevelOrderString(invertTreeObj(tree))).toBe('[1, 3, 2, 7, null, 5]');
        expect(build('[]')).toBeNull();
    });

    it('rejects malformed and oversized input', () => {
        expect(() => build('[1, 5abc]')).toThrow(/not a number/);
        expect(() => build('[1, null, null, 4]')).toThrow(/no parent/);
        expect(() => build('[null, 4]')).toThrow(/no parent/);
        const tooMany = `[${Array.from({ length: MAX_NODES + 1 }, (_, i) => i).join(',')}]`;
        expect(() => parseArrayInput(tooMany)).toThrow(/limited/);
    });

    it('keeps search tree operations correct', () => {
        const bst = rebuildAsBST(build('[5, 9, 1, 3]'));
        expect(output(generateInorderSteps(bst))).toEqual([1, 3, 5, 9]);
        expect(generateBSTSearchSteps(bst, 3).at(-1)?.description).toBe('Found 3');
        expect(generateBSTInsertSteps(bst, 3).steps.at(-1)?.description).toBe('3 is already in the tree');
        expect(toLevelOrderString(generateBSTInsertSteps(bst, 4).newRoot)).toBe(
            '[5, 1, 9, null, 3, null, null, null, 4]',
        );
        expect(toLevelOrderString(bst)).toBe('[5, 1, 9, null, 3]');
    });

    it('gives a degenerate chain a distinct column per node', () => {
        const chain = rebuildAsBST(build('[1, null, 2, null, 3]'));
        expect(layoutTree(chain)).toEqual({ root: chain, width: 144, height: 196 });
    });

    it('generates random trees that survive a round trip', () => {
        for (let i = 0; i < 50; i++) {
            const random = generateRandomTree('array');
            expect(toLevelOrderString(build(toLevelOrderString(random)))).toBe(toLevelOrderString(random));
        }
    });

    it('lays out a full-size skewed tree', () => {
        const values = Array.from({ length: MAX_NODES }, (_, i) => i);
        const chain = rebuildAsBST(buildTreeFromArray(values));
        expect(layoutTree(chain).height).toBe(56 + (MAX_NODES - 1) * 70);
    });
});
