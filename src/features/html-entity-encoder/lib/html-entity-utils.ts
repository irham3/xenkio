import { EntityMode, HtmlEntityStats } from '../types';

const RESERVED: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

export function encodeHtmlEntities(text: string, encodeNonAscii: boolean): string {
    const reserved = text.replace(/[&<>"']/g, (char) => RESERVED[char]);
    if (!encodeNonAscii) return reserved;
    // The u flag keeps surrogate pairs together, so an emoji becomes one entity.
    return reserved.replace(/[^\x00-\x7f]/gu, (char) => `&#${char.codePointAt(0)};`);
}

export function decodeHtmlEntities(text: string): string {
    // The browser knows every named and numeric entity. Only complete references reach
    // innerHTML, so no markup can be created, and one pass never decodes twice.
    const decoder = document.createElement('textarea');
    return text.replace(/&(#\d+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (entity) => {
        decoder.innerHTML = entity;
        return decoder.value;
    });
}

export function calculateStats(original: string, result: string, mode: EntityMode): HtmlEntityStats {
    let entitiesCount = 0;

    if (mode === 'encode') {
        // Count entities in the result
        const matches = result.match(/&[#a-zA-Z0-9]+;/g);
        entitiesCount = matches ? matches.length : 0;
    } else {
        // Count entities in the original
        const matches = original.match(/&[#a-zA-Z0-9]+;/g);
        entitiesCount = matches ? matches.length : 0;
    }

    return {
        originalChars: original.length,
        resultChars: result.length,
        entitiesCount,
        sizeDiff: result.length - original.length,
    };
}
