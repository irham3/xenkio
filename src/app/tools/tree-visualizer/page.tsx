import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { ToolGuide } from '@/components/tools/tool-guide';
import { notFound } from 'next/navigation';
import TreeVisualizerClient from './client';

const slug = 'tree-visualizer';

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
        'binary search tree'
    ],
};

export default function TreeVisualizerPage() {
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Tree Visualizer',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Array to Binary Tree generation',
            'Inorder Traversal Animation',
            'Preorder Traversal Animation',
            'Postorder Traversal Animation',
            'Breadth-First Search (BFS) Animation',
            'Export Tree as SVG or PNG'
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />


                <TreeVisualizerClient />
            </div>
            <ToolGuide
                title="What does the Tree Visualizer show?"
                summary="Tree Visualizer draws binary trees from a level-order array such as [1, 2, 3, null, 5] or from values inserted into a binary search tree. It animates pre-order, in-order, post-order and level-order traversals, traces search and insert paths, and exports the drawing as SVG or PNG."
                steps={[
                    "Choose Level-Order Array or Binary Search Tree.",
                    "Type an array, insert or search a value, or press Random Tree.",
                    "Pick a traversal under Algorithms.",
                    "Pause, step through the animation or change its delay, then export the tree.",
                ]}
                questions={[
                    {
                        question: "What array format does it accept?",
                        answer: "Comma separated numbers in level order, with null marking a missing child, in the style used on LeetCode. Square brackets are optional. A value placed under a null parent is reported as an error, and a tree can hold at most 255 nodes.",
                    },
                    {
                        question: "How are duplicate values treated in a binary search tree?",
                        answer: "They are ignored. Smaller values go left and larger values go right. Switching to search tree mode reinserts the values already on screen, which removes duplicates and may change the tree's shape. Invert Tree is disabled in that mode.",
                    },
                    {
                        question: "What is the difference between the four traversals?",
                        answer: "Pre-order visits the node before its subtrees, in-order visits it between the left and right subtrees, and post-order visits it after both. Level-order reads the tree row by row from the top. In a search tree, in-order lists values in ascending order.",
                    },
                ]}
            />
        </>
    );
}
