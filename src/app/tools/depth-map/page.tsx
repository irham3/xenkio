import { Metadata } from 'next';
import { DepthPhoto } from '@/features/depth-photo/components/depth-photo';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Depth Map Generator and 3D Photo Maker Online',
    description:
        'Make a depth map from a photo and turn it into a moving 3D photo clip, in your browser with Depth Anything V2 Small. Nothing is uploaded.',
    keywords: ['depth map generator', '3d photo maker', 'photo to depth map', 'parallax video from photo'],
    alternates: { canonical: '/tools/depth-map' },
};

export default function DepthMapPage() {
    return (
        <ToolPage
            slug="depth-map"
            name="Depth Map and 3D Photo"
            category="MultimediaApplication"
            description="Make a depth map from a photo and turn it into a moving 3D photo."
            features={[
                'Depth map as greyscale or colour PNG',
                'Looping parallax clip as MP4 or WebM',
                'Live preview',
                'Runs on your device',
            ]}
            tool={<DepthPhoto />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">What to expect</h2>
                    <ul className="max-w-[65ch] list-disc space-y-2 pl-5">
                        <li>The depth is estimated from one picture: it shows what is nearer, not real distances.</li>
                        <li>
                            The 3D effect shifts the pixels of the photo. It cannot show what was hidden behind things.
                        </li>
                        <li>A gentle strength looks best. Thin things such as hair and railings can bend.</li>
                        <li>Photos over 2048 px are reduced first, and the clip is at most 1280 px.</li>
                    </ul>
                </div>
            </section>
        </ToolPage>
    );
}
