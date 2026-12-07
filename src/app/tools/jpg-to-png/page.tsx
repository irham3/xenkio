import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('jpg-to-png');

export default function Page() {
    return <FormatPage slug="jpg-to-png" />;
}
