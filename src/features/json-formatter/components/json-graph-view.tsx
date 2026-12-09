import { useState } from 'react';
import { CaretRight, CaretDown, BracketsCurly, Cube, TextT, ListBullets, Hash } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import type { JsonNode } from '../lib/json-parse';

// Large documents are rendered in pages and deep levels start collapsed, so the tree stays responsive.
const CHILD_PAGE_SIZE = 100;
const EXPANDED_LEVELS = 2;

export function JsonGraphView({ data }: { data: JsonNode }) {
    return (
        <div className="w-full h-full overflow-auto p-4 bg-surface font-mono text-sm">
            <TreeNode name="root" node={data} level={0} />
        </div>
    );
}

interface TreeNodeProps {
    name: string;
    node: JsonNode;
    level: number;
}

function getChildren(node: JsonNode): { name: string; node: JsonNode }[] {
    if (node.kind === 'array') return node.items.map((item, index) => ({ name: String(index), node: item }));
    if (node.kind === 'object') return node.entries.map((entry) => ({ name: entry.key, node: entry.value }));
    return [];
}

function TreeIcon({ node }: { node: JsonNode }) {
    if (node.kind === 'array') return <ListBullets weight="bold" className="w-3 h-3 text-primary-700" />;
    if (node.kind === 'object') return <BracketsCurly className="w-3 h-3 text-primary-700" weight="bold" />;
    if (node.kind === 'string') return <TextT className="w-3 h-3 text-green-500" weight="bold" />;
    if (node.kind === 'number') return <Hash weight="bold" className="w-3 h-3 text-orange-600" />;
    return <Cube weight="bold" className="w-3 h-3 text-gray-500" />;
}

function TreeNode({ name, node, level }: TreeNodeProps) {
    const [expanded, setExpanded] = useState(level < EXPANDED_LEVELS);
    const [limit, setLimit] = useState(CHILD_PAGE_SIZE);
    const isContainer = node.kind === 'array' || node.kind === 'object';
    const childCount = node.kind === 'array' ? node.items.length : node.kind === 'object' ? node.entries.length : 0;
    const canToggle = childCount > 0;

    return (
        <div className="ml-2 select-none">
            <div
                className={cn(
                    'flex items-center gap-2 py-1 px-2 rounded hover:bg-gray-100 transition-colors group',
                    canToggle ? 'cursor-pointer' : 'cursor-default',
                )}
                onClick={canToggle ? () => setExpanded(!expanded) : undefined}
            >
                {canToggle ? (
                    expanded ? (
                        <CaretDown className="w-3 h-3 text-gray-400" weight="bold" />
                    ) : (
                        <CaretRight className="w-3 h-3 text-gray-400" weight="bold" />
                    )
                ) : (
                    <span className="w-3 h-3" />
                )}

                <TreeIcon node={node} />

                <span className="text-gray-600 font-medium">
                    {name}
                    {level > 0 && <span className="text-gray-400 mx-1">:</span>}
                </span>

                {node.kind !== 'array' && node.kind !== 'object' ? (
                    <span
                        className={cn(
                            'font-medium break-all',
                            node.kind === 'string'
                                ? 'text-green-700'
                                : node.kind === 'number'
                                  ? 'text-orange-700'
                                  : node.raw === 'null'
                                    ? 'text-gray-600'
                                    : 'text-primary-700',
                        )}
                    >
                        {node.raw}
                    </span>
                ) : (
                    <span className="text-xs text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 group-hover:bg-surface group-hover:border-gray-200 transition-colors">
                        {node.kind === 'array' ? `Array(${childCount})` : 'Object'}
                    </span>
                )}
            </div>

            {isContainer && expanded && canToggle && (
                <div className="border-l border-gray-100 ml-3 pl-1">
                    {getChildren(node)
                        .slice(0, limit)
                        .map((child, index) => (
                            <TreeNode key={index} name={child.name} node={child.node} level={level + 1} />
                        ))}
                    {childCount > limit && (
                        <button
                            onClick={() => setLimit(limit + CHILD_PAGE_SIZE)}
                            className="ml-4 py-1 text-xs font-medium text-primary-600 hover:text-primary-700 cursor-pointer"
                        >
                            Show more ({childCount - limit} remaining)
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
