import type { Framing } from './lib/camera-path';

interface Choice<T> {
    label: string;
    hint: string;
    value: T;
}

export const SHAPES = {
    vertical: { label: '9:16', hint: 'Shorts, Reels, TikTok', value: 9 / 16 },
    portrait: { label: '4:5', hint: 'Instagram feed', value: 4 / 5 },
    square: { label: '1:1', hint: 'Square posts', value: 1 },
    wide: { label: '16:9', hint: 'Zoom in on a wide video', value: 16 / 9 },
} satisfies Record<string, Choice<number>>;

export const DISTANCES = {
    wide: { label: 'Wide', hint: 'Head to waist and more', value: 6 },
    medium: { label: 'Medium', hint: 'Head and shoulders', value: 4 },
    close: { label: 'Close', hint: 'Face fills the shot', value: 2.6 },
} satisfies Record<string, Choice<number>>;

export const FOLLOWS = {
    everyone: { label: 'Everyone', hint: 'Widens to keep every face in', value: 'everyone' },
    main: { label: 'Main person', hint: 'Stays on the largest face', value: 'main' },
} satisfies Record<string, Choice<Framing['follow']>>;

export const CAMERAS = {
    calm: { label: 'Calm', hint: 'Slow, smooth moves', value: 1 },
    normal: { label: 'Normal', hint: 'Like a camera operator', value: 0.5 },
    quick: { label: 'Quick', hint: 'Keeps up with fast action', value: 0.25 },
} satisfies Record<string, Choice<number>>;

export type ShapeId = keyof typeof SHAPES;
export type DistanceId = keyof typeof DISTANCES;
export type FollowId = keyof typeof FOLLOWS;
export type CameraId = keyof typeof CAMERAS;

/** The crop never gets smaller than a third of the widest one, so the picture is not blown up past use. */
export const MAX_ZOOM = 3;
