import type { DropzoneState } from 'react-dropzone';
import { StartSheet } from '@/components/tools/start-sheet';
import { AnnotatorScene } from './annotator-scene';

interface AnnotatorUploadProps {
    dropzone: DropzoneState;
    onFile: (file: File) => void;
}

export function AnnotatorUpload({ dropzone, onFile }: AnnotatorUploadProps) {
    return (
        <StartSheet
            dropzone={dropzone}
            title="Drop an image to mark up"
            hint="Any image file. You can also paste one with Ctrl+V"
            action="Choose an image"
            scene={<AnnotatorScene />}
            onFiles={([file]) => onFile(file)}
            sample={{ label: 'Try a NASA photo', files: ['photo'] }}
        />
    );
}
