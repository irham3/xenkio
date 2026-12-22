import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Shows its content turned clockwise by quarter turns, still fitted to the frame around it. */
export function Turned({ rotation, children }: { rotation: number; children: ReactNode }) {
    const sideways = rotation % 180 !== 0;
    return (
        <div className="@container-size relative size-full">
            <div
                style={{ rotate: `${rotation}deg` }}
                className={cn(
                    'absolute top-1/2 left-1/2 -translate-1/2 transition-[rotate,width,height] duration-300 motion-reduce:transition-none',
                    sideways ? 'h-[100cqw] w-[100cqh]' : 'h-[100cqh] w-[100cqw]',
                )}
            >
                {children}
            </div>
        </div>
    );
}
