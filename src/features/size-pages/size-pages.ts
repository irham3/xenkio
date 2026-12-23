export type SizePageTool = 'image-compressor' | 'pdf-compressor';

export interface SizePageData {
    slug: string;
    tool: SizePageTool;
    /** The limit the tool starts with, in KB. */
    kb: number;
    /** The limit as people write it, such as "200 KB". */
    label: string;
    title: string;
    description: string;
    intro: string[];
    faqs: { question: string; answer: string }[];
}

/**
 * What the tools really produced on 24 December 2026, so each page can show a limit's result instead of a promise.
 * Photos: three NASA pictures, default settings. Scans: A4 text pages at 200 dpi, saved as JPEG inside the PDF.
 */
export const PHOTO_SOURCES = [
    { name: 'Close-up in a dark cabin', original: '3,444 KB, 8256 × 5504' },
    { name: 'Detailed view from orbit', original: '3,537 KB, 5568 × 3712' },
    { name: 'Soft view of Earth', original: '1,119 KB, 2964 × 1956' },
];

/** Per limit: result size in KB and longest side in pixels, in the order of PHOTO_SOURCES. */
export const PHOTO_RESULTS: Record<number, [number, number][]> = {
    20: [
        [19.8, 480],
        [18.9, 480],
        [19.7, 1024],
    ],
    50: [
        [49.5, 800],
        [49.8, 640],
        [47.3, 1600],
    ],
    100: [
        [99.2, 1280],
        [98.3, 1024],
        [95.9, 1920],
    ],
    200: [
        [198.9, 1920],
        [198.7, 1600],
        [196.6, 1920],
    ],
};

export const SCAN_SOURCES = [
    { pages: 1, original: 685 },
    { pages: 3, original: 2045 },
    { pages: 5, original: 3320 },
    { pages: 10, original: 6551 },
    { pages: 20, original: 13385 },
];

/** Per limit: result size in KB, in the order of SCAN_SOURCES. */
export const SCAN_RESULTS: Record<number, number[]> = {
    100: [91, 177, 287, 564, 1153],
    200: [200, 177, 287, 564, 1153],
    500: [467, 486, 484, 564, 1153],
    1000: [685, 987, 994, 949, 1153],
};

