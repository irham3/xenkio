'use client';

import { useMemo, useId } from 'react';
import { CssSheet, Group, PresetRow } from '@/features/box-shadow/components/css-sheet';
import { buildKeyframesRule, safeAnimationName } from '../lib/css';
import { COMMON_PROPERTIES, PRESET_ANIMATIONS } from '../constants';
import { generateCSS } from '../lib/animation';
import { useAnimationConfig } from '../hooks/use-animation-config';
import { usePreviewPlayback } from '../hooks/use-preview-playback';
import { AnimationSettings } from './animation-settings';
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
    const outputName = safeAnimationName(config.name);

    return (
        <>
            <style>{buildKeyframesRule(previewName, config.keyframes)}</style>
            <datalist id={propertyListId}>
                {COMMON_PROPERTIES.map((p) => (
                    <option key={p} value={p} />
                ))}
            </datalist>
            <CssSheet
                code={generatedCSS}
                stageClassName="paper-grid"
                preview={
                    <LivePreview
                        config={config}
                        previewName={previewName}
                        isPlaying={isPlaying}
                        animKey={animKey}
                        togglePlay={togglePlay}
                        handleRestart={handleRestart}
                    />
                }
                extra={
                    <>
                        <Group title="Preset animations">
                            <PresetRow
                                names={PRESET_ANIMATIONS.map((preset) => preset.name)}
                                onPick={(index) => loadPreset(PRESET_ANIMATIONS[index])}
                            />
                        </Group>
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
                    </>
                }
            >
                <AnimationSettings config={config} outputName={outputName} updateConfig={updateConfig} />
            </CssSheet>
        </>
    );
}
