import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/*
 * Pieces for the picture beside a tool's start button. Every piece sits in a box 26rem wide and 20rem high, placed
 * with `className` (absolute positions in percent). The picture shows what this one tool does, with real material:
 * a photo being cropped, pages being joined. It is decoration, so nothing in it is announced.
 */

export const SAMPLE_PHOTO = '/samples/spacewalk.jpg';
export const SAMPLE_CUTOUT = '/samples/astronaut.webp';

interface PieceProps {
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
}

interface SnapProps extends PieceProps {
    src?: string;
    caption?: ReactNode;
    /** Classes for the photo, such as `grayscale` or an `object-*` position. */
    photoClassName?: string;
    photoStyle?: CSSProperties;
    tape?: 'yellow' | 'blue' | false;
}

/** A printed photo held by a strip of tape. `children` are drawn over the photo. */
export function Snap({
    src = SAMPLE_PHOTO,
    caption,
    photoClassName,
    photoStyle,
    tape = 'yellow',
    className,
    style,
    children,
}: SnapProps) {
    return (
        <span
            style={style}
            className={cn(
                'theme-fixed absolute block bg-white p-2.5 pb-2 text-[#0a1a2a] shadow-[0_8px_18px_rgb(10_40_70/0.28)]',
                className,
            )}
        >
            {tape && (
                <i
                    className={cn(
                        'absolute -top-3 left-1/3 z-10 h-6 w-20 -rotate-3',
                        tape === 'yellow' ? 'bg-[#ffe08a]/90' : 'bg-[#9fd4f2]/90',
                    )}
                />
            )}
            <span className="relative block aspect-[4/3] overflow-hidden bg-[#0f2436]">
                <picture className="contents">
                    <img
                        src={src}
                        alt=""
                        style={photoStyle}
                        className={cn('size-full object-cover', photoClassName)}
                        decoding="async"
                    />
                </picture>
                {children}
            </span>
            {caption && <span className="mt-1.5 flex justify-between gap-2 text-[0.9375rem]">{caption}</span>}
        </span>
    );
}

/** A dark paper label with one short fact. */
export function SceneTag({ className, style, children }: PieceProps) {
    return (
        <span
            style={style}
            className={cn(
                'theme-fixed absolute z-10 block bg-[#0a1a2a] px-4 py-2 text-[1.0625rem] font-semibold text-white shadow-[0_6px_14px_rgb(10_40_70/0.28)] dark:bg-[#ffe08a] dark:text-[#0a1a2a]',
                className,
            )}
        >
            {children}
        </span>
    );
}

/** A strip of film: the same photo in a row of frames. */
export function FilmStrip({ className, style, frames = 4 }: PieceProps & { frames?: number }) {
    return (
        <span
            style={style}
            className={cn(
                'theme-fixed absolute flex gap-1.5 bg-[#0a1a2a] px-2 py-4 shadow-[0_8px_18px_rgb(10_40_70/0.28)]',
                className,
            )}
        >
            {Array.from({ length: frames }, (_, index) => (
                <span key={index} className="relative block aspect-[4/3] flex-1 overflow-hidden">
                    <picture className="contents">
                        <img
                            src={SAMPLE_PHOTO}
                            alt=""
                            decoding="async"
                            className="size-full object-cover"
                            style={{ scale: 1 + index * 0.18 }}
                        />
                    </picture>
                </span>
            ))}
            <i className="film-holes absolute inset-x-1 top-1 h-2" />
            <i className="film-holes absolute inset-x-1 bottom-1 h-2" />
        </span>
    );
}

const WAVE = [18, 34, 52, 30, 64, 88, 46, 70, 38, 56, 92, 60, 28, 48, 76, 40, 22, 58, 82, 50, 34, 66, 44, 26];

/** A sound wave. `quiet` marks the share of bars, from the left, that this tool takes out. */
export function Wave({
    className,
    style,
    color = '#486f17',
    muted = () => false,
}: PieceProps & { color?: string; muted?: (index: number) => boolean }) {
    return (
        <span style={style} className={cn('absolute flex h-28 items-center gap-[2.2%]', className)}>
            {WAVE.map((height, index) => (
                <i
                    key={index}
                    className="block flex-1 rounded-full"
                    style={{ height: `${height}%`, background: muted(index) ? '#c2d0db' : color }}
                />
            ))}
        </span>
    );
}
