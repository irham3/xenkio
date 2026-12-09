import {
    PDFArray,
    PDFDict,
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFNumber,
    PDFObject,
    PDFRef,
    PDFString,
} from 'pdf-lib';
import { resolveDestination } from '@/features/merge-pdf/lib/pdf-utils';

/** One bookmark. `target` is whatever identifies its page at the current step. */
export interface OutlineNode<T> {
    title: string;
    target: T | undefined;
    /** The destination after the page: the view type and its numbers, such as /XYZ left top zoom. */
    view: PDFObject[];
    open: boolean;
    children: OutlineNode<T>[];
}

const MAX_OUTLINE_ITEMS = 10_000;

function titleOf(item: PDFDict): string {
    const title = item.lookup(PDFName.of('Title'));
    return title instanceof PDFString || title instanceof PDFHexString ? title.decodeText() : '';
}

function destinationOf(document: PDFDocument, item: PDFDict): PDFArray | undefined {
    const direct = item.get(PDFName.of('Dest'));
    if (direct !== undefined) return resolveDestination(document, direct);
    const action = item.lookupMaybe(PDFName.of('A'), PDFDict);
    if (action?.lookup(PDFName.of('S')) !== PDFName.of('GoTo')) return undefined;
    return resolveDestination(document, action.get(PDFName.of('D')));
}

/** Reads a document's bookmarks, with each one's target page given as its index. */
export function readOutline(document: PDFDocument): OutlineNode<number>[] {
    const pageIndex = new Map(document.getPages().map((page, index) => [page.ref, index]));
    const seen = new Set<PDFDict>();

    const readLevel = (first: PDFDict | undefined): OutlineNode<number>[] => {
        const nodes: OutlineNode<number>[] = [];
        for (let item = first; item && !seen.has(item) && seen.size < MAX_OUTLINE_ITEMS;) {
            seen.add(item);
            const destination = destinationOf(document, item);
            const page = destination?.get(0);
            const count = item.lookupMaybe(PDFName.of('Count'), PDFNumber);
            nodes.push({
                title: titleOf(item),
                target: page instanceof PDFRef ? pageIndex.get(page) : undefined,
                view: destination ? destination.asArray().slice(1) : [],
                open: (count?.asNumber() ?? 0) > 0,
                children: readLevel(item.lookupMaybe(PDFName.of('First'), PDFDict)),
            });
            item = item.lookupMaybe(PDFName.of('Next'), PDFDict);
        }
        return nodes;
    };

    const root = document.catalog.lookupMaybe(PDFName.of('Outlines'), PDFDict);
    return readLevel(root?.lookupMaybe(PDFName.of('First'), PDFDict));
}

/**
 * Moves bookmarks onto new targets. A bookmark whose page is gone is dropped, unless one of its
 * children survives; it then points where its first surviving child does.
 */
export function placeOutline<T, U>(nodes: OutlineNode<T>[], place: (target: T) => U | undefined): OutlineNode<U>[] {
    return nodes.flatMap((node) => {
        const children = placeOutline(node.children, place);
        const target = node.target === undefined ? undefined : place(node.target);
        if (target !== undefined) return [{ ...node, target, children }];
        if (children.length === 0) return [];
        return [{ ...node, target: children[0].target, view: children[0].view, children }];
    });
}

function visibleCount(nodes: OutlineNode<PDFRef>[]): number {
    return nodes.reduce((total, node) => total + 1 + (node.open ? visibleCount(node.children) : 0), 0);
}

/** Writes bookmarks as the document's outline, replacing any it had. */
export function writeOutline(document: PDFDocument, nodes: OutlineNode<PDFRef>[]): void {
    const outlines = PDFName.of('Outlines');
    if (nodes.length === 0) {
        document.catalog.delete(outlines);
        return;
    }
    const context = document.context;

    const writeLevel = (level: OutlineNode<PDFRef>[], parent: PDFRef): PDFRef[] => {
        const refs = level.map(() => context.nextRef());
        level.forEach((node, i) => {
            const item = context.obj({ Title: PDFHexString.fromText(node.title), Parent: parent });
            if (node.target) item.set(PDFName.of('Dest'), context.obj([node.target, ...node.view]));
            if (i > 0) item.set(PDFName.of('Prev'), refs[i - 1]);
            if (i < refs.length - 1) item.set(PDFName.of('Next'), refs[i + 1]);
            const children = writeLevel(node.children, refs[i]);
            if (children.length > 0) {
                item.set(PDFName.of('First'), children[0]);
                item.set(PDFName.of('Last'), children[children.length - 1]);
                const count = visibleCount(node.children);
                item.set(PDFName.of('Count'), PDFNumber.of(node.open ? count : -count));
            }
            context.assign(refs[i], item);
        });
        return refs;
    };

    const root = context.nextRef();
    const top = writeLevel(nodes, root);
    context.assign(
        root,
        context.obj({ Type: 'Outlines', First: top[0], Last: top[top.length - 1], Count: visibleCount(nodes) }),
    );
    document.catalog.set(outlines, root);
}
