'use client';

interface EmptyStateProps {
    onCapture: () => void;
    onUploadClick: () => void;
    isCapturing: boolean;
}

const TICKS = Array.from({ length: 61 }, (_, index) => index);

/** A wooden ruler lying across the page, measuring nothing yet. */
function WoodRuler() {
    return (
        <svg viewBox="0 0 634 96" className="h-auto w-full max-w-2xl -rotate-1" aria-hidden="true">
            <rect x="4" y="20" width="626" height="62" rx="4" fill="#ffd873" />
            {TICKS.map((tick) => (
                <line
                    key={tick}
                    x1={10 + tick * 10}
                    x2={10 + tick * 10}
                    y1="20"
                    y2={tick % 10 === 0 ? 46 : tick % 5 === 0 ? 39 : 32}
                    stroke="#1c1a17"
                    strokeWidth={tick % 10 === 0 ? 1.6 : 1}
                />
            ))}
            {TICKS.filter((tick) => tick % 10 === 0).map((tick) => (
                <text key={tick} x={10 + tick * 10} y="66" textAnchor="middle" fontSize="15" fill="#1c1a17">
                    {tick * 10}
                </text>
            ))}
        </svg>
    );
}

export function EmptyState({ onCapture, onUploadClick, isCapturing }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-start gap-5 py-2">
            <WoodRuler />
            <div>
                <h2 className="text-xl font-semibold text-ink">Measure a screen object</h2>
                <p className="mt-1 text-gray-600">Capture your screen, or use any image file</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button type="button" onClick={onCapture} disabled={isCapturing} className="btn-primary">
                    {isCapturing ? 'Capturing…' : 'Capture screen'}
                </button>
                <button type="button" onClick={onUploadClick} className="btn-secondary">
                    Upload image
                </button>
                <span className="text-gray-600">or paste with Ctrl+V or Command+V</span>
            </div>
        </div>
    );
}
