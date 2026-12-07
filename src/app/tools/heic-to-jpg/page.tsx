import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('heic-to-jpg');

export default function Page() {
    return <FormatPage slug="heic-to-jpg" />;
}
