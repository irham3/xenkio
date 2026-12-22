'use client';

import { Trash, CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { NumberField } from '@/features/box-shadow/components/css-fields';
import { rankById } from '@/features/gradient-generator/lib/positions';
import { AnimationKeyframe } from '../types';

interface KeyframeActions {
    onToggle: (id: string) => void;
    onOffsetChange: (id: string, offset: number) => void;
    onRemove: (id: string) => void;
    onAddProperty: (keyframeId: string) => void;
    onRemoveProperty: (keyframeId: string, propId: string) => void;
    onUpdateProperty: (keyframeId: string, propId: string, field: 'property' | 'value', val: string) => void;
}

interface KeyframeRowProps extends KeyframeActions {
    kf: AnimationKeyframe;
    order: number | undefined;
    expanded: boolean;
    isLocked: boolean;
    propertyListId: string;
}

function KeyframeRow({
    kf,
    order,
    expanded,
    isLocked,
    propertyListId,
    onToggle,
    onOffsetChange,
    onRemove,
    onAddProperty,
    onRemoveProperty,
    onUpdateProperty,
}: KeyframeRowProps): React.ReactElement {
    return (
        <div style={{ order }} className="shrink-0 border-t border-dashed border-gray-300 py-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <button
                    type="button"
                    onClick={() => onToggle(kf.id)}
                    aria-expanded={expanded}
                    className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                >
                    {expanded ? (
                        <CaretUp className="size-4 shrink-0 text-gray-600" weight="bold" />
                    ) : (
                        <CaretDown className="size-4 shrink-0 text-gray-600" weight="bold" />
                    )}
                    <span className="min-w-12 font-semibold text-ink">{kf.offset}%</span>
                    <span className="truncate text-gray-600">
                        {kf.properties
                            .filter((p) => p.property)
                            .map((p) => p.property)
                            .join(', ') || 'no properties'}
                    </span>
                </button>
                <NumberField
                    value={kf.offset}
                    onChange={(value) => onOffsetChange(kf.id, Math.round(value))}
                    min={0}
                    max={100}
                    aria-label="Keyframe position in percent"
                    className="w-20 text-center text-[0.9375rem]"
                />
                {!isLocked && (
                    <button
                        type="button"
                        onClick={() => onRemove(kf.id)}
                        aria-label={`Remove ${kf.offset}% keyframe`}
                        className="link-action"
                    >
                        Remove
                    </button>
                )}
            </div>

            {expanded && (
                <div className="space-y-2 pt-2 sm:pl-7">
                    {kf.properties.map((prop) => (
                        <div key={prop.id} className="flex flex-wrap items-center gap-2">
                            <input
                                list={propertyListId}
                                aria-label="CSS property"
                                spellCheck={false}
                                value={prop.property}
                                onChange={(e) => onUpdateProperty(kf.id, prop.id, 'property', e.target.value)}
                                placeholder="property"
                                className="field max-w-56 flex-1 basis-36 font-mono text-[0.9375rem]"
                            />
                            <input
                                value={prop.value}
                                onChange={(e) => onUpdateProperty(kf.id, prop.id, 'value', e.target.value)}
                                placeholder="value"
                                aria-label={`Value for ${prop.property || 'property'}`}
                                spellCheck={false}
                                className="field max-w-80 flex-1 basis-40 font-mono text-[0.9375rem]"
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveProperty(kf.id, prop.id)}
                                aria-label={`Remove ${prop.property || 'empty property'}`}
                                className="flex size-11 cursor-pointer items-center justify-center text-gray-600 hover:text-error-600"
                            >
                                <Trash className="size-4" weight="bold" />
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={() => onAddProperty(kf.id)} className="link-action">
                        Add property
                    </button>
                </div>
            )}
        </div>
    );
}

interface KeyframesEditorProps extends KeyframeActions {
    keyframes: AnimationKeyframe[];
    expandedKeyframes: Set<string>;
    propertyListId: string;
    onAdd: () => void;
}

export function KeyframesEditor({
    keyframes,
    expandedKeyframes,
    onAdd,
    ...rowProps
}: KeyframesEditorProps): React.ReactElement {
    const keyframeRanks = rankById(keyframes, (kf) => kf.offset);

    return (
        <section>
            <h2 className="text-lg font-semibold text-ink">
                Keyframes <span className="font-normal text-gray-600">({keyframes.length})</span>
            </h2>
            <div className="mt-2 flex flex-col">
                {keyframes.map((kf) => (
                    <KeyframeRow
                        key={kf.id}
                        kf={kf}
                        order={keyframeRanks.get(kf.id)}
                        expanded={expandedKeyframes.has(kf.id)}
                        isLocked={keyframes.length <= 2}
                        {...rowProps}
                    />
                ))}
            </div>
            <button type="button" onClick={onAdd} className="btn-secondary mt-2">
                Add keyframe
            </button>
        </section>
    );
}
