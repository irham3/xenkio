import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('webp-to-jpg');

export default function Page() {
    return <FormatPage slug="webp-to-jpg" />;
}
