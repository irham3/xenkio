'use client';

import { useState } from 'react';
import { useTextToSpeech } from '@/features/text-to-speech/hooks/use-text-to-speech';
import { useKokoro } from '@/features/text-to-speech/hooks/use-kokoro';
import { EngineSelector, type SpeechEngine } from '@/features/text-to-speech/components/engine-selector';
import { VoxVoiceSelector } from '@/features/text-to-speech/components/vox-voice-selector';
import { useVoxcpm } from '@/features/text-to-speech/hooks/use-voxcpm';
import { VOXCPM, type VoxVoice } from '@/features/text-to-speech/voxcpm';
import { KokoroVoiceSelector } from '@/features/text-to-speech/components/kokoro-voice-selector';
import { KOKORO_MODELS, type KokoroVoice } from '@/features/text-to-speech/kokoro';
import { DownloadRows } from '@/components/tools/download-rows';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { SpeechControls } from '@/features/text-to-speech/components/speech-controls';
import { TextInput } from '@/features/text-to-speech/components/text-input';
import { LanguageSelector } from '@/features/text-to-speech/components/language-selector';
import { VoiceSelector } from '@/features/text-to-speech/components/voice-selector';
import { SpeechSettings } from '@/features/text-to-speech/components/speech-settings';
import { DEFAULT_LANGUAGE, DEFAULT_RATE, DEFAULT_PITCH } from '@/features/text-to-speech/constants';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { WarningCircle } from '@phosphor-icons/react/dist/ssr';

export default function TextToSpeechClient() {
    const [text, setText] = useState('');
    const [engine, setEngine] = useState<SpeechEngine>('browser');
    const [kokoroVoice, setKokoroVoice] = useState<KokoroVoice>('af_heart');
    const [voxVoice, setVoxVoice] = useState<VoxVoice>('woman');
    const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
    const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
    const [rate, setRate] = useState(DEFAULT_RATE);
    const [pitch, setPitch] = useState(DEFAULT_PITCH);

    const browser = useTextToSpeech({
        lang: language,
        rate,
        pitch,
        voice: selectedVoice,
    });
    const kokoro = useKokoro();
    const vox = useVoxcpm();
    const natural = engine !== 'browser';
    const downloadId =
        engine === 'voxcpm2' ? VOXCPM.downloadId : KOKORO_MODELS[engine === 'browser' ? 'small' : engine].downloadId;
    const naturalSaved = useDownloaded(downloadId);
    const { voices } = browser;
    const active = engine === 'voxcpm2' ? vox : natural ? kokoro : browser;
    const { isSpeaking, isPaused, error, pause, resume, stop } = active;
    const canPlay = text.trim().length > 0 && (!natural || naturalSaved);

    const play = () => {
        if (engine === 'voxcpm2') void vox.speak(text, voxVoice);
        else if (engine !== 'browser') void kokoro.speak(text, engine, kokoroVoice, rate);
        else browser.speak(text);
    };

    const handleEngineChange = (next: SpeechEngine) => {
        stop();
        setEngine(next);
    };

    const handleLanguageChange = (lang: string) => {
        setLanguage(lang);
        setSelectedVoice(null);
        if (isSpeaking) stop();
    };

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            {error && (
                <Alert variant="destructive" className="mb-6">
                    <WarningCircle className="h-4 w-4" weight="bold" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="flex min-w-0 flex-col gap-6">
                    <TextInput value={text} onChange={setText} disabled={isSpeaking && !isPaused} />

                    <div className="panel p-5">
                        <SpeechControls
                            isSpeaking={isSpeaking}
                            isPaused={isPaused}
                            isSupported={natural || browser.isSupported}
                            canPlay={canPlay}
                            isPreparing={natural && (engine === 'voxcpm2' ? vox.isPreparing : kokoro.isPreparing)}
                            onPlay={play}
                            onPause={pause}
                            onResume={resume}
                            onStop={stop}
                        />
                        {engine === 'voxcpm2' && vox.note && (
                            <p role="status" className="mt-3 text-sm text-gray-600">
                                {vox.note}
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="panel divide-y divide-gray-200">
                        <div className="space-y-5 p-5">
                            <EngineSelector value={engine} onChange={handleEngineChange} disabled={isSpeaking} />
                            {natural ? (
                                <>
                                    {engine === 'voxcpm2' ? (
                                        <VoxVoiceSelector
                                            value={voxVoice}
                                            onChange={setVoxVoice}
                                            disabled={isSpeaking}
                                        />
                                    ) : (
                                        <KokoroVoiceSelector
                                            value={kokoroVoice}
                                            onChange={setKokoroVoice}
                                            disabled={isSpeaking}
                                        />
                                    )}
                                    <DownloadRows ids={[downloadId]} />
                                </>
                            ) : (
                                <>
                                    <LanguageSelector
                                        value={language}
                                        onChange={handleLanguageChange}
                                        disabled={isSpeaking}
                                    />
                                    <VoiceSelector
                                        voices={voices}
                                        selectedVoice={selectedVoice}
                                        onChange={setSelectedVoice}
                                        language={language}
                                        disabled={isSpeaking}
                                    />
                                </>
                            )}
                        </div>

                        <div className="p-5">
                            {engine === 'voxcpm2' ? (
                                <p className="text-sm text-gray-600">
                                    This engine has no speed or pitch control. The speech is made at its own pace.
                                </p>
                            ) : (
                                <SpeechSettings
                                    rate={rate}
                                    pitch={pitch}
                                    onRateChange={setRate}
                                    onPitchChange={natural ? undefined : setPitch}
                                    disabled={natural ? isSpeaking : isSpeaking && !isPaused}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