export const SIZE_PAGES: SizePageData[] = [
    {
        slug: 'compress-pdf-to-100kb',
        tool: 'pdf-compressor',
        kb: 100,
        label: '100 KB',
        title: 'Compress PDF to 100KB, Free and No Upload',
        description:
            'Get a one-page scan or a short text PDF under 100 KB on your own device. See which files fit before you try. No upload, no sign-up.',
        intro: [
            'A 100 KB limit usually comes from an application portal that wants one page: an ID card, a certificate, a signed form. One scanned page fits. In our test a 685 KB page came out at 91 KB, and the text was still easy to read.',
            'Two or more scanned pages are a different story. Each A4 scan needs about 57 KB at the lowest quality this tool allows, so a three-page scan stopped at 177 KB. Below that the letters start to break up, and a form nobody can read gets rejected anyway. If the portal takes several files, split the PDF and send one page per file.',
            'PDFs exported from Word or Google Docs are often under 100 KB already, because text takes very little room. When one of those is too big, a logo or a photo is normally the reason, and that is the part this tool shrinks. The text itself stays selectable.',
        ],
        faqs: [
            {
                question: 'My scan has three pages. Can it fit in 100 KB?',
                answer: 'Probably not while staying readable. Split it with Split PDF and compress each page separately, or ask whether the form accepts a larger file.',
            },
            {
                question: 'What happens when the PDF cannot reach 100 KB?',
                answer: 'You get the smallest version the tool could make, with a note that it is above your target. It never hides a miss.',
            },
            {
                question: 'Is an ID card or certificate safe to compress here?',
                answer: 'The PDF is read and rewritten inside your browser tab, so it is not sent to us or anyone else. You can switch off your connection after the page loads and it still works.',
            },
        ],
    },
    {
        slug: 'compress-pdf-to-200kb',
        tool: 'pdf-compressor',
        kb: 200,
        label: '200 KB',
        title: 'Compress PDF to 200KB, Free and No Upload',
        description:
            'Shrink a PDF to 200 KB for a job, exam or visa form. Works for scans of up to three pages, on your device, with no upload or sign-up.',
        intro: [
            '200 KB is a common ceiling on job, exam and visa forms. It is enough for a scan of about three A4 pages. We tested one: 2,045 KB went down to 177 KB and every line could still be read.',
            'With a single page you can afford more. The tool spends the whole allowance instead of always squeezing as hard as it can, so a one-page scan lands just under the limit with noticeably sharper letters than the three-page one.',
            'Five scanned pages did not fit in our test. They stopped at 287 KB. If yours is that long, check for blank backs and cover pages first. Removing two pages does more than any quality setting.',
        ],
        faqs: [
            {
                question: 'Why does the result stop just under 200 KB and not lower?',
                answer: 'A bigger file means a clearer page. The tool looks for the best quality that still fits, so you do not lose detail you were allowed to keep.',
            },
            {
                question: 'The form says 200 KB but rejects my 199 KB file. Why?',
                answer: 'Some systems count a KB as 1,000 bytes and others as 1,024. This page aims at 200,000 bytes, which passes both. If it is still rejected, check the page count, the file name or the accepted PDF version.',
            },
            {
                question: 'Can I still copy text from the compressed PDF?',
                answer: 'Yes, if you could before. Only the pictures inside the PDF are made smaller. A scan has no selectable text to begin with; run it through a searchable PDF tool if you need that.',
            },
        ],
    },
    {
        slug: 'compress-pdf-to-500kb',
        tool: 'pdf-compressor',
        kb: 500,
        label: '500 KB',
        title: 'Compress PDF to 500KB, Free and No Upload',
        description:
            'Bring a scanned contract, report or application under 500 KB in your browser. Tested on scans of 1 to 20 pages. No upload, no daily limit.',
        intro: [
            'At 500 KB you can send a short contract or a full application as one file. Scans of three and five pages both fit in our test, starting from 2 MB and 3.3 MB.',
            'Ten pages came close but did not make it: 564 KB was the smallest readable version. If you are in that spot, look at what is in the scan. Colour photos and dark backgrounds cost far more than black text on white, so one photocopied brochure page can take the space of three letters.',
            'For slides and reports, large photos are almost always the cause. The tool scales them to what a page needs and leaves charts, drawings and text as they are.',
        ],
        faqs: [
            {
                question: 'How many scanned pages fit in 500 KB?',
                answer: 'Around eight A4 pages of plain text at the lowest quality, or five with some quality to spare. Pages with photos need more room.',
            },
            {
                question: 'Will charts and logos look blurry?',
                answer: 'Charts and logos drawn as shapes are not touched, so they stay sharp at any zoom. Only photos stored as JPEG inside the PDF are compressed.',
            },
            {
                question: 'Can I do several PDFs at once?',
                answer: 'Yes. Add as many as you like and each one is fitted under 500 KB on its own. There is no daily limit.',
            },
        ],
    },
    {
        slug: 'compress-pdf-to-1mb',
        tool: 'pdf-compressor',
        kb: 1000,
        label: '1 MB',
        title: 'Compress PDF to 1MB, Free and No Upload',
        description:
            'Fit a scan of ten pages or a photo-heavy report into 1 MB without sending it to a server. Free, no sign-up, and it works offline.',
        intro: [
            'One megabyte is comfortable for most paperwork. A ten-page scan of 6.6 MB fitted in our test at 949 KB, with better quality than the smaller limits allow.',
            'Twenty pages is where it ends for scans. Ours stopped at 1,153 KB, a little over. Splitting that file into two halves gives you two good PDFs instead of one poor one.',
            'If your file is already under 1 MB, leave it alone. Recompressing a picture that has been compressed before costs quality and saves little. The tool keeps the original when it cannot make a smaller version.',
        ],
        faqs: [
            {
                question: 'Is there a limit on the size of the PDF I start with?',
                answer: 'No fixed limit. The work happens in your browser, so the memory of your phone or computer decides. Very long scans are easier on a computer.',
            },
            {
                question: 'Should I choose 1 MB when the form allows 2 MB?',
                answer: 'No. Change the number in the size box to 2000. The closer you stay to the real limit, the better the pages look.',
            },
            {
                question: 'Why did my text-only PDF barely shrink?',
                answer: 'Text is already stored compactly. If such a file is large, embedded fonts are the usual reason, and those are left alone so the document keeps its look.',
            },
        ],
    },
    {
        slug: 'compress-image-to-20kb',
        tool: 'image-compressor',
        kb: 20,
        label: '20 KB',
        title: 'Compress Image to 20KB, Free and No Upload',
        description:
            'Get a photo or signature under 20 KB for an online form. The tool scales it down only as far as needed. Nothing is uploaded.',
        intro: [
            'A 20 KB limit is normal for signatures and small profile photos on exam and government forms. A full phone photo cannot keep its size at 20 KB, so the tool makes the picture smaller first and then uses the best quality that fits.',
            'How small depends on the picture. In our test a soft image of clouds kept 1024 pixels on its long side, while two detailed photos came down to 480. That is still larger than the 200 to 300 pixels many forms ask for.',
            'Crop before you compress. Cutting a signature close to the ink, or a portrait to head and shoulders, removes pixels nobody needs and leaves more of the 20 KB for the part that counts.',
        ],
        faqs: [
            {
                question: 'My signature is a PNG. Will this work?',
                answer: 'Yes. The page saves as JPEG, because PNG cannot be aimed at a size. A transparent background becomes white, which is what most forms expect.',
            },
            {
                question: 'The form also asks for exact pixel dimensions. What do I do?',
                answer: 'Resize the picture to those dimensions first with Image Resizer, then compress it here. If it already fits in 20 KB at that size, the dimensions are kept.',
            },
            {
                question: 'Why not lower the quality and keep the full size?',
                answer: 'At 20 KB a large photo turns into visible blocks. A smaller picture with clean detail looks better and is easier to check by eye.',
            },
        ],
    },
    {
        slug: 'compress-image-to-50kb',
        tool: 'image-compressor',
        kb: 50,
        label: '50 KB',
        title: 'Compress Image to 50KB, Free and No Upload',
        description:
            'Turn a phone photo of several MB into a clean JPG under 50 KB, in your browser. Add many photos at once. No upload, no watermark.',
        intro: [
            '50 KB is the usual limit for ID and passport-style photos on application forms. A 3.4 MB photo reached it in our test at 800 pixels wide, which fills a phone screen and is more than an ID photo needs.',
            'Busy pictures cost more. A detailed view with thousands of small edges had to go to 640 pixels, and a smooth one kept 1600. Plain backgrounds help: a portrait against a wall comes out sharper than the same portrait in front of a hedge.',
            'Send the original photo if you still have it. A picture that came through a chat app was compressed once already, and squeezing it again makes the old damage easier to see.',
        ],
        faqs: [
            {
                question: 'Does 50 KB mean exactly 50 KB?',
                answer: 'It means just under. Results in our test were between 47 and 50 KB, counted as 50,000 bytes so that forms using either definition of a KB accept them.',
            },
            {
                question: 'Can I do a whole folder of photos?',
                answer: 'Yes. Drop them together, each is fitted under 50 KB separately, and you can download everything as one ZIP.',
            },
            {
                question: 'Will the photo keep its location data?',
                answer: 'Not when it is compressed: the picture is drawn again and saved as a new JPG without camera or location details. A JPG that is already small enough may come back unchanged, details included.',
            },
        ],
    },
    {
        slug: 'compress-image-to-100kb',
        tool: 'image-compressor',
        kb: 100,
        label: '100 KB',
        title: 'Compress Image to 100KB, Free and No Upload',
        description:
            'Make a JPG, PNG or WebP photo smaller than 100 KB and keep it sharp. Compare before and after on your device. No upload or sign-up.',
        intro: [
            '100 KB is a good size for a photo on a web page, in a listing or in an email signature. It loads quickly on a phone, and the picture can still be large enough to look at properly.',
            'Our three test photos landed between 1024 and 1920 pixels on the long side. The softest one did not have to shrink below the normal 1920 at all, so only its quality changed.',
            'Use the comparison slider before you download. If faces or small print look soft, you have two honest options: crop closer, or allow a few more KB if the site lets you.',
        ],
        faqs: [
            {
                question: 'Is WebP a better choice at 100 KB?',
                answer: 'For your own website, often yes: WebP usually keeps more detail in the same space. Change the output format in the settings. For forms and older programs, stay with JPEG.',
            },
            {
                question: 'What if my image is already below 100 KB?',
                answer: 'If it is a JPG and the new version is not smaller, you get your original back unchanged.',
            },
            {
                question: 'Can I compress a screenshot to 100 KB?',
                answer: 'Yes, but thin text can look fuzzy as JPEG. Crop to the part you need first, so the text does not have to be scaled down.',
            },
        ],
    },
    {
        slug: 'compress-image-to-200kb',
        tool: 'image-compressor',
        kb: 200,
        label: '200 KB',
        title: 'Compress Image to 200KB, Free and No Upload',
        description:
            'Reduce a photo to 200 KB with little visible change. Most keep a full-screen size. Runs in your browser, with no upload or watermark.',
        intro: [
            'At 200 KB most photos keep their full-screen size. Two of our three test pictures stayed at 1920 pixels, starting from 3.4 MB and 1.1 MB. Side by side at normal viewing size the difference is hard to spot.',
            'That makes it a sensible target for blog posts, shop pictures and documents photographed for a claim or a report, where someone may want to zoom in a little.',
            'Printing is the exception. A 1920-pixel photo prints cleanly at about 16 cm wide. For anything larger, send the original file and use the 200 KB copy as the preview.',
        ],
        faqs: [
            {
                question: 'Can I keep more than 1920 pixels?',
                answer: 'Raise the maximum width and height in the settings. The tool tries that size first and only goes smaller when the picture would turn blocky.',
            },
            {
                question: 'Does it work with iPhone HEIC photos?',
                answer: 'Not directly. Convert them with HEIC to JPG first, then compress the JPG here. Both steps stay on your device.',
            },
            {
                question: 'Will there be a watermark?',
                answer: 'No. There is no watermark, no account and no daily limit.',
            },
        ],
    },
];

export function getSizePage(slug: string): SizePageData {
    const page = SIZE_PAGES.find((entry) => entry.slug === slug);
    if (!page) throw new Error(`No size page called ${slug}`);
    return page;
}

export const sizePagesFor = (tool: SizePageTool) => SIZE_PAGES.filter((page) => page.tool === tool);
