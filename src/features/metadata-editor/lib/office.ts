import JSZip from 'jszip';
import type { DocumentMetadata, MetadataField, MetadataValues } from './fields';

type Part = 'core' | 'app' | 'custom';

const NS = {
    dc: 'http://purl.org/dc/elements/1.1/',
    cp: 'http://schemas.openxmlformats.org/package/2006/metadata/core-properties',
    dcterms: 'http://purl.org/dc/terms/',
    xsi: 'http://www.w3.org/2001/XMLSchema-instance',
    app: 'http://schemas.openxmlformats.org/officeDocument/2006/extended-properties',
};

interface OfficeField extends MetadataField {
    part: 'core' | 'app';
    prefix: 'dc' | 'cp' | 'dcterms' | '';
}

const FIELDS: OfficeField[] = [
    { key: 'title', label: 'Title', type: 'text', part: 'core', prefix: 'dc' },
    { key: 'creator', label: 'Author', type: 'text', part: 'core', prefix: 'dc' },
    { key: 'lastModifiedBy', label: 'Last modified by', type: 'text', part: 'core', prefix: 'cp' },
    { key: 'subject', label: 'Subject', type: 'text', part: 'core', prefix: 'dc' },
    { key: 'keywords', label: 'Keywords', type: 'text', part: 'core', prefix: 'cp' },
    { key: 'description', label: 'Comments', type: 'text', part: 'core', prefix: 'dc' },
    { key: 'category', label: 'Category', type: 'text', part: 'core', prefix: 'cp' },
    { key: 'Company', label: 'Company', type: 'text', part: 'app', prefix: '' },
    { key: 'Manager', label: 'Manager', type: 'text', part: 'app', prefix: '' },
    { key: 'created', label: 'Created', type: 'date', part: 'core', prefix: 'dcterms' },
    { key: 'modified', label: 'Modified', type: 'date', part: 'core', prefix: 'dcterms' },
];

const PART_TYPES: Record<Part, string> = {
    core: '/metadata/core-properties',
    app: '/extended-properties',
    custom: '/custom-properties',
};

const element = (name: string) =>
    new RegExp(`<((?:[\\w.-]+:)?${name})(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</\\1\\s*>)`);

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (xml: string) =>
    xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[\da-f]+|\w+);/gi, (match, name: string) => {
        if (name[0] !== '#') return ENTITIES[name] ?? match;
        const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
        return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    });

const encode = (text: string) =>
    text
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

function newElement({ key, prefix, type }: OfficeField, value: string): string {
    const name = prefix ? `${prefix}:${key}` : key;
    let namespaces = prefix ? `xmlns:${prefix}="${NS[prefix]}"` : `xmlns="${NS.app}"`;
    if (type === 'date') namespaces += ` xmlns:xsi="${NS.xsi}" xsi:type="dcterms:W3CDTF"`;
    return `<${name} ${namespaces}>${value}</${name}>`;
}

/** Replaces, adds or (for an empty value) removes one property, leaving the rest of the XML as it was. */
function setProperty(xml: string, field: OfficeField, value: string): string {
    const pattern = element(field.key);
    const found = pattern.exec(xml);
    const encoded = encode(value);
    if (found) {
        const [, tag, attributes] = found;
        const replacement = value ? `<${tag}${attributes}>${encoded}</${tag}>` : '';
        return xml.replace(pattern, () => replacement);
    }
    if (!value) return xml;
    const added = newElement(field, encoded);
    const root = field.part === 'core' ? 'coreProperties' : 'Properties';
    const closing = new RegExp(`</(?:[\\w.-]+:)?${root}\\s*>`);
    if (closing.test(xml)) return xml.replace(closing, (end) => added + end);
    return xml.replace(
        new RegExp(`<((?:[\\w.-]+:)?${root})([^>]*?)/>`),
        (_, tag, attributes) => `<${tag}${attributes}>${added}</${tag}>`,
    );
}

