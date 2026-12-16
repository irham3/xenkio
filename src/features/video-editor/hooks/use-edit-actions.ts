'use client';

import { useCallback } from 'react';
import { ASPECTS, centeredCrop, type AspectId } from '../lib/crop';
import { editFrame } from '../lib/plan';
import type { Edit, Rotation, SourceInfo } from '../types';
import type { useHistory } from './use-history';

export const MIN_CUT = 0.1;

export function useEditActions(
    info: SourceInfo | null,
    edit: Edit,
    update: ReturnType<typeof useHistory<Edit>>['update'],
) {
    const setCut = useCallback((start: number, end: number) => update((e) => ({ ...e, start, end }), 'cut'), [update]);

    const setIn = useCallback(
        (time: number) => {
            if (!info) return false;
            if (time < 0 || time > edit.end - MIN_CUT) return false;
            update((e) => ({ ...e, start: time }));
            return true;
        },
        [info, edit.end, update],
    );
    const setOut = useCallback(
        (time: number) => {
            if (!info) return false;
            if (time > info.duration + 0.001 || time < edit.start + MIN_CUT) return false;
            update((e) => ({ ...e, end: Math.min(time, info.duration) }));
            return true;
        },
        [info, edit.start, update],
    );

    const chooseAspect = (aspect: AspectId | 'none') => {
        if (!info) return;
        update((e) => {
            if (aspect === 'none') return { ...e, crop: null, aspect: 'free' };
            const ratio = ASPECTS.find((a) => a.id === aspect)?.ratio ?? null;
            return { ...e, aspect, crop: centeredCrop(editFrame(info, e), ratio) };
        });
    };

    const rotate = (by: 90 | -90) => {
        if (!info) return;
        update((e) => {
            const rotation = ((((e.rotation + by) % 360) + 360) % 360) as Rotation;
            const next = { ...e, rotation };
            // The frame changes shape, so a crop starts over in the new frame
            if (e.crop) {
                const ratio = ASPECTS.find((a) => a.id === e.aspect)?.ratio ?? null;
                next.crop = centeredCrop(editFrame(info, next), ratio);
            }
            return next;
        });
    };

    const onCrop = useCallback((crop: NonNullable<Edit['crop']>) => update((e) => ({ ...e, crop }), 'crop'), [update]);

    return { setCut, setIn, setOut, chooseAspect, rotate, onCrop };
}
