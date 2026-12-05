import { useState, useCallback, useEffect } from 'react';
import type { TreeVisualizerState, TraversalType, TraversalStep, TreeMode, TreeNode } from '../types';
import {
    parseArrayInput,
    buildTreeFromArray,
    generateRandomTree,
    generateInorderSteps,
    generatePreorderSteps,
    generatePostorderSteps,
    generateLevelOrderSteps,
    invertTreeObj,
    rebuildAsBST,
    toLevelOrderString,
    levelOrderNodes,
    generateBSTInsertSteps,
    generateBSTSearchSteps,
    MAX_NODES,
} from '../lib/tree-utils';

const DEFAULT_ARRAY = '[1, 2, 3, null, 5, null, 7]';
const IDLE = { traversalSteps: [], currentStepIndex: 0, isPlaying: false };

const TRAVERSALS = {
    inorder: generateInorderSteps,
    preorder: generatePreorderSteps,
    postorder: generatePostorderSteps,
    'level-order': generateLevelOrderSteps,
};

const withTree = (state: TreeVisualizerState, root: TreeNode | null): TreeVisualizerState => ({
    ...state,
    ...IDLE,
    root,
    arrayInput: toLevelOrderString(root),
    error: null,
});

const startAnimation = (
    state: TreeVisualizerState,
    traversalType: TraversalType,
    traversalSteps: TraversalStep[],
): TreeVisualizerState => ({
    ...state,
    traversalType,
    traversalSteps,
    currentStepIndex: 0,
    isPlaying: true,
    error: null,
});

export function useTreeVisualizer() {
    const [state, setState] = useState<TreeVisualizerState>(() => ({
        mode: 'array',
        arrayInput: DEFAULT_ARRAY,
        root: buildTreeFromArray(parseArrayInput(DEFAULT_ARRAY)),
        error: null,
        traversalType: 'inorder',
        ...IDLE,
        speed: 800,
    }));

    // Search tree operations need a valid search tree, so entering that mode rebuilds it.
    const setMode = useCallback((mode: TreeMode) => {
        setState((prev) => {
            if (prev.mode === mode) return prev;
            const next = { ...prev, mode };
            return mode === 'bst' ? withTree(next, rebuildAsBST(prev.root)) : { ...next, ...IDLE, error: null };
        });
    }, []);

    const handleArrayInput = useCallback((arrayInput: string) => {
        setState((prev) => {
            try {
                const root = buildTreeFromArray(parseArrayInput(arrayInput));
                return { ...prev, ...IDLE, arrayInput, root, error: null };
            } catch (error) {
                // Keep showing the last valid tree while the user is still typing.
                return {
                    ...prev,
                    ...IDLE,
                    arrayInput,
                    error: error instanceof Error ? error.message : 'Invalid array.',
                };
            }
        });
    }, []);

    const generateRandom = useCallback(() => {
        setState((prev) => withTree(prev, generateRandomTree(prev.mode)));
    }, []);

    const invertCurrentTree = useCallback(() => {
        setState((prev) => (prev.root ? withTree(prev, invertTreeObj(prev.root)) : prev));
    }, []);

    // Animation interval
    useEffect(() => {
        if (!state.isPlaying) return;
        const timer = setInterval(() => {
            setState((prev) =>
                prev.currentStepIndex < prev.traversalSteps.length - 1
                    ? { ...prev, currentStepIndex: prev.currentStepIndex + 1 }
                    : { ...prev, isPlaying: false },
            );
        }, state.speed);
        return () => clearInterval(timer);
    }, [state.isPlaying, state.speed]);

    const playTraversal = useCallback((type: keyof typeof TRAVERSALS) => {
        setState((prev) => (prev.root ? startAnimation(prev, type, TRAVERSALS[type](prev.root)) : prev));
    }, []);

    const playBSTInsert = useCallback((val: number) => {
        setState((prev) => {
            const { steps, newRoot } = generateBSTInsertSteps(prev.root, val);
            if (levelOrderNodes(newRoot).length > MAX_NODES) {
                return { ...prev, error: `Trees are limited to ${MAX_NODES} nodes.` };
            }
            return startAnimation(withTree(prev, newRoot), 'bst-insert', steps);
        });
    }, []);

    const playBSTSearch = useCallback((val: number) => {
        setState((prev) =>
            prev.root ? startAnimation(prev, 'bst-search', generateBSTSearchSteps(prev.root, val)) : prev,
        );
    }, []);

    const togglePlay = useCallback(() => {
        setState((prev) => {
            if (prev.traversalSteps.length === 0) return prev;

            // If ended, replay
            if (!prev.isPlaying && prev.currentStepIndex >= prev.traversalSteps.length - 1) {
                return { ...prev, isPlaying: true, currentStepIndex: 0 };
            }

            return { ...prev, isPlaying: !prev.isPlaying };
        });
    }, []);

    const setSpeed = useCallback((speed: number) => {
        setState((prev) => ({ ...prev, speed }));
    }, []);

    const step = useCallback((delta: 1 | -1) => {
        setState((prev) => {
            const last = Math.max(0, prev.traversalSteps.length - 1);
            const currentStepIndex = Math.min(last, Math.max(0, prev.currentStepIndex + delta));
            return { ...prev, currentStepIndex, isPlaying: false };
        });
    }, []);

    return {
        state,
        handleArrayInput,
        generateRandom,
        playTraversal,
        togglePlay,
        setSpeed,
        step,
        invertCurrentTree,
        setMode,
        playBSTInsert,
        playBSTSearch,
    };
}
