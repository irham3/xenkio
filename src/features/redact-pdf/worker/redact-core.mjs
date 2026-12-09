// True redaction with MuPDF. Runs in a worker in the browser (copied to /vendor/mupdf next to MuPDF by
// scripts/vendor-workers.mjs) and in Node for the tests, so it takes the MuPDF module as an argument.

/**
 * @typedef {import('mupdf')} Mupdf
 * @typedef {{ page: number, x: number, y: number, width: number, height: number }} Area
 *   A box as fractions of the page as shown (rotation and crop applied), so 0..1 on both axes.
 * @typedef {{ areas: Area[], fill: 'black' | 'white', flatten: boolean, dpi: number }} RedactRequest
 * @typedef {{
 *   metadata: string[], outline: number, attachments: string[], scripts: boolean, comments: number,
 *   formFields: number, hiddenLayers: string[], tags: boolean
 * }} Removed
 * @typedef {{ bytes: Uint8Array, removed: Removed, redacted: number[], flattened: number[] }} RedactResult
 */

const INFO_KEYS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate'];
// Allow lists: anything else on the catalog or a page can carry text or files, so it is dropped.
const CATALOG_KEYS = new Set(['Type', 'Version', 'Pages', 'Names', 'Dests', 'PageLayout', 'Lang']);
const PAGE_KEYS = new Set([
    'Type',
    'Parent',
    'Resources',
    'Contents',
    'MediaBox',
    'CropBox',
    'BleedBox',
    'TrimBox',
    'ArtBox',
    'Rotate',
    'UserUnit',
    'Group',
    'Annots',
]);
// Dropped from every object: attached files, alternate pictures, private data and replacement text.
const HIDDEN_KEYS = ['AF', 'Alternates', 'OPI', 'PieceInfo', 'Metadata', 'ActualText', 'Alt'];
const KEEP_LINK_ACTIONS = new Set(['URI', 'GoTo']);

/** @param {import('mupdf').PDFObject} obj */
const present = (obj) => !obj.isNull();

/**
 * Lists what the file carries besides its pages, before anything is changed.
 * @param {import('mupdf').PDFDocument} doc
 * @returns {Removed}
 */
function inventory(doc) {
    const trailer = doc.getTrailer();
    const root = trailer.get('Root');
    const info = trailer.get('Info');
    const metadata = present(info) ? INFO_KEYS.filter((key) => present(info.get(key))) : [];
    if (present(root.get('Metadata'))) metadata.push('XMP');

    let outline = 0;
    const count = (items) => items?.forEach((item) => ((outline += 1), count(item.down)));
    count(doc.loadOutline() ?? []);

    const action = root.get('OpenAction');
    const scripts =
        present(root.get('Names', 'JavaScript')) ||
        present(root.get('AA')) ||
        (action.isDictionary() && action.get('S').asName() === 'JavaScript');

    const hiddenLayers = [];
    for (let layer = 0; layer < doc.countLayers(); layer++) {
        if (!doc.isLayerVisible(layer)) hiddenLayers.push(doc.getLayerName(layer));
    }

    let comments = 0;
    let formFields = 0;
    for (let index = 0; index < doc.countPages(); index++) {
        const annots = doc.findPage(index).get('Annots');
        annots.forEach((ref) => {
            const subtype = ref.get('Subtype').asName();
            if (subtype === 'Widget') formFields += 1;
            else if (subtype !== 'Link' && subtype !== 'Popup') comments += 1;
        });
    }

    return {
        metadata,
        outline,
        attachments: Object.keys(doc.getEmbeddedFiles()),
        scripts,
        comments,
        formFields,
        hiddenLayers,
        tags: present(root.get('StructTreeRoot')),
    };
}

/** @param {import('mupdf').PDFObject} dict @param {Set<string>} keep */
function keepOnly(dict, keep) {
    /** @type {string[]} */
    const extra = [];
    dict.forEach((_, key) => {
        if (!keep.has(String(key))) extra.push(String(key));
    });
    extra.forEach((key) => dict.delete(key));
}

/**
 * Drops everything outside the pages that can carry text: document info, XMP, bookmarks, attachments,
 * scripts, tags (their alt text can repeat what was redacted) and layer settings, so hidden layers show.
 * @param {import('mupdf').PDFDocument} doc
 */
function stripDocument(doc) {
    const trailer = doc.getTrailer();
    const root = trailer.get('Root');
    trailer.delete('Info');
    keepOnly(root, CATALOG_KEYS);
    const names = root.get('Names');
    // Only named destinations stay, for links inside the file.
    if (present(names)) keepOnly(names, new Set(['Dests']));
    for (let index = 0; index < doc.countPages(); index++) keepOnly(doc.findPage(index), PAGE_KEYS);
    for (let number = 1; number < doc.countObjects(); number++) {
        const object = doc.newIndirect(number).resolve();
        if (object.isDictionary() || object.isStream()) HIDDEN_KEYS.forEach((key) => object.delete(key));
    }
}

