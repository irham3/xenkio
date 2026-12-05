import { TreeNode, TraversalStep } from '../types';

// Past this the drawing is unreadable and the step-by-step animation takes minutes.
export const MAX_NODES = 255;

type Side = 'left' | 'right';
const SIDES: readonly Side[] = ['left', 'right'];

const NODE_SPACING = 44;
const LEVEL_SPACING = 70;
const MARGIN = 28;

let lastId = 0;
const createNode = (val: number): TreeNode => ({ id: `node-${++lastId}`, val, left: null, right: null });

/** Parses a LeetCode style array such as "[1,2,3,null,5]". Throws with a readable message. */
export function parseArrayInput(input: string): (number | null)[] {
    const cleaned = input
        .trim()
        .replace(/^\[|\]$/g, '')
        .trim()
        .replace(/,$/, '');
    if (!cleaned) return [];

    const values = cleaned.split(',').map((s) => {
        const token = s.trim();
        if (token === '' || token.toLowerCase() === 'null') return null;
        const num = Number(token);
        if (!Number.isFinite(num)) throw new Error(`"${token.slice(0, 20)}" is not a number or null.`);
        return num;
    });

    if (values.filter((v) => v !== null).length > MAX_NODES) {
        throw new Error(`Trees are limited to ${MAX_NODES} nodes.`);
    }
    return values;
}

export function buildTreeFromArray(arr: (number | null)[]): TreeNode | null {
    const [first, ...rest] = arr;
    const root = first === null || first === undefined ? null : createNode(first);
    const queue: TreeNode[] = root ? [root] : [];
    let i = 0;

    for (let head = 0; head < queue.length && i < rest.length; head++) {
        for (const side of SIDES) {
            const val = rest[i++];
            if (val === null || val === undefined) continue;
            const child = createNode(val);
            queue[head][side] = child;
            queue.push(child);
        }
    }

    const orphan = (root ? rest.slice(i) : rest).find((v) => v !== null);
    if (orphan !== undefined) throw new Error(`${orphan} has no parent: its position is under a null node.`);

    return root;
}

export function levelOrderNodes(root: TreeNode | null): TreeNode[] {
    const nodes = root ? [root] : [];
    for (let head = 0; head < nodes.length; head++) {
        const { left, right } = nodes[head];
        if (left) nodes.push(left);
        if (right) nodes.push(right);
    }
    return nodes;
}

export function toLevelOrderString(root: TreeNode | null): string {
    const queue: (TreeNode | null)[] = [root];
    const values: (number | null)[] = [];
    for (let head = 0; head < queue.length; head++) {
        const node = queue[head];
        values.push(node ? node.val : null);
        if (node) queue.push(node.left, node.right);
    }
    while (values.length > 0 && values[values.length - 1] === null) values.pop();
    return `[${values.map(String).join(', ')}]`;
}

export function insertBST(root: TreeNode | null, val: number): TreeNode {
    if (!root) return createNode(val);

    if (val < root.val) {
        root.left = insertBST(root.left, val);
    } else if (val > root.val) {
        root.right = insertBST(root.right, val);
    }
    // Duplicate values ignored
    return root;
}

/** Reinserts the values in level order, which leaves a valid search tree unchanged in shape. */
export function rebuildAsBST(root: TreeNode | null): TreeNode | null {
    return levelOrderNodes(root).reduce<TreeNode | null>((tree, node) => insertBST(tree, node.val), null);
}

const randomValue = () => Math.floor(Math.random() * 100);

export function generateRandomTree(mode: 'array' | 'bst'): TreeNode {
    const size = Math.floor(Math.random() * 8) + 5; // 5 to 12 nodes
    const root = createNode(randomValue());

    if (mode === 'bst') {
        const values = new Set([root.val]);
        while (values.size < size) values.add(randomValue());
        values.forEach((val) => insertBST(root, val));
        return root;
    }

    // Attach nodes to random free child slots, at most four levels deep.
    const slotsUnder = (parent: TreeNode, depth: number) => SIDES.map((side) => ({ parent, side, depth }));
    const slots = slotsUnder(root, 1);
    for (let count = 1; count < size; count++) {
        const [slot] = slots.splice(Math.floor(Math.random() * slots.length), 1);
        const child = createNode(randomValue());
        slot.parent[slot.side] = child;
        if (slot.depth < 3) slots.push(...slotsUnder(child, slot.depth + 1));
    }
    return root;
}

type Order = 'preorder' | 'inorder' | 'postorder';

