import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { TreeVisualizer } from '@/features/tree-visualizer/components/tree-visualizer';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Binary Tree and BST Visualizer',
    description:
        'Build binary trees from arrays, insert into a binary search tree and watch inorder, preorder, postorder and breadth-first traversals.',
    keywords: [
        'tree visualizer',
        'binary tree visualizer',
        'BST visualizer',
        'tree traversal animation',
        'inorder traversal',
        'preorder traversal',
        'postorder traversal',
        'level order traversal',
        'binary search tree',
    ],
};

export default function TreeVisualizerPage() {
    return (
        <ToolPage
            slug="tree-visualizer"
            name="Tree Visualizer"
            category="DeveloperApplication"
            features={[
                'Array to Binary Tree generation',
                'Inorder Traversal Animation',
                'Preorder Traversal Animation',
                'Postorder Traversal Animation',
                'Breadth-First Search (BFS) Animation',
                'Export Tree as SVG or PNG',
            ]}
            tool={<TreeVisualizer />}
        >
            <ToolGuide
                title="What does the Tree Visualizer show?"
                summary="Tree Visualizer draws binary trees from a level-order array or binary search tree insertions, animates pre-order, in-order, post-order and level-order traversals, and exports SVG or PNG."
                questions={[
                    {
                        question: 'What array format does it accept?',
                        answer: 'Comma separated numbers in level order, null for a missing child, brackets optional. Values under a null parent are errors; the maximum is 255 nodes.',
                    },
                    {
                        question: 'How are search tree duplicates treated?',
                        answer: "They are ignored. Switching to search tree mode reinserts the values on screen, which removes duplicates and may change the tree's shape.",
                    },
                ]}
            />
        </ToolPage>
    );
}
