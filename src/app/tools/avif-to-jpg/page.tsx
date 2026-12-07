import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('avif-to-jpg');

export default function Page() {
    return <FormatPage slug="avif-to-jpg" />;
}
