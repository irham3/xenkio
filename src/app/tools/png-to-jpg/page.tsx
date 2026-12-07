import { FormatPage, formatPageMetadata } from '@/features/image-converter/components/format-page';

export const metadata = formatPageMetadata('png-to-jpg');

export default function Page() {
    return <FormatPage slug="png-to-jpg" />;
}
