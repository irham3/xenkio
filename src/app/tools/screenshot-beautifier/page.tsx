import type { Metadata } from 'next';
import { ScreenshotBeautifier } from '@/features/screenshot-beautifier/components/screenshot-beautifier';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Screenshot Beautifier Free - Frames, Mockups and Redaction',
    description:
        'Put a screenshot on a background with a window, browser, phone or laptop frame. Hide emails, phone numbers, IPs and API keys first. Runs in your browser.',
    keywords: [
        'screenshot beautifier',
        'screenshot mockup',
        'browser mockup generator',
        'macos window frame',
        'phone mockup',
        'redact screenshot',
        'blur api key in screenshot',
        'percantik screenshot',
    ],
};

export default function ScreenshotBeautifierPage() {
    return (
        <ToolPage
            slug="screenshot-beautifier"
            name="Screenshot Beautifier"
            category="DesignApplication"
            features={[
                'Paste, drop or choose one or many screenshots, and download them as a ZIP',
                'Solid, two-tone, transparent or your own background, with padding, corners and shadow',
                'macOS, Windows, browser, phone and laptop frames, with an address you can edit',
                'Square, 4:5, 16:9, X, LinkedIn and 1200 × 630 sizes, with a 2× option',
                'Finds emails, phone numbers, IP addresses, API keys, card, bank and ID numbers with on-device OCR',
                'Draw, move and resize boxes by hand, with undo',
                'Blurs or covers them by overwriting the pixels',
                'Saves PNG, WebP or JPEG, or copies the picture',
                'Runs in your browser; the screenshot is not uploaded',
            ]}
            tool={<ScreenshotBeautifier />}
        >
            <ToolGuide
                title="How do I hide private details in a screenshot?"
                summary="Paste the screenshot and its text is read on your device. Emails, phone numbers, IP addresses, keys and card, bank or ID numbers are outlined; press Hide all, then look over the picture and draw a box over anything that was missed. The saved file has new pixels where each box was."
                questions={[
                    {
                        question: 'Is a blurred word safe to share?',
                        answer: 'An ordinary blur or mosaic can sometimes be worked back into text, because it is computed from the letters. The blur here is painted from the colours around the box and random shading, so the letters play no part in it. Solid cover is just as safe.',
                    },
                    {
                        question: 'Will it find everything?',
                        answer: 'No. Text recognition can misread small, thin or stylised text, and it does not know that a name or a street address is private. Look at the picture before you share it and draw boxes where needed.',
                    },
                    {
                        question: 'Is my screenshot uploaded?',
                        answer: 'No. Reading the text, hiding it and drawing the picture all happen in your browser. You download the language data for text recognition with a button.',
                    },
                    {
                        question: 'Can I make a browser or phone mockup?',
                        answer: 'Yes. Choose a browser, phone, laptop, macOS or Windows frame. The browser frame has an address you can type.',
                    },
                ]}
            />
        </ToolPage>
    );
}