// Tree Traversal Generators returning steps for animation
function depthFirstSteps(root: TreeNode | null, order: Order): TraversalStep[] {
    const steps: TraversalStep[] = [];
    const visitedIds: string[] = [];
    const outputVals: number[] = [];

    const record = (currentId: string | null) =>
        steps.push({ visitedIds: [...visitedIds], currentId, outputVals: [...outputVals] });

    function visit(node: TreeNode) {
        visitedIds.push(node.id);
        outputVals.push(node.val);
        record(node.id);
    }

    function traverse(node: TreeNode | null) {
        if (!node) return;
        if (order === 'preorder') visit(node);
        else record(node.id);
        traverse(node.left);
        if (order === 'inorder') visit(node);
        traverse(node.right);
        if (order === 'postorder') visit(node);
    }

    traverse(root);
    record(null);
    return steps;
}

export const generateInorderSteps = (root: TreeNode | null) => depthFirstSteps(root, 'inorder');
export const generatePreorderSteps = (root: TreeNode | null) => depthFirstSteps(root, 'preorder');
export const generatePostorderSteps = (root: TreeNode | null) => depthFirstSteps(root, 'postorder');

export function generateLevelOrderSteps(root: TreeNode | null): TraversalStep[] {
    const nodes = levelOrderNodes(root);
    if (nodes.length === 0) return [];

    const step = (count: number, currentId: string | null): TraversalStep => {
        const visited = nodes.slice(0, count);
        return { visitedIds: visited.map((n) => n.id), currentId, outputVals: visited.map((n) => n.val) };
    };

    return [...nodes.map((node, i) => step(i + 1, node.id)), step(nodes.length, null)];
}

export function generateBSTSearchSteps(root: TreeNode | null, targetVal: number): TraversalStep[] {
    const steps: TraversalStep[] = [];
    const visitedIds: string[] = [];
    let current = root;

    while (current) {
        visitedIds.push(current.id);
        steps.push({ visitedIds: [...visitedIds], currentId: current.id, outputVals: [targetVal] });

        if (targetVal === current.val) break;
        current = targetVal < current.val ? current.left : current.right;
    }

    const description = current ? `Found ${targetVal}` : `${targetVal} is not in the tree`;
    steps.push({ visitedIds: [...visitedIds], currentId: current?.id ?? null, outputVals: [targetVal], description });

    return steps;
}

export function generateBSTInsertSteps(
    root: TreeNode | null,
    targetVal: number,
): { steps: TraversalStep[]; newRoot: TreeNode } {
    const cloneNode = (node: TreeNode | null): TreeNode | null =>
        node && { ...node, left: cloneNode(node.left), right: cloneNode(node.right) };

    // The search path before insertion is the path the new node takes.
    const search = generateBSTSearchSteps(root, targetVal);
    const last = search[search.length - 1];
    const path = search.slice(0, -1);
    const newRoot = insertBST(cloneNode(root), targetVal);

    if (last.currentId) {
        return { steps: [...path, { ...last, description: `${targetVal} is already in the tree` }], newRoot };
    }

    const inserted = levelOrderNodes(newRoot).find((n) => n.val === targetVal);
    const visitedIds = inserted ? [...last.visitedIds, inserted.id] : last.visitedIds;
    const done: TraversalStep = {
        visitedIds,
        currentId: inserted?.id ?? null,
        outputVals: [targetVal],
        description: `Inserted ${targetVal}`,
    };

    return { steps: [...path, done], newRoot };
}

/**
 * Positions nodes in place: one column per node in in-order sequence, one row per level,
 * so nodes never overlap however skewed the tree is. Returns the drawing size.
 */
export function layoutTree(root: TreeNode | null): { root: TreeNode | null; width: number; height: number } {
    let column = 0;
    let maxDepth = 0;

    function traverse(node: TreeNode | null, depth: number): number {
        if (!node) return -1; // null node height = -1

        const leftHeight = traverse(node.left, depth + 1);
        node.x = MARGIN + column++ * NODE_SPACING;
        node.y = MARGIN + depth * LEVEL_SPACING;
        node.depth = depth;
        maxDepth = Math.max(maxDepth, depth);
        const rightHeight = traverse(node.right, depth + 1);

        node.height = Math.max(leftHeight, rightHeight) + 1;
        node.balanceFactor = leftHeight - rightHeight;
        return node.height;
    }

    traverse(root, 0);

    return {
        root,
        width: MARGIN * 2 + Math.max(0, column - 1) * NODE_SPACING,
        height: MARGIN * 2 + maxDepth * LEVEL_SPACING,
    };
}

export function invertTreeObj(root: TreeNode | null): TreeNode | null {
    if (!root) return null;
    return { ...root, left: invertTreeObj(root.right), right: invertTreeObj(root.left) };
}
