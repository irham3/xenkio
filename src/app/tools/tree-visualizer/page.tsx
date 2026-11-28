import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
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
    openGraph: {
        title: 'Tree Visualizer | Binary Tree and BST Traversal Animation',
        description:
            'Interactive Tree Visualizer for binary trees and BSTs with traversal animations.',
        type: 'website',
        images: [
            {
                url: '/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Xenkio | Free Browser-Based Tools',
                type: 'image/jpeg',
            },
        ],
    },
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
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />


            <TreeVisualizerClient />
        </div>
    );
}
