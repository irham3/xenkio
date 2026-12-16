import { Metadata } from 'next';
import { DuplicatePhotos } from '@/features/duplicate-photos/components/duplicate-photos';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Duplicate Photo Finder | Find Similar Pictures Online',
    description:
        'Find duplicate and near-duplicate photos in a folder, in your browser: resized, recompressed and slightly trimmed copies. Nothing is uploaded.',
    keywords: ['duplicate photo finder', 'find similar photos', 'remove duplicate pictures', 'duplicate image finder'],
    alternates: { canonical: '/tools/duplicate-photo-finder' },
};

export default function DuplicatePhotoFinderPage() {
    return (
        <ToolPage
            slug="duplicate-photo-finder"
            name="Duplicate Photo Finder"
            category="MultimediaApplication"
            description="Find duplicate and near-duplicate photos in a folder."
            features={[
                'Resized, recompressed and slightly trimmed copies',
                'Adjustable similarity',
                'Export a list or a ZIP of the photos you keep',
                'No upload',
            ]}
            tool={<DuplicatePhotos />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What it can and cannot find</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>
                            It compares the layout of light and dark, and the average colour, not what is in a picture.
                        </li>
                        <li>Two shots of one scene taken a moment apart are usually grouped. Check before removing.</li>
                        <li>
                            Copies cropped from one side are often missed. Rotated or mirrored copies are not found.
                        </li>
                        <li>HEIC and camera raw files are not read.</li>
                        <li>Deleting from disk works only in browsers with folder access, such as Chrome and Edge.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
