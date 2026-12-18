import type { Face } from '@/lib/face-landmarks/landmarker';
import type { Photo } from '@/lib/face-landmarks/photo';
import { FACING_CAMERA, gazeAway } from './gaze';
import { eyesClosed, matchFace, type Part } from './swap';

export interface Shot {
    photo: Photo;
    faces: Face[];
}

/** Where a face of the main photo takes a part from: a face in one of the other shots. */
export interface Choice {
    shot: number;
    face: number;
    part: Part;
}

export interface Candidate {
    shot: number;
    face: number;
    /** In the same place in the frame, so most likely the same person. */
    matched: boolean;
    closed: boolean;
    /** How far the face looks away from the camera; 0 is straight at it. */
    gaze: number;
    facingCamera: boolean;
}

const sizeOf = ({ full }: Photo) => ({ width: full.width, height: full.height });

/**
 * Every face in the other shots: the ones in the same place first, then open eyes before closed ones,
 * then the ones looking most straight at the camera.
 */
export function candidatesFor(face: Face, main: Photo, shots: Shot[]): Candidate[] {
    const list = shots.flatMap((shot, shotIndex) => {
        const matched = matchFace(
            face.points,
            sizeOf(main),
            shot.faces.map(({ points }) => points),
            sizeOf(shot.photo),
        );
        return shot.faces.map((other, faceIndex) => {
            const gaze = gazeAway(other.points);
            return {
                shot: shotIndex,
                face: faceIndex,
                matched: faceIndex === matched,
                closed: eyesClosed(other.points),
                gaze,
                facingCamera: gaze <= FACING_CAMERA,
            };
        });
    });
    return list.sort(
        (a, b) => Number(b.matched) - Number(a.matched) || Number(a.closed) - Number(b.closed) || a.gaze - b.gaze,
    );
}

/**
 * For a face with closed eyes, the open eyes of the same person in another shot, the ones looking
 * most straight at the camera, if there are any.
 */
export function suggestion(face: Face, main: Photo, shots: Shot[]): Choice | null {
    if (!eyesClosed(face.points)) return null;
    const best = candidatesFor(face, main, shots).find(({ matched, closed }) => matched && !closed);
    return best ? { shot: best.shot, face: best.face, part: 'eyes' } : null;
}
