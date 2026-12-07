import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('jpg-to-webp');

export default function Page() {
    return <FormatPage slug="jpg-to-webp" />;
}
