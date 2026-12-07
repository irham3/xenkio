'use client';

import { useImageToBase64 } from '../hooks/use-image-to-base64';
import { ImageUploader } from './image-uploader';
import { Base64CopyButtons } from './base64-copy-buttons';
import { BatchList } from '@/components/tools/batch-list';
import { useLeaveGuard } from '@/lib/leave-guard';

export function ImageToBase64() {
    const { items, add, remove, retry, cancelOne, cancelAll, clear, isBusy } = useImageToBase64();
    useLeaveGuard(isBusy, cancelAll);

    return (
        <div className="w-full space-y-8">
            <ImageUploader onUpload={add} compact={items.length > 0} />
            <BatchList
                items={items}
                renderDone={(item) => item.result && <Base64CopyButtons result={item.result} />}
                onRemove={remove}
                onRetry={retry}
                onCancel={cancelOne}
                onClear={clear}
            />
        </div>
    );
}
