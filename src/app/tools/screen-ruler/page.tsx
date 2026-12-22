import { Metadata } from 'next';
import { ScreenRulerClient } from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Screen Ruler: Measure Objects in Screenshots',
    description:
        'Measure screenshots or screen captures with line and box rulers, real-world calibration and export. Everything runs in your browser.',
    keywords: [
        'screen ruler',
        'screen measurement tool',
        'measure object in screenshot',
        'pixel ruler online',
        'image measurement tool',
        'browser ruler',
        'calibrated ruler online',
        'screenshot measurement',
    ],
};

export default function ScreenRulerPage() {
    return (
        <ToolPage
            slug="screen-ruler"
            name="Screen Ruler"
            category="DesignApplication"
            features={[
                'Capture a screen, window, or browser tab',
                'Upload or paste screenshots and images',
                'Measure straight-line distance in pixels',
                'Measure object width, height, and area with boxes',
                'Calibrate measurements to millimeters, centimeters, or inches',
                'Export the image with measurement overlays',
                'No server upload, all processing happens in the browser',
            ]}
            tool={<ScreenRulerClient />}
        >
            <GuideSection title="Accuracy and calibration">
                <p>Measurements are based on the pixels of the source image, so zooming does not change them.</p>
                <p>Millimeters, centimeters and inches apply only after you draw a reference line of known length.</p>
                <p>Perspective in photos distorts distances, so pick a reference on the same plane as the object.</p>
                <p>Export downloads a PNG with the measurements drawn on it.</p>
            </GuideSection>
        </ToolPage>
    );
}
