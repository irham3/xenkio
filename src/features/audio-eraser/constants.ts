import { MODEL_SPECS, musicDownloadId } from '@/features/music-remover/constants';
import type { EraserModelId, LayerGroup, LayerId } from './types';

/** Both separation networks work at this rate, so the layers do too. */
export const SAMPLE_RATE = 44100;

/** The speech cleaner runs at this rate. */
export const SPEECH_RATE = 16000;

/** The loudest a layer can be set, as a percentage of its natural volume. */
export const MAX_PERCENT = 150;

/** From this length on the page warns that the layers take a lot of memory. */
export const LONG_FILE_SECONDS = 10 * 60;

export interface EraserModel {
    id: EraserModelId;
    label: string;
    detail: string;
    /** Whether the music is split into drums, bass and other instruments. */
    splitsMusic: boolean;
    requiresWebGpu: boolean;
}

export const ERASER_MODELS: EraserModel[] = [
    {
        id: 'umx',
        label: 'Open-Unmix, fast',
        detail: 'Runs on any browser. Some music can stay in the voice layer. Voice, noise and music.',
        splitsMusic: false,
        requiresWebGpu: false,
    },
    {
        id: 'roformer',
        label: 'Mel-Band RoFormer, cleanest voice',
        detail: 'The cleanest split of voice and music. Voice, noise and music.',
        splitsMusic: false,
        requiresWebGpu: true,
    },
    {
        id: 'stems-umx',
        label: 'Open-Unmix, four instruments',
        detail: 'Also splits the music into drums, bass and other instruments. Quick on any computer.',
        splitsMusic: true,
        requiresWebGpu: false,
    },
    {
        id: 'stems-htdemucs',
        label: 'HTDemucs, four instruments',
        detail: 'The cleanest drums, bass and other instruments. Slow without a graphics card.',
        splitsMusic: true,
        requiresWebGpu: false,
    },
];

export const modelOf = (id: EraserModelId) => ERASER_MODELS.find((model) => model.id === id) ?? ERASER_MODELS[0];

/** The download that holds a model of the music tools. */
export const modelDownloadId = (id: EraserModelId) => musicDownloadId(id);

/** The speech cleaner, a few hundred kilobytes shared with the Music Remover. */
export const CLEANER_DOWNLOAD_ID = musicDownloadId(MODEL_SPECS.gtcrn.id);

export const LAYER_INFO: Record<LayerId, { group: LayerGroup; label: string; hint: string }> = {
    voice: { group: 'voice', label: 'Voice', hint: 'Speech and singing, cleaned' },
    noise: { group: 'noise', label: 'Background noise', hint: 'Hiss, hum, room and street sound' },
    music: { group: 'music', label: 'Music', hint: 'Everything that is not a voice' },
    drums: { group: 'music', label: 'Drums', hint: 'Drums and percussion' },
    bass: { group: 'music', label: 'Bass', hint: 'Bass lines' },
    other: { group: 'music', label: 'Other instruments', hint: 'Guitars, keys, strings and the rest' },
};