// Replacement text written straight into a content stream, as in `/Span <</ActualText (…)>> BDC`.
const INLINE_TEXT = /\/(?:ActualText|Alt)\s*(?:\((?:\\[\s\S]|[^\\()])*\)|<[0-9A-Fa-f\s]*>)/g;

/** @param {import('mupdf').PDFObject} stream */
function stripInlineText(stream) {
    const bytes = stream.readStream().asUint8Array();
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const clean = text.replace(INLINE_TEXT, '');
    if (clean !== text) stream.writeStream(Uint8Array.from(clean, (char) => char.charCodeAt(0)));
}

/**
 * Runs over page contents and form pictures once the boxed content is gone.
 * @param {import('mupdf').PDFDocument} doc
 */
function stripContentText(doc) {
    for (let index = 0; index < doc.countPages(); index++) {
        const contents = doc.findPage(index).get('Contents');
        if (contents.isArray()) contents.forEach((part) => stripInlineText(part));
        else if (contents.isStream()) stripInlineText(contents);
    }
    for (let number = 1; number < doc.countObjects(); number++) {
        const object = doc.newIndirect(number);
        if (object.isStream() && object.get('Subtype').toString() === '/Form') stripInlineText(object);
    }
}

/**
 * Removes links that run anything but a web address or a jump inside the file.
 * @param {import('mupdf').PDFPage} page
 */
function dropUnsafeLinks(page) {
    for (const annot of page.getAnnotations()) {
        if (annot.getType() !== 'Link') continue;
        const action = annot.getObject().get('A');
        if (present(action) && !KEEP_LINK_ACTIONS.has(action.get('S').asName())) page.deleteAnnotation(annot);
    }
}

/**
 * Replaces a page with a picture of itself, so nothing on it can be selected or extracted.
 * @param {Mupdf} mupdf
 * @param {import('mupdf').PDFDocument} doc
 * @param {number} index
 * @param {number} dpi
 */
function flattenPage(mupdf, doc, index, dpi) {
    const page = doc.loadPage(index);
    const [x0, y0, x1, y1] = page.getBounds();
    const width = x1 - x0;
    const height = y1 - y0;
    const scale = Math.min(dpi / 72, Math.sqrt(16_000_000 / (width * height)));
    const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, false);
    const image = doc.addImage(new mupdf.Image(pixmap.asJPEG(92)));

    const node = doc.findPage(index);
    for (const key of ['CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Annots', 'Group', 'UserUnit']) node.delete(key);
    node.put('MediaBox', [0, 0, width, height]);
    node.put('Rotate', 0);
    node.put('Resources', { XObject: { Im0: image } });
    node.put('Contents', doc.addStream(`q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`, {}));
}

/**
 * @param {Mupdf} mupdf
 * @param {Uint8Array} bytes
 * @param {RedactRequest} request
 * @returns {RedactResult}
 */
export function redact(mupdf, bytes, request) {
    const opened = mupdf.Document.openDocument(bytes, 'application/pdf');
    const doc = opened.asPDF();
    if (!doc) throw new Error('Not a PDF');
    const removed = inventory(doc);

    // Annotations and form fields become part of the page first, so a box over them removes them too.
    doc.bake(true, true);
    stripDocument(doc);

    /** @type {Map<number, Area[]>} */
    const byPage = new Map();
    for (const area of request.areas) byPage.set(area.page, [...(byPage.get(area.page) ?? []), area]);

    for (const [index, areas] of byPage) {
        const page = doc.loadPage(index);
        const [x0, y0, x1, y1] = page.getBounds();
        const width = x1 - x0;
        const height = y1 - y0;
        for (const area of areas) {
            const annot = page.createAnnotation('Redact');
            annot.setRect([
                x0 + area.x * width,
                y0 + area.y * height,
                x0 + (area.x + area.width) * width,
                y0 + (area.y + area.height) * height,
            ]);
        }
        page.applyRedactions(
            request.fill === 'black',
            mupdf.PDFPage.REDACT_IMAGE_PIXELS,
            // A drawing that is only partly under a box could still be read, so touching is enough.
            mupdf.PDFPage.REDACT_LINE_ART_REMOVE_IF_TOUCHED,
            mupdf.PDFPage.REDACT_TEXT_REMOVE,
        );
    }

    for (let index = 0; index < doc.countPages(); index++) dropUnsafeLinks(doc.loadPage(index));
    stripContentText(doc);

    const redacted = [...byPage.keys()].sort((a, b) => a - b);
    const flattened = request.flatten ? redacted : [];
    for (const index of flattened) flattenPage(mupdf, doc, index, request.dpi);

    // A full rewrite with garbage collection: earlier revisions and anything no longer referenced are dropped.
    const out = doc.saveToBuffer('garbage=4,compress=yes,encrypt=none').asUint8Array().slice();
    return { bytes: out, removed, redacted, flattened };
}
