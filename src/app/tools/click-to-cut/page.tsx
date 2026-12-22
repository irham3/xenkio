import { Metadata } from 'next';
import { ClickToCut } from '@/features/click-to-cut/components/click-to-cut';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Cut Out an Object From a Photo by Clicking It',
    description:
        'Click an object in a photo to cut it out, with Segment Anything running in your browser. Save a transparent PNG or the mask. Nothing is uploaded.',
    keywords: ['cut out object from photo', 'segment anything online', 'click to select object', 'image cutout tool'],
    alternates: { canonical: '/tools/click-to-cut' },
};

export default function ClickToCutPage() {
    return (
        <ToolPage
            slug="click-to-cut"
            name="Click to Cut"
            category="MultimediaApplication"
            description="Click an object in a photo to cut it out."
            features={[
                'Select by clicking, with points to leave out',
                'Select by drawing a box',
                'Transparent PNG or mask',
                'Runs on your device',
            ]}
            tool={<ClickToCut />}
        >
            <GuideSection title="For a clean cut">
                <ul className="list-disc space-y-2 pl-5">
                    <li>Click the middle of the object. Add clicks on parts it missed.</li>
                    <li>Use “Remove” on anything that came along by mistake.</li>
                    <li>A box helps when the object is one thing among similar ones.</li>
                    <li>Hair and fur come out rough. The Background Remover does those better.</li>
                    <li>Photos over 2048 px are reduced first.</li>
                </ul>
            </GuideSection>
        </ToolPage>
    );
}
