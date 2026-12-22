'use client';

interface FrameProps {
    width: number;
    height: number;
    /** The resized picture, drawn at the same scale over the source. */
    target: { width: number; height: number } | null;
    ratio: string;
}

const MAX_HEIGHT = 300;

/** The shape itself, at its true proportions. */
export function Frame({ width, height, target, ratio }: FrameProps) {
    const widest = Math.max(width, target?.width ?? 0);
    const tallest = Math.max(height, target?.height ?? 0);

    return (
        <figure className="mt-6">
            <div
                className="relative"
                style={{ aspectRatio: widest / tallest, width: `min(100%, ${(MAX_HEIGHT * widest) / tallest}px)` }}
            >
                <div
                    className="theme-fixed absolute top-0 left-0 flex items-center justify-center border-2 border-[#0a1a2a] bg-[#ffd84d] text-[#0a1a2a] shadow-soft"
                    style={{ width: `${(width / widest) * 100}%`, height: `${(height / tallest) * 100}%` }}
                >
                    <span className="text-2xl font-semibold tabular-nums">{ratio}</span>
                </div>
                {target && (
                    <div
                        className="absolute top-0 left-0 border-[3px] border-dashed border-primary-800"
                        style={{
                            width: `${(target.width / widest) * 100}%`,
                            height: `${(target.height / tallest) * 100}%`,
                        }}
                    />
                )}
            </div>
            <figcaption className="mt-3 text-gray-600">
                Yellow is the picture you have, the dashed line is the new size
            </figcaption>
        </figure>
    );
}
