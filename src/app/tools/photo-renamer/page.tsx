import { Metadata } from 'next';
import { PhotoRenamer } from '@/features/photo-renamer/components/photo-renamer';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Rename Photos by Date Taken (EXIF)',
    description:
        'Batch rename photos by the date they were taken, read from EXIF. Preview every new name, then download a ZIP or save to a folder. Runs in your browser.',
    keywords: ['rename photos by date', 'exif rename', 'batch rename photos', 'rename by date taken'],
    alternates: { canonical: '/tools/photo-renamer' },
};

export default function PhotoRenamerPage() {
    return (
        <ToolPage
            slug="photo-renamer"
            name="Photo Renamer"
            category="MultimediaApplication"
            description="Batch rename photos by the date they were taken."
            features={['Names from the EXIF capture date', 'Preview before saving', 'ZIP or folder output']}
            tool={<PhotoRenamer />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">How the new names are made</h2>
                    <p className="max-w-[65ch]">
                        The date is the one the camera wrote into the photo, in the camera&apos;s own clock time.
                        Screenshots and photos sent through chat apps often have none; for those, use the file date or
                        leave them out. Photos taken in the same second get a number, so nothing is overwritten.
                    </p>
                    <p className="max-w-[65ch]">
                        Your originals are not changed. You get renamed copies, either in a ZIP or, in Chrome and Edge,
                        written into a folder you pick. Dates inside WebP files and videos are not read.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
