'use client';

import { useMemo, useId } from 'react';
import { cn } from '@/lib/utils';
import { buildKeyframesRule, safeAnimationName } from '../lib/css';
import { COMMON_PROPERTIES, PRESET_ANIMATIONS } from '../constants';
import { generateCSS } from '../lib/animation';
import { useAnimationConfig } from '../hooks/use-animation-config';
import { useCopyCss } from '../hooks/use-copy-css';
import { usePreviewPlayback } from '../hooks/use-preview-playback';
import { AnimationSettings } from './animation-settings';
import { CssOutput } from './css-output';
import { KeyframesEditor } from './keyframes-editor';
import { LivePreview } from './live-preview';

export function KeyframeAnimationGenerator(): React.ReactElement {
    const { isPlaying, animKey, handleRestart, togglePlay, replay } = usePreviewPlayback();
    const {
        config,
        expandedKeyframes,
        loadPreset,
        addKeyframe,
        removeKeyframe,
        updateKeyframeOffset,
        addProperty,
        removeProperty,
        updateProperty,
        toggleKeyframeExpand,
        updateConfig,
    } = useAnimationConfig(replay);
    const id = useId();
    const propertyListId = `${id}-properties`;
    // Private name: the preview rule is global, so a typed name could override a site animation.
    const previewName = `xk-preview-${id.replace(/[^a-z0-9]/gi, '')}`;

    const generatedCSS = useMemo(() => generateCSS(config), [config]);
    const { copied, handleCopy } = useCopyCss(generatedCSS);
    const outputName = safeAnimationName(config.name);

    return (
        <div className="space-y-6">
            <style>{buildKeyframesRule(previewName, config.keyframes)}</style>
            <datalist id={propertyListId}>
                {COMMON_PROPERTIES.map((p) => (
                    <option key={p} value={p} />
                ))}
            </datalist>

            {/* Preset Animations */}
            <div className="panel p-4">
                <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">Preset animations</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRESET_ANIMATIONS.map((preset) => (
                        <button
                            key={preset.name}
                            onClick={() => loadPreset(preset)}
                            title={preset.description}
                            className={cn(
                                'text-left px-3 py-2 rounded-md text-xs font-medium border transition-colors',
                                'border-gray-200 bg-surface text-gray-700',
                                'hover:border-gray-400 hover:bg-gray-50',
                            )}
                        >
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Left: Controls */}
                <div className="min-w-0 space-y-5">
                    <AnimationSettings config={config} outputName={outputName} updateConfig={updateConfig} />

                    <KeyframesEditor
                        keyframes={config.keyframes}
                        expandedKeyframes={expandedKeyframes}
                        propertyListId={propertyListId}
                        onAdd={addKeyframe}
                        onToggle={toggleKeyframeExpand}
                        onOffsetChange={updateKeyframeOffset}
                        onRemove={removeKeyframe}
                        onAddProperty={addProperty}
                        onRemoveProperty={removeProperty}
                        onUpdateProperty={updateProperty}
                    />
                </div>

                {/* Right: Preview & Output */}
                <div className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                    <LivePreview
                        config={config}
                        previewName={previewName}
                        isPlaying={isPlaying}
                        animKey={animKey}
                        togglePlay={togglePlay}
                        handleRestart={handleRestart}
                    />

                    <CssOutput css={generatedCSS} copied={copied} onCopy={handleCopy} />
                </div>
            </div>
        </div>
    );
}
