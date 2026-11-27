// Run: npx jiti src/features/tree-visualizer/lib/tree-utils.selfcheck.ts
import assert from 'node:assert/strict';
import {
    buildTreeFromArray, generateBSTInsertSteps, generateBSTSearchSteps, generateInorderSteps,
    generateRandomTree, invertTreeObj, layoutTree, parseArrayInput, rebuildAsBST, toLevelOrderString,
} from './tree-utils';

const build = (input: string) => buildTreeFromArray(parseArrayInput(input));
const output = (steps: { outputVals: number[] }[]) => steps[steps.length - 1].outputVals;

const tree = build('[1, 2, 3, null, 5, null, 7]');
assert.equal(toLevelOrderString(tree), '[1, 2, 3, null, 5, null, 7]');
assert.deepEqual(output(generateInorderSteps(tree)), [2, 5, 1, 3, 7]);
assert.equal(toLevelOrderString(invertTreeObj(tree)), '[1, 3, 2, 7, null, 5]');
assert.throws(() => build('[1, 5abc]'), /not a number/);
assert.throws(() => build('[1, null, null, 4]'), /no parent/);
assert.throws(() => build('[null, 4]'), /no parent/);
assert.equal(build('[]'), null);

const bst = rebuildAsBST(build('[5, 9, 1, 3]'));
assert.deepEqual(output(generateInorderSteps(bst)), [1, 3, 5, 9]);
assert.equal(generateBSTSearchSteps(bst, 3).at(-1)?.description, 'Found 3');
assert.equal(generateBSTInsertSteps(bst, 3).steps.at(-1)?.description, '3 is already in the tree');
assert.equal(toLevelOrderString(generateBSTInsertSteps(bst, 4).newRoot), '[5, 1, 9, null, 3, null, null, null, 4]');
assert.equal(toLevelOrderString(bst), '[5, 1, 9, null, 3]');

// A degenerate chain still gets a distinct column per node.
const chain = rebuildAsBST(build('[1, null, 2, null, 3]'));
assert.deepEqual(layoutTree(chain), { root: chain, width: 144, height: 196 });

for (let i = 0; i < 200; i++) {
    const random = generateRandomTree('array');
    assert.equal(toLevelOrderString(build(toLevelOrderString(random))), toLevelOrderString(random));
}

console.log('tree-utils ok');
