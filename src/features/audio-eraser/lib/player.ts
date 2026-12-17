export interface PlayerTrack {
    id: string;
    channels: Float32Array[];
}

/**
 * Plays several tracks of one length at once, each through its own volume control, so a slider can change the
 * mix while it plays. The original recording is one more track that the page switches to for comparison.
 */
export class LayerPlayer {
    readonly duration: number;
    private readonly context: AudioContext;
    private readonly buffers: AudioBuffer[];
    private readonly gains: GainNode[];
    private readonly ids: string[];
    private sources: AudioBufferSourceNode[] = [];
    private startedAt = 0;
    private offset = 0;
    private playing = false;
    onEnded: (() => void) | null = null;

    constructor(tracks: PlayerTrack[], sampleRate: number) {
        this.context = new AudioContext({ sampleRate });
        this.ids = tracks.map((track) => track.id);
        this.buffers = tracks.map((track) => {
            const buffer = this.context.createBuffer(track.channels.length, track.channels[0].length, sampleRate);
            track.channels.forEach((channel, c) => buffer.getChannelData(c).set(channel));
            return buffer;
        });
        this.gains = this.ids.map(() => {
            const gain = this.context.createGain();
            gain.gain.value = 0;
            gain.connect(this.context.destination);
            return gain;
        });
        this.duration = this.buffers[0].duration;
    }

    /** Seconds into the track. */
    get position(): number {
        if (!this.playing) return this.offset;
        return Math.min(this.duration, this.offset + (this.context.currentTime - this.startedAt));
    }

    get isPlaying(): boolean {
        return this.playing;
    }

    /** A short ramp keeps a fast slider from clicking. */
    setGain(id: string, value: number): void {
        this.gains[this.ids.indexOf(id)]?.gain.setTargetAtTime(value, this.context.currentTime, 0.015);
    }

    async play(): Promise<void> {
        if (this.playing) return;
        if (this.offset >= this.duration) this.offset = 0;
        await this.context.resume();
        this.sources = this.buffers.map((buffer, index) => {
            const source = this.context.createBufferSource();
            source.buffer = buffer;
            source.connect(this.gains[index]);
            source.start(0, this.offset);
            return source;
        });
        this.sources[0].onended = () => {
            if (this.playing && this.position >= this.duration - 0.05) {
                this.stopSources();
                this.offset = 0;
                this.playing = false;
                this.onEnded?.();
            }
        };
        this.startedAt = this.context.currentTime;
        this.playing = true;
    }

    pause(): void {
        if (!this.playing) return;
        this.offset = this.position;
        this.stopSources();
        this.playing = false;
    }

    async seek(seconds: number): Promise<void> {
        const resume = this.playing;
        this.pause();
        this.offset = Math.max(0, Math.min(this.duration, seconds));
        if (resume) await this.play();
    }

    dispose(): void {
        this.stopSources();
        this.playing = false;
        void this.context.close().catch(() => undefined);
    }

    private stopSources(): void {
        for (const source of this.sources) {
            source.onended = null;
            try {
                source.stop();
            } catch {
                // Already stopped.
            }
            source.disconnect();
        }
        this.sources = [];
    }
}
