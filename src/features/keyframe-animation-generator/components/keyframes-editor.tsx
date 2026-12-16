'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash, CaretDown, CaretUp } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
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
        <div style={{ order }} className="shrink-0 border border-gray-200 rounded-md overflow-hidden">
            {/* Keyframe Header */}
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
                <button
                    onClick={() => onToggle(kf.id)}
                    aria-expanded={expanded}
                    className="flex items-center gap-1 flex-1 min-w-0"
                >
                    {expanded ? (
                        <CaretUp className="w-3 h-3 text-gray-600 flex-shrink-0" weight="bold" />
                    ) : (
                        <CaretDown className="w-3 h-3 text-gray-600 flex-shrink-0" weight="bold" />
                    )}
                    <span className="text-xs font-semibold text-gray-700 min-w-[32px]">{kf.offset}%</span>
                    <span className="text-xs text-gray-600 truncate">
                        {kf.properties
                            .filter((p) => p.property)
                            .map((p) => p.property)
                            .join(', ') || 'no properties'}
                    </span>
                </button>
                <div className="flex items-center gap-1 flex-shrink-0">
                    <NumberField
                        value={kf.offset}
                        onChange={(value) => onOffsetChange(kf.id, Math.round(value))}
                        min={0}
                        max={100}
                        aria-label="Keyframe position in percent"
                        className="w-14 h-6 text-xs text-center px-1 py-0"
                    />
                    <button
                        onClick={() => onRemove(kf.id)}
                        disabled={isLocked}
                        aria-label={`Remove ${kf.offset}% keyframe`}
                        className={cn(
                            'p-1 rounded transition-colors',
                            isLocked
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-gray-600 hover:text-error-600 hover:bg-error-50',
                        )}
                    >
                        <Trash className="w-3 h-3" weight="bold" />
                    </button>
                </div>
            </div>

            {/* Keyframe Properties */}
            {expanded && (
                <div className="p-3 space-y-2">
                    {kf.properties.map((prop) => (
                        <div key={prop.id} className="flex items-center gap-2">
                            <div className="relative flex-1 min-w-0">
                                <Input
                                    list={propertyListId}
                                    aria-label="CSS property"
                                    spellCheck={false}
                                    value={prop.property}
                                    onChange={(e) => onUpdateProperty(kf.id, prop.id, 'property', e.target.value)}
                                    placeholder="property"
                                    className="h-7 text-xs"
                                />
                            </div>
                            <Input
                                value={prop.value}
                                onChange={(e) => onUpdateProperty(kf.id, prop.id, 'value', e.target.value)}
                                placeholder="value"
                                aria-label={`Value for ${prop.property || 'property'}`}
                                spellCheck={false}
                                className="h-7 text-xs flex-1 min-w-0"
                            />
                            <button
                                onClick={() => onRemoveProperty(kf.id, prop.id)}
                                aria-label={`Remove ${prop.property || 'empty property'}`}
                                className="text-gray-600 hover:text-error-600 hover:bg-error-50 p-1 rounded transition-colors flex-shrink-0"
                            >
                                <Trash className="w-3 h-3" weight="bold" />
                            </button>
                        </div>
                    ))}
                    <Button
                        variant="ghost"
                        onClick={() => onAddProperty(kf.id)}
                        className="h-6 text-xs text-gray-600 gap-1 px-2"
                    >
                        <Plus className="w-3 h-3" weight="bold" />
                        Add property
                    </Button>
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
        <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-700">
                    Keyframes <span className="text-gray-600 font-normal">({keyframes.length})</span>
                </h2>
                <Button variant="outline" onClick={onAdd} className="h-11 text-xs gap-1">
                    <Plus className="w-3 h-3" weight="bold" />
                    Add keyframe
                </Button>
            </div>

            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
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
        </div>
    );
}
