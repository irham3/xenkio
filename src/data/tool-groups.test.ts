import { describe, expect, it } from 'vitest';
import { toolSlug } from '@/lib/tool-slug';
import { TOOL_GROUPS } from './tool-groups';
import { TOOLS } from './tools';

describe('tool groups', () => {
    it.each(Object.keys(TOOL_GROUPS))('places every %s tool in exactly one group', (categoryId) => {
        const grouped = TOOL_GROUPS[categoryId].flatMap((group) => group.slugs);
        const all = TOOLS.filter((tool) => tool.categoryId === categoryId).map(toolSlug);
        expect(grouped.sort()).toEqual(all.sort());
    });
});
