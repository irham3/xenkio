import { SizePage, sizePageMetadata } from '@/features/size-pages/components/size-page';

export const metadata = sizePageMetadata('compress-image-to-50kb');

export default function Page() {
    return <SizePage slug="compress-image-to-50kb" />;
}
