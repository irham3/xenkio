// Gives every exported page its own social preview. Reads the heading, description and tool icon from the
// built HTML, draws out/og/<route>.jpg and points that page's metadata at it, so new tools need no setup.
// The home page keeps public/og-image.jpg.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { ImageResponse } from 'next/og.js';
import sharp from 'sharp';

const DEFAULT_IMAGE = /\/og-image\.jpg\?v=\d+/g;
const DEFAULT_ALT = 'Xenkio: your files stay on your device';
const SKIPPED = new Set(['index', '404', '_not-found']);
const SIZE = { width: 1200, height: 630 };
const INK = '#0b1b2b';

const font = (subset, weight) => ({
    name: `Gabarito ${subset}`,
    weight,
    data: readFileSync(`node_modules/@fontsource/gabarito/files/gabarito-${subset}-${weight}-normal.woff`),
});
const FONTS = [font('latin', 500), font('latin', 800), font('latin-ext', 500), font('latin-ext', 800)];

const svgUri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const PAPER = ['back', 'mid', 'front'].map((layer) => svgUri(readFileSync(`public/art/paper-${layer}.svg`, 'utf8')));
const CLOUD = svgUri(readFileSync('public/art/cloud.svg', 'utf8'));
const LOGO = svgUri(readFileSync('public/favicon.svg', 'utf8'));

const el = (type, style, children, props) => ({ type, props: { style, children, ...props } });
const img = (src, width, height, style) => el('img', style, undefined, { src, width, height });

function card({ heading, description, icon }) {
    const headingSize = heading.length > 34 ? 60 : heading.length > 18 ? 72 : 92;
    return el(
        'div',
        {
            display: 'flex',
            width: '100%',
            height: '100%',
            position: 'relative',
            backgroundImage: 'linear-gradient(#97d3f4, #d3eefb)',
            color: INK,
            fontFamily: 'Gabarito latin, Gabarito latin-ext',
        },
        [
            img(CLOUD, 250, 150, { position: 'absolute', right: -40, top: -20 }),
            ...PAPER.map((layer) => img(layer, 1200, 190, { position: 'absolute', left: 0, bottom: 0 })),
            el(
                'div',
                { display: 'flex', flexDirection: 'column', position: 'absolute', left: 72, top: 76, width: 740 },
                [
                    el(
                        'div',
                        { display: 'block', fontSize: headingSize, fontWeight: 800, lineHeight: 1.04, lineClamp: 3 },
                        heading,
                    ),
                    el(
                        'div',
                        {
                            display: 'block',
                            marginTop: 24,
                            fontSize: 32,
                            fontWeight: 500,
                            lineHeight: 1.35,
                            lineClamp: 3,
                        },
                        description,
                    ),
                ],
            ),
            // The taped file slip from the home page, holding the tool's own icon.
            el(
                'div',
                {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'absolute',
                    right: 84,
                    top: 132,
                    width: 256,
                    height: 272,
                    backgroundColor: '#fff',
                    boxShadow: '0 18px 30px rgba(11, 59, 92, 0.18)',
                    transform: 'rotate(5deg)',
                },
                [
                    img(icon, 168, 168, {}),
                    el('div', {
                        position: 'absolute',
                        top: -18,
                        left: 72,
                        width: 112,
                        height: 36,
                        backgroundColor: 'rgba(255, 183, 189, 0.85)',
                        transform: 'rotate(-4deg)',
                    }),
                ],
            ),
            el('div', { display: 'flex', alignItems: 'center', position: 'absolute', left: 72, bottom: 32 }, [
                img(LOGO, 44, 44, { marginRight: 14 }),
                el('div', { display: 'flex', fontSize: 30, fontWeight: 800 }, 'xenkio.com'),
            ]),
        ],
    );
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (text) =>
    text.replace(/&(#x?[\da-f]+|\w+);/gi, (match, entity) => {
        if (entity[0] !== '#') return ENTITIES[entity] ?? match;
        return String.fromCodePoint(Number(`0${entity.slice(1)}`));
    });

function readPage(file, html) {
    const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, '');
    // The line under the heading is shorter than the meta description, so it fits without being cut off.
    const description =
        html.match(/<\/h1><p[^>]*>([^<]*)<\/p>/)?.[1] ?? html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    if (!heading || !description) throw new Error(`${file}: no <h1> or meta description for its preview image`);
    const toolIcon = html.match(/<svg [^>]*width="64"[^>]*data-tool-icon=""[^>]*>[\s\S]*?<\/svg>/)?.[0];
    return { heading: decode(heading), description: decode(description), icon: toolIcon ? svgUri(toolIcon) : LOGO };
}

// A page's metadata is repeated in its .html, its .txt twin and the __next.*.txt files of its folder.
function pageFiles(base) {
    const segments = existsSync(base)
        ? readdirSync(base)
              .filter((name) => name.startsWith('__next.') && name.endsWith('.txt'))
              .map((name) => join(base, name))
        : [];
    return [`${base}.html`, `${base}.txt`, ...segments];
}

const routes = readdirSync('out', { recursive: true })
    .filter((file) => file.endsWith('.html') && existsSync(join('out', file.replace(/\.html$/, '.txt'))))
    .map((file) => relative('out', join('out', file)).slice(0, -5).split(sep).join('/'))
    .filter((route) => !SKIPPED.has(route));

const seen = new Map();
for (const route of routes) {
    const base = join('out', route);
    const page = readPage(`${base}.html`, readFileSync(`${base}.html`, 'utf8'));
    const png = await new ImageResponse(card(page), { ...SIZE, fonts: FONTS }).arrayBuffer();
    const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 84, mozjpeg: true }).toBuffer();

    const hash = createHash('sha256').update(jpg).digest('hex').slice(0, 8);
    if (seen.has(hash)) throw new Error(`/${route} and /${seen.get(hash)} have the same preview image`);
    seen.set(hash, route);

    const target = join('out/og', `${route}.jpg`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, jpg);

    const url = `/og/${route}.jpg?v=${hash}`;
    const alt = `${page.heading.replace(/&/g, 'and').replace(/["<>\\]/g, '')} on Xenkio`;
    for (const file of pageFiles(base)) {
        const text = readFileSync(file, 'utf8');
        writeFileSync(file, text.replace(DEFAULT_IMAGE, url).replaceAll(DEFAULT_ALT, alt));
    }
    if (!readFileSync(`${base}.html`, 'utf8').includes(url)) {
        throw new Error(`${base}.html: the default og:image was not found, so it still shows the home preview`);
    }
}
console.log(`Social previews: ${seen.size} pages, each with its own image`);
