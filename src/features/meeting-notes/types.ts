export type Channel = 'mic' | 'call' | 'file';

export interface Segment {
    id: number;
    channel: Channel;
    /** Seconds from the start of the recording. */
    start: number;
    end: number;
    text: string;
    /** Key into the speaker names. */
    speaker: string;
}
