import type { ImageFormat } from './types';

export interface FormatPageData {
    slug: string;
    from: string;
    to: string;
    /** Output format the converter starts with. */
    format: ImageFormat;
    title: string;
    description: string;
    heading: string;
    /** Body paragraphs, specific to this pair. */
    intro: string[];
    faqs: { question: string; answer: string }[];
}

export const FORMAT_PAGES: FormatPageData[] = [
    {
        slug: 'png-to-jpg',
        from: 'PNG',
        to: 'JPG',
        format: 'jpeg',
        title: 'PNG to JPG Converter, Free and Private',
        description:
            'Turn PNG images into smaller JPG files in your browser. Transparent areas become white. Nothing is uploaded.',
        heading: 'PNG to JPG converter',
        intro: [
            'PNG keeps every pixel exactly as it was drawn, which is why screenshots and graphics with sharp text are often saved that way. The price is file size: a PNG photo can be several times larger than the same photo as a JPG. Converting to JPG is the usual way to get a file small enough to email, upload to a form with a size limit, or post on a page that should load quickly.',
            'Two things change when you convert. First, JPG has no transparency, so any see-through area in the PNG is filled with white. If the image sits on a coloured page, place it on that colour before you convert, or keep the PNG. Second, JPG throws away fine detail to save space. The quality slider sets how much: the default of 90% is hard to tell apart from the original on photos, and lower values give smaller files with visible blur around edges.',
            'Logos, diagrams and screenshots with thin lines can show faint smudges next to sharp edges after conversion. For those, keep the PNG or raise the quality. Photos are where JPG works best.',
            'The conversion runs inside your browser tab, so the PNG never leaves your device. You can drop several files at once and download them together.',
        ],
        faqs: [
            {
                question: 'What happens to a transparent PNG?',
                answer: 'JPG cannot store transparency, so transparent areas are filled with white. The picture itself is unchanged.',
            },
            {
                question: 'Will the JPG be smaller than the PNG?',
                answer: 'For photos, almost always, and often by a lot. For flat graphics with few colours, a PNG can already be small, and the JPG may not save much or may even be larger.',
            },
            {
                question: 'Can I get the PNG back from the JPG later?',
                answer: 'You can convert the JPG to PNG, but the detail JPG discarded does not come back. Keep the original PNG if you may need it.',
            },
        ],
    },
    {
        slug: 'jpg-to-png',
        from: 'JPG',
        to: 'PNG',
        format: 'png',
        title: 'JPG to PNG Converter, Free and Private',
        description:
            'Convert JPG photos to PNG in your browser, with no upload. PNG avoids more quality loss when you edit and save again.',
        heading: 'JPG to PNG converter',
        intro: [
            'People convert JPG to PNG for two reasons. The first is that an app or a form asks for PNG. The second is that they plan to edit the picture several times, and every time a JPG is saved again it loses a little more detail. PNG is lossless, so saving in that format stops further loss from that point on.',
            'It helps to know what this conversion cannot do. The JPG has already thrown away some detail when it was first saved, and that detail does not come back. The PNG you get looks the same as the JPG, not better. It also will not gain a transparent background: a JPG has none, so the PNG has a solid picture where the JPG had one.',
            'Expect the file to grow. A photo saved as PNG is commonly several times larger than the JPG it came from, because PNG stores every pixel without discarding anything. If size matters more than editing, stay with JPG or try WebP, which is smaller for photos.',
            'The conversion happens in your browser tab. The JPG is not uploaded, and you can convert many files in one go and download them together.',
        ],
        faqs: [
            {
                question: 'Does converting JPG to PNG improve the quality?',
                answer: 'No. It stops further loss when you save again, but the detail the JPG already lost stays lost.',
            },
            {
                question: 'Why is the PNG so much bigger?',
                answer: 'PNG stores every pixel without discarding anything, while JPG shrinks photos by dropping fine detail. A larger file is normal for photos.',
            },
            {
                question: 'Will the PNG have a transparent background?',
                answer: 'No. A JPG has no transparency, so the PNG is a solid picture. Use a background remover first if you need a cut-out.',
            },
        ],
    },
    {
        slug: 'webp-to-jpg',
        from: 'WebP',
        to: 'JPG',
        format: 'jpeg',
        title: 'WebP to JPG Converter, Free and Private',
        description:
            'Convert WebP images to JPG in your browser so any app can open them. Transparency becomes white. No upload.',
        heading: 'WebP to JPG converter',
        intro: [
            'WebP is common on the web because it makes smaller files than JPG or PNG, but not every program opens it. Older photo editors, some print services, office software and many upload forms still expect JPG. That is the usual reason to convert: you saved a picture from a website and the next app will not take it.',
            'A WebP file can hold a transparent background, and JPG cannot. When you convert, transparent areas are filled with white, so a logo with a see-through background will appear on a white square. If the picture is meant to sit on a coloured page, keep it as PNG instead.',
            'Animated WebP files become a single still frame, because JPG is a still-image format only. If you need the animation, convert it with a tool made for animated formats.',
            'Expect the JPG to be larger than the WebP at similar quality, since WebP compresses more efficiently. The quality slider lets you trade size against detail, and the default of 90% suits most photos.',
            'Everything runs in your browser, so the WebP never leaves your device.',
        ],
        faqs: [
            {
                question: 'Why will my program not open WebP?',
                answer: 'WebP is newer than JPG, and some older apps, print services and upload forms were never updated to read it. JPG opens almost everywhere.',
            },
            {
                question: 'What happens to transparency?',
                answer: 'JPG has none, so transparent areas are filled with white.',
            },
            {
                question: 'What happens to an animated WebP?',
                answer: 'You get one still frame. JPG cannot hold an animation.',
            },
        ],
    },
    {
        slug: 'jpg-to-webp',
        from: 'JPG',
        to: 'WebP',
        format: 'webp',
        title: 'JPG to WebP Converter, Free and Private',
        description:
            'Convert JPG photos to smaller WebP files in your browser. No upload, adjustable quality, batch download.',
        heading: 'JPG to WebP converter',
        intro: [
            'WebP was designed to make web images smaller. A photo saved as WebP is usually smaller than the same photo as JPG at a similar look, which means pages that use it load faster and use less data. That is the main reason to convert: you publish photos on a website or in an app and want lighter files.',
            'There is one catch. A JPG is already compressed, and compressing it a second time in a lossy format can add small flaws on top of the ones already there. To keep the result clean, leave the quality slider high. The default of 90% is a sensible start. Lower it only after you have checked the result at full size.',
            'Check where the file will be used before you convert. Current browsers open WebP, but some older software, email programs and print services do not. If you are sending the picture to a person or a service you do not control, JPG is the safer choice.',
            'Conversion happens in your browser tab, so the JPG is not uploaded. You can add many files at once and download the results together.',
        ],
        faqs: [
            {
                question: 'Is WebP always smaller than JPG?',
                answer: 'Usually for photos, but not always. Compare the sizes shown after conversion and keep whichever file suits you.',
            },
            {
                question: 'Does converting a JPG to WebP lose quality?',
                answer: 'It can, a little, because the picture is compressed a second time. Keeping the quality slider high keeps this small.',
            },
            {
                question: 'Where can I not use WebP?',
                answer: 'Some older programs, email clients and print services cannot open it. Use JPG when you are unsure what the other side supports.',
            },
        ],
    },
    {
        slug: 'heic-to-jpg',
        from: 'HEIC',
        to: 'JPG',
        format: 'jpeg',
        title: 'HEIC to JPG Converter, Free and Private',
        description:
            'Convert iPhone HEIC photos to JPG in your browser. Photos stay on your device, and you can convert many at once.',
        heading: 'HEIC to JPG converter',
        intro: [
            'iPhones save photos as HEIC by default because the format keeps a photo looking good in less space. The trouble starts when you share them: many Windows programs, websites and upload forms do not open HEIC, so the file will not attach or preview. Converting to JPG makes the same picture open almost everywhere.',
            'Your photos are personal, and many online HEIC converters ask you to upload them to a server. This page does the conversion inside your browser instead. The photo is read on your device, converted there, and never sent anywhere.',
            'A few details are worth knowing. The converter takes the still photo from the file. If the picture was a Live Photo, the short video that goes with it is a separate file, and it is not part of the JPG. If a HEIC file holds several images, the first one is used. The JPG will usually be a little larger than the HEIC, because HEIC compresses more efficiently, and the quality slider lets you choose the balance.',
            'You can drop a whole batch of photos at once and download them together.',
        ],
        faqs: [
            {
                question: 'Are my photos uploaded?',
                answer: 'No. HEIC files are converted in your browser tab and stay on your device.',
            },
            {
                question: 'What happens to a Live Photo?',
                answer: 'You get the still image. The short video of a Live Photo is a separate file and is not included in the JPG.',
            },
            {
                question: 'Why is the JPG bigger than the HEIC?',
                answer: 'HEIC compresses photos more efficiently than JPG, so the same picture needs more space as a JPG. Lower the quality slider if you need a smaller file.',
            },
        ],
    },
    {
        slug: 'avif-to-jpg',
        from: 'AVIF',
        to: 'JPG',
        format: 'jpeg',
        title: 'AVIF to JPG Converter, Free and Private',
        description:
            'Convert AVIF images to JPG in your browser for apps that cannot open AVIF. Transparency becomes white. No upload.',
        heading: 'AVIF to JPG converter',
        intro: [
            'AVIF is one of the newest image formats. It can make photos much smaller than JPG, so more websites serve it, and you may end up with an AVIF file after saving a picture from a page. The problem is that many programs cannot open it yet, including older photo editors, some office software and a lot of upload forms. Converting to JPG gives you a file that works nearly everywhere.',
            'Expect the JPG to be bigger than the AVIF. AVIF reaches a small size by compressing harder than JPG can at the same look, so the same picture takes more space once converted. The quality slider lets you choose between a closer match and a smaller file, and the default of 90% suits most photos.',
            'AVIF can store transparency, and JPG cannot. Transparent areas are filled with white during conversion. If you need to keep a see-through background, convert to PNG instead.',
            'The conversion runs in your browser tab. The AVIF file is not uploaded, and you can convert several files at once and download them together.',
        ],
        faqs: [
            {
                question: 'Why can I not open my AVIF file?',
                answer: 'AVIF is new, and many programs have not added support. JPG is the format nearly everything can open.',
            },
            {
                question: 'Why does the JPG take more space?',
                answer: 'AVIF compresses photos harder than JPG can at the same look, so the converted file is larger. Lower the quality slider to shrink it.',
            },
            {
                question: 'Is transparency kept?',
                answer: 'No. JPG has no transparency, so transparent areas turn white. Choose PNG if you need to keep them.',
            },
        ],
    },
];

export function getFormatPage(slug: string): FormatPageData {
    const page = FORMAT_PAGES.find((entry) => entry.slug === slug);
    if (!page) throw new Error(`No format page for "${slug}"`);
    return page;
}
