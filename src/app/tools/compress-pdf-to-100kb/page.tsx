import { SizePage, sizePageMetadata } from '@/features/size-pages/components/size-page';

export const metadata = sizePageMetadata('compress-pdf-to-100kb');

export default function Page() {
    return <SizePage slug="compress-pdf-to-100kb" />;
}