/** Empties the root element, dropping every property in the part. */
const emptyRoot = (xml: string) => xml.replace(/(<(?![?!])([^\s/>]+)[^>]*?)\/?>[\s\S]*$/, (_, open) => `${open}/>`);

const relationships = /<(?:[\w.-]+:)?Relationship\s[^>]*?\/>/g;

const attribute = (tag: string, name: string) => decode(new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '');

async function openPackage(bytes: Uint8Array) {
    const zip = await JSZip.loadAsync(bytes).catch(() => null);
    const rels = zip?.file('_rels/.rels');
    if (!zip || !rels || !zip.file('[Content_Types].xml')) {
        throw new Error('This file is not a modern Office document, or it is protected with a password.');
    }
    const relsXml = await rels.async('string');

    const find = (type: string) => {
        const tag = relsXml.match(relationships)?.find((entry) => attribute(entry, 'Type').endsWith(type));
        const path = tag && attribute(tag, 'Target').replace(/^\//, '');
        return tag && path && zip.file(path) ? { tag, path } : null;
    };
    const read = async (part: Part) => {
        const found = find(PART_TYPES[part]);
        const file = found && zip.file(found.path);
        return file ? { path: file.name, xml: await file.async('string'), date: file.date } : null;
    };
    return { zip, relsXml, find, read };
}

const write = (zip: JSZip, path: string, xml: string, date: Date) =>
    zip.file(path, xml, { date, createFolders: false });

const generate = (zip: JSZip) =>
    zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }) as Promise<Uint8Array<ArrayBuffer>>;

export async function readOffice(bytes: Uint8Array): Promise<DocumentMetadata> {
    const { zip, read } = await openPackage(bytes);
    const parts = { core: await read('core'), app: await read('app') };
    // A property can only be edited when the file has the part that stores it.
    const fields = FIELDS.filter((field) => parts[field.part]);
    const values = Object.fromEntries(
        fields.map((field) => [field.key, decode(element(field.key).exec(parts[field.part]?.xml ?? '')?.[3] ?? '')]),
    );
    return { fields, values, signed: Object.keys(zip.files).some((name) => name.startsWith('_xmlsignatures/')) };
}

export async function editOffice(bytes: Uint8Array, changes: MetadataValues): Promise<Uint8Array<ArrayBuffer>> {
    const { zip, read } = await openPackage(bytes);
    for (const name of ['core', 'app'] as const) {
        const wanted = FIELDS.filter((field) => field.part === name && field.key in changes);
        const part = wanted.length ? await read(name) : null;
        if (!part) continue;
        const xml = wanted.reduce((current, field) => {
            const value = changes[field.key];
            // W3CDTF as Office writes it: no fractions of a second.
            return setProperty(current, field, field.type === 'date' ? value.replace(/\.\d+Z$/, 'Z') : value);
        }, part.xml);
        write(zip, part.path, xml, part.date);
    }
    return generate(zip);
}

export async function cleanOffice(bytes: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
    const { zip, relsXml, find, read } = await openPackage(bytes);

    for (const name of ['core', 'custom'] as const) {
        const part = await read(name);
        if (part) write(zip, part.path, emptyRoot(part.xml), part.date);
    }

    const app = await read('app');
    if (app) {
        const xml = ['Company', 'Manager', 'Template', 'TotalTime', 'HyperlinkBase'].reduce(
            (current, name) => current.replace(element(name), ''),
            app.xml,
        );
        write(zip, app.path, xml, app.date);
    }

    const thumbnail = find('/metadata/thumbnail');
    if (thumbnail) {
        zip.remove(thumbnail.path);
        const date = zip.file('_rels/.rels')?.date ?? new Date();
        write(zip, '_rels/.rels', relsXml.replace(thumbnail.tag, ''), date);
    }

    // ZIP entries carry their own timestamps; 1980 is what Office itself writes.
    for (const entry of Object.values(zip.files)) entry.date = new Date(Date.UTC(1980, 0, 1));
    return generate(zip);
}
