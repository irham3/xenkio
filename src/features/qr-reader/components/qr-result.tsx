import type { QrReaderResult } from '../types';
import { QrActions } from './qr-image-result';

interface QrResultProps {
    result: QrReaderResult;
    onRescan: () => void;
}

/** What the camera read. */
export function QrResult({ result, onRescan }: QrResultProps) {
    const when = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(result.timestamp),
    );

    return (
        <div className="mx-auto w-full max-w-3xl space-y-5">
            <div className="space-y-1">
                <h2 className="text-xl font-semibold text-ink">Scanned result</h2>
                <p className="text-gray-600">{when}</p>
            </div>
            <p className="max-h-80 overflow-auto border-y border-dashed border-gray-300 py-4 font-mono text-lg break-all text-ink">
                {result.data}
            </p>
            <QrActions text={result.data} primary />
            <button type="button" className="link-action" onClick={onRescan}>
                Scan another
            </button>
        </div>
    );
}
