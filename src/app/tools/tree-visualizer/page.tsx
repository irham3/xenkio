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
                summary="Tree Visualizer draws binary trees from a level-order array or binary search tree insertions, animates pre-order, in-order, post-order and level-order traversals, and exports SVG or PNG."
                questions={[
                    {
                        question: "What array format does it accept?",
                        answer: "Comma separated numbers in level order, null for a missing child, brackets optional. Values under a null parent are errors; the maximum is 255 nodes.",
                    },
                    {
                        question: "How are search tree duplicates treated?",
                        answer: "They are ignored. Switching to search tree mode reinserts the values on screen, which removes duplicates and may change the tree's shape.",
                    },
                ]}
            />
        </>
    );
}
