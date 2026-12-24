import type { Metadata } from 'next';
import Link from 'next/link';
import { ImageCompressorClient } from '@/app/tools/image-compressor/client';
import { PDFCompressorClient } from '@/app/tools/pdf-compressor/client';
import { RelatedTools } from '@/components/tools/related-tools';
import { ToolFrame } from '@/components/tools/tool-frame';
import { GuideSection, ToolGuide } from '@/components/tools/tool-guide';
import { ToolJsonLd } from '@/components/tools/tool-page';
import { ToolSurface } from '@/components/tools/tool-surface';
import { getTool } from '@/data/tools';
import {
    getSizePage,
    PHOTO_RESULTS,
    PHOTO_SOURCES,
    SCAN_RESULTS,
    SCAN_SOURCES,
    type SizePageData,
} from '../size-pages';
import { SizeLinks } from './size-links';

const kilobytes = (value: number) => `${value.toLocaleString('en-US')} KB`;

export function sizePageMetadata(slug: string): Metadata {
    const { title, description } = getSizePage(slug);
    return { title, description };
}

interface ResultRow {
    file: string;
    original: string;
    result: string;
}

function scanRows(kb: number): ResultRow[] {
    return SCAN_SOURCES.map(({ pages, original }, index) => {
        const size = SCAN_RESULTS[kb][index];
        const outcome = size > kb ? `${kilobytes(size)}, over the limit` : kilobytes(size);
        return {
            file: pages === 1 ? '1 scanned page' : `${pages} scanned pages`,
            original: kilobytes(original),
            result: original <= kb ? 'Already fits' : outcome,
        };
    });
}

function photoRows(kb: number): ResultRow[] {
    return PHOTO_SOURCES.map(({ name, original }, index) => {
        const [size, side] = PHOTO_RESULTS[kb][index];
        return { file: name, original, result: `${kilobytes(size)}, ${side} px long side` };
    });
}

/** What the tool made of the same test files at this limit. */
function MeasuredResults({ page }: { page: SizePageData }) {
    const isPdf = page.tool === 'pdf-compressor';
    const rows = isPdf ? scanRows(page.kb) : photoRows(page.kb);

    return (
        <GuideSection title={`What fits in ${page.label}`}>
            <p>
                {isPdf
                    ? 'We ran A4 text pages, scanned at 200 dpi, through this page in December 2026. Your scans will differ with paper, contrast and photos.'
                    : 'We ran three NASA photos through this page in December 2026. The more fine detail a picture has, the smaller it has to get.'}
            </p>
            <table className="w-full border-collapse text-left tabular-nums">
                <thead>
                    <tr className="border-b border-gray-300 text-ink">
                        <th scope="col" className="py-2 pr-4 font-semibold">
                            File
                        </th>
                        <th scope="col" className="py-2 pr-4 font-semibold">
                            Before
                        </th>
                        <th scope="col" className="py-2 font-semibold">
                            After
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.file} className="border-b border-dashed border-gray-300">
                            <th scope="row" className="py-2 pr-4 font-medium text-ink">
                                {row.file}
                            </th>
                            <td className="py-2 pr-4">{row.original}</td>
                            <td className="py-2">{row.result}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </GuideSection>
    );
}

/** Entry page for one size limit: the compressor with its target preset, plus what that limit holds. */
export function SizePage({ slug }: { slug: string }) {
    const page = getSizePage(slug);
    const tool = getTool(page.tool);
    const isPdf = page.tool === 'pdf-compressor';
    const heading = `Compress ${isPdf ? 'PDF' : 'image'} to ${page.label}`;

    return (
        <ToolFrame
            slug={page.tool}
            categoryId={tool.categoryId}
            title={heading}
            description="Free, and your files stay on your device"
            path={`/tools/${slug}`}
        >
            <div className="pb-16">
                <ToolJsonLd
                    slug={page.tool}
                    name={heading}
                    category="UtilitiesApplication"
                    description={page.description}
                    features={[
                        `Fits files under ${page.label}`,
                        'Several files at once',
                        'Files processed in the browser',
                    ]}
                />
                <ToolSurface>
                    {isPdf ? <PDFCompressorClient presetKb={page.kb} /> : <ImageCompressorClient presetKb={page.kb} />}
                </ToolSurface>
                <GuideSection title={`Getting under ${page.label}`}>
                    {page.intro.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </GuideSection>
                <MeasuredResults page={page} />
                <ToolGuide
                    title={`Questions about the ${page.label} limit`}
                    summary={page.description}
                    questions={page.faqs}
                />
                <GuideSection title="Different limit?">
                    <p>
                        Type any number in the size box, open the full{' '}
                        <Link href={tool.href} className="font-medium text-ink underline underline-offset-4">
                            {tool.title}
                        </Link>
                        , or start from another common limit:
                    </p>
                    <SizeLinks tool={page.tool} current={slug} />
                </GuideSection>
                <RelatedTools slug={page.tool} />
            </div>
        </ToolFrame>
    );
}
