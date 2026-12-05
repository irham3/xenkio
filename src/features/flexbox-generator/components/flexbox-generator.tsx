'use client';

import { Fragment, useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Copy, Check, Plus, Trash, Shuffle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type FlexDirection = 'row' | 'row-reverse' | 'column' | 'column-reverse';
type FlexWrap = 'nowrap' | 'wrap' | 'wrap-reverse';
type JustifyContent = 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
type AlignItems = 'stretch' | 'flex-start' | 'flex-end' | 'center' | 'baseline';
type AlignContent =
    'stretch' | 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';

interface FlexItem {
    id: string;
    order: number;
    flexGrow: number;
    flexShrink: number;
    flexBasis: string;
    alignSelf: 'auto' | 'flex-start' | 'flex-end' | 'center' | 'baseline' | 'stretch';
}

interface FlexContainerConfig {
    flexDirection: FlexDirection;
    flexWrap: FlexWrap;
    justifyContent: JustifyContent;
    alignItems: AlignItems;
    alignContent: AlignContent;
    gap: number;
}

interface PresetLayout {
    name: string;
    container: FlexContainerConfig;
    itemCount: number;
}

function createId(): string {
    return Math.random().toString(36).substring(2, 9);
}

function createItem(overrides?: Partial<Omit<FlexItem, 'id'>>): FlexItem {
    return {
        id: createId(),
        order: 0,
        flexGrow: 0,
        flexShrink: 1,
        flexBasis: 'auto',
        alignSelf: 'auto',
        ...overrides,
    };
}

const DEFAULT_CONTAINER: FlexContainerConfig = {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    alignContent: 'stretch',
    gap: 8,
};

const PRESET_LAYOUTS: PresetLayout[] = [
    {
        name: 'Centered',
        container: { ...DEFAULT_CONTAINER, justifyContent: 'center', alignItems: 'center' },
        itemCount: 1,
    },
    {
        name: 'Space Between',
        container: { ...DEFAULT_CONTAINER, justifyContent: 'space-between', alignItems: 'center' },
        itemCount: 3,
    },
    {
        name: 'Column Stack',
        container: { ...DEFAULT_CONTAINER, flexDirection: 'column', alignItems: 'stretch', gap: 12 },
        itemCount: 3,
    },
    {
        name: 'Wrap Grid',
        container: { ...DEFAULT_CONTAINER, flexWrap: 'wrap', gap: 12 },
        itemCount: 6,
    },
    {
        name: 'Navbar',
        container: { ...DEFAULT_CONTAINER, justifyContent: 'space-between', alignItems: 'center' },
        itemCount: 3,
    },
    {
        name: 'Holy Grail',
        container: { ...DEFAULT_CONTAINER, flexWrap: 'wrap', gap: 0 },
        itemCount: 5,
    },
    {
        name: 'Sidebar Layout',
        container: { ...DEFAULT_CONTAINER, alignItems: 'stretch', gap: 0 },
        itemCount: 2,
    },
    {
        name: 'Equal Width',
        container: { ...DEFAULT_CONTAINER, gap: 12 },
        itemCount: 3,
    },
];

const ITEM_COLORS = [
    'bg-primary-100 border-primary-300',
    'bg-gray-100 border-gray-300',
    'bg-primary-200 border-primary-400',
    'bg-gray-200 border-gray-400',
    'bg-primary-50 border-primary-200',
    'bg-gray-50 border-gray-300',
];

const DIRECTION_OPTIONS: { value: FlexDirection; label: string }[] = [
    { value: 'row', label: 'Row' },
    { value: 'row-reverse', label: 'Row reverse' },
    { value: 'column', label: 'Column' },
    { value: 'column-reverse', label: 'Col reverse' },
];

const WRAP_OPTIONS: { value: FlexWrap; label: string }[] = [
    { value: 'nowrap', label: 'No wrap' },
    { value: 'wrap', label: 'Wrap' },
    { value: 'wrap-reverse', label: 'Wrap reverse' },
];

const JUSTIFY_OPTIONS: { value: JustifyContent; label: string }[] = [
    { value: 'flex-start', label: 'Start' },
    { value: 'flex-end', label: 'End' },
    { value: 'center', label: 'Center' },
    { value: 'space-between', label: 'Between' },
    { value: 'space-around', label: 'Around' },
    { value: 'space-evenly', label: 'Evenly' },
];

const ALIGN_ITEMS_OPTIONS: { value: AlignItems; label: string }[] = [
    { value: 'stretch', label: 'Stretch' },
    { value: 'flex-start', label: 'Start' },
    { value: 'flex-end', label: 'End' },
    { value: 'center', label: 'Center' },
    { value: 'baseline', label: 'Baseline' },
];

const ALIGN_CONTENT_OPTIONS: { value: AlignContent; label: string }[] = [
    { value: 'stretch', label: 'Stretch' },
    { value: 'flex-start', label: 'Start' },
    { value: 'flex-end', label: 'End' },
    { value: 'center', label: 'Center' },
    { value: 'space-between', label: 'Between' },
    { value: 'space-around', label: 'Around' },
    { value: 'space-evenly', label: 'Evenly' },
];

const ALIGN_SELF_OPTIONS: { value: FlexItem['alignSelf']; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'flex-start', label: 'Start' },
    { value: 'flex-end', label: 'End' },
    { value: 'center', label: 'Center' },
    { value: 'baseline', label: 'Baseline' },
    { value: 'stretch', label: 'Stretch' },
];

function buildItemCss(item: FlexItem): string {
    const lines: string[] = [];
    if (item.order !== 0) lines.push(`order: ${item.order};`);
    if (item.flexGrow !== 0) lines.push(`flex-grow: ${item.flexGrow};`);
    if (item.flexShrink !== 1) lines.push(`flex-shrink: ${item.flexShrink};`);
    if (item.flexBasis !== 'auto') lines.push(`flex-basis: ${item.flexBasis};`);
    if (item.alignSelf !== 'auto') lines.push(`align-self: ${item.alignSelf};`);
    return lines.join('\n');
}

function buildRule(selector: string, declarations: string): string {
    return `${selector} {\n  ${declarations.split('\n').join('\n  ')}\n}`;
}

function buildFullCss(config: FlexContainerConfig, items: FlexItem[]): string {
    const container = [
        'display: flex;',
        `flex-direction: ${config.flexDirection};`,
        `flex-wrap: ${config.flexWrap};`,
        `justify-content: ${config.justifyContent};`,
        `align-items: ${config.alignItems};`,
    ];
    if (config.flexWrap !== 'nowrap') container.push(`align-content: ${config.alignContent};`);
    if (config.gap > 0) container.push(`gap: ${config.gap}px;`);

    const rules = [buildRule('.container', container.join('\n'))];
    items.forEach((item, index) => {
        const itemCss = buildItemCss(item);
        if (itemCss) rules.push(buildRule(`.item-${index + 1}`, itemCss));
    });
    return rules.join('\n\n');
}

function CssLine({ line }: { line: string }) {
    if (line.endsWith('{')) {
        return (
            <>
                <span className="text-primary-200">{line.slice(0, -2)}</span>
                <span className="text-gray-600">{' {'}</span>
            </>
        );
    }
    const colon = line.indexOf(':');
    if (colon === -1) return <span className="text-gray-600">{line}</span>;
    return (
        <>
            <span className="text-primary-400">{line.slice(0, colon)}</span>
            <span className="text-gray-600">: </span>
            <span className="text-success-600">{line.slice(colon + 2, -1)}</span>
            <span className="text-gray-600">;</span>
        </>
    );
}

const DEFAULT_ITEMS: FlexItem[] = [createItem(), createItem(), createItem()];

function OptionButtons<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
            {options.map((opt) => (
                <button
                    key={opt.value}
                    onClick={() => onChange(opt.value)}
                    aria-pressed={value === opt.value}
                    className={cn(
                        'min-h-11 px-3 text-xs rounded-full border transition-colors font-medium',
                        value === opt.value
                            ? 'bg-solid text-white border-ink'
                            : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                    )}
                >
                    {opt.label}
                </button>
            ))}
        </div>
    );
}

export function FlexboxGenerator() {
    const [container, setContainer] = useState<FlexContainerConfig>(DEFAULT_CONTAINER);
    const [items, setItems] = useState<FlexItem[]>(DEFAULT_ITEMS);
    const [selectedItem, setSelectedItem] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const fullCss = useMemo(() => buildFullCss(container, items), [container, items]);

    const updateContainer = useCallback(
        <K extends keyof FlexContainerConfig>(key: K, value: FlexContainerConfig[K]): void => {
            setContainer((prev) => ({ ...prev, [key]: value }));
        },
        [],
    );

    const updateItem = useCallback((id: string, updates: Partial<Omit<FlexItem, 'id'>>): void => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
    }, []);

    const addItem = useCallback((): void => {
        setItems((prev) => [...prev, createItem()]);
    }, []);

    const removeItem = useCallback((id: string): void => {
        setItems((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((item) => item.id !== id);
        });
        setSelectedItem((prev) => (prev === id ? null : prev));
    }, []);

    const handleCopy = useCallback(async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(fullCss);
            setCopied(true);
            toast.success('CSS copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy CSS');
        }
    }, [fullCss]);

    const handleRandom = useCallback((): void => {
        const directions: FlexDirection[] = ['row', 'row-reverse', 'column', 'column-reverse'];
        const wraps: FlexWrap[] = ['nowrap', 'wrap', 'wrap-reverse'];
        const justifies: JustifyContent[] = [
            'flex-start',
            'flex-end',
            'center',
            'space-between',
            'space-around',
            'space-evenly',
        ];
        const aligns: AlignItems[] = ['stretch', 'flex-start', 'flex-end', 'center', 'baseline'];

        setContainer({
            flexDirection: directions[Math.floor(Math.random() * directions.length)],
            flexWrap: wraps[Math.floor(Math.random() * wraps.length)],
            justifyContent: justifies[Math.floor(Math.random() * justifies.length)],
            alignItems: aligns[Math.floor(Math.random() * aligns.length)],
            alignContent: 'stretch',
            gap: Math.round(Math.random() * 24),
        });

        const numItems = 2 + Math.floor(Math.random() * 5);
        const newItems: FlexItem[] = [];
        for (let i = 0; i < numItems; i++) {
            newItems.push(
                createItem({
                    flexGrow: Math.random() > 0.5 ? Math.floor(Math.random() * 3) : 0,
                }),
            );
        }
        setItems(newItems);
        setSelectedItem(null);
    }, []);

    const applyPreset = useCallback((preset: PresetLayout): void => {
        setContainer({ ...preset.container });
        const newItems: FlexItem[] = [];
        for (let i = 0; i < preset.itemCount; i++) {
            if (preset.name === 'Equal Width') {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Holy Grail' && i === 0) {
                newItems.push(createItem({ flexBasis: '100%' }));
            } else if (preset.name === 'Holy Grail' && i === 4) {
                newItems.push(createItem({ flexBasis: '100%' }));
            } else if (preset.name === 'Holy Grail' && (i === 1 || i === 3)) {
                newItems.push(createItem({ flexBasis: '100px' }));
            } else if (preset.name === 'Holy Grail' && i === 2) {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Sidebar Layout' && i === 0) {
                newItems.push(createItem({ flexBasis: '200px' }));
            } else if (preset.name === 'Sidebar Layout' && i === 1) {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Wrap Grid') {
                newItems.push(createItem({ flexBasis: '30%' }));
            } else {
                newItems.push(createItem());
            }
        }
        setItems(newItems);
        setSelectedItem(null);
    }, []);

    const selectedItemData = items.find((item) => item.id === selectedItem);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Preview */}
                <div className="w-full rounded-t-2xl bg-gray-100 p-6" style={{ minHeight: '280px' }}>
                    <div
                        className="w-full overflow-auto border-2 border-dashed border-gray-300 rounded-xl p-4 min-h-55"
                        style={{
                            display: 'flex',
                            flexDirection: container.flexDirection,
                            flexWrap: container.flexWrap,
                            justifyContent: container.justifyContent,
                            alignItems: container.alignItems,
                            alignContent: container.alignContent,
                            gap: `${container.gap}px`,
                        }}
                    >
                        {items.map((item, index) => (
                            <button
                                key={item.id}
                                onClick={() => setSelectedItem(item.id === selectedItem ? null : item.id)}
                                aria-label={`Item ${index + 1}`}
                                aria-pressed={item.id === selectedItem}
                                className={cn(
                                    'rounded-lg border-2 transition-colors flex items-center justify-center text-sm font-semibold cursor-pointer min-w-15 min-h-15 px-4 py-3',
                                    ITEM_COLORS[index % ITEM_COLORS.length],
                                    item.id === selectedItem && 'ring-2 ring-primary ring-offset-2',
                                )}
                                style={{
                                    order: item.order,
                                    flexGrow: item.flexGrow,
                                    flexShrink: item.flexShrink,
                                    flexBasis: item.flexBasis,
                                    alignSelf: item.alignSelf,
                                }}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Container Controls */}
                    <div className="min-w-0 lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            {/* Direction */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Direction</Label>
                                <OptionButtons
                                    label="Direction"
                                    options={DIRECTION_OPTIONS}
                                    value={container.flexDirection}
                                    onChange={(v) => updateContainer('flexDirection', v)}
                                />
                            </div>

                            {/* Wrap */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Wrap</Label>
                                <OptionButtons
                                    label="Wrap"
                                    options={WRAP_OPTIONS}
                                    value={container.flexWrap}
                                    onChange={(v) => updateContainer('flexWrap', v)}
                                />
                            </div>

                            {/* Justify Content */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Justify content</Label>
                                <OptionButtons
                                    label="Justify content"
                                    options={JUSTIFY_OPTIONS}
                                    value={container.justifyContent}
                                    onChange={(v) => updateContainer('justifyContent', v)}
                                />
                            </div>

                            {/* Align Items */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold text-ink">Align items</Label>
                                <OptionButtons
                                    label="Align items"
                                    options={ALIGN_ITEMS_OPTIONS}
                                    value={container.alignItems}
                                    onChange={(v) => updateContainer('alignItems', v)}
                                />
                            </div>

                            {/* Align Content (only when wrapping) */}
                            {container.flexWrap !== 'nowrap' && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-ink">Align content</Label>
                                    <OptionButtons
                                        label="Align content"
                                        options={ALIGN_CONTENT_OPTIONS}
                                        value={container.alignContent}
                                        onChange={(v) => updateContainer('alignContent', v)}
                                    />
                                </div>
                            )}

                            {/* Gap */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">Gap</Label>
                                    <span className="text-xs text-gray-600 tabular-nums">{container.gap}px</span>
                                </div>
                                <input
                                    type="range"
                                    min={0}
                                    max={48}
                                    value={container.gap}
                                    onChange={(e) => updateContainer('gap', parseInt(e.target.value))}
                                    aria-label="Gap"
                                    className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-2 pt-2">
                                <Button variant="outline" onClick={handleRandom} className="flex-1 gap-1.5">
                                    <Shuffle className="w-4 h-4" weight="duotone" />
                                    Random
                                </Button>
                                <Button variant="outline" onClick={addItem} className="flex-1 gap-1.5">
                                    <Plus className="w-4 h-4" weight="duotone" />
                                    Add item
                                </Button>
                            </div>

                            {/* Presets */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <Label className="text-sm font-semibold text-ink">Presets</Label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {PRESET_LAYOUTS.map((preset) => (
                                        <button
                                            key={preset.name}
                                            onClick={() => applyPreset(preset)}
                                            className="px-2.5 py-2 text-xs rounded-lg border border-gray-200 hover:ring-2 hover:ring-primary hover:ring-offset-1 transition-colors bg-surface text-gray-700 font-medium text-center"
                                        >
                                            {preset.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Item Properties & CSS Output */}
                    <div className="min-w-0 lg:col-span-3 p-5 lg:p-6 bg-gray-50/50">
                        <div className="space-y-6">
                            {/* Item Properties */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">Items ({items.length})</Label>
                                </div>

                                {/* Item List */}
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {items.map((item, index) => (
                                        <div
                                            key={item.id}
                                            className={cn(
                                                'flex items-center justify-between pr-2.5 rounded-lg border transition-colors',
                                                item.id === selectedItem
                                                    ? 'bg-primary-50 border-primary-300'
                                                    : 'bg-surface border-gray-200 hover:border-gray-300',
                                            )}
                                        >
                                            <button
                                                onClick={() =>
                                                    setSelectedItem(item.id === selectedItem ? null : item.id)
                                                }
                                                aria-pressed={item.id === selectedItem}
                                                className="flex-1 p-2.5 text-left text-xs font-medium text-gray-700 cursor-pointer rounded-lg"
                                            >
                                                Item {index + 1}
                                                {buildItemCss(item) && (
                                                    <span className="ml-1.5 text-gray-600">(customized)</span>
                                                )}
                                            </button>
                                            <button
                                                onClick={() => removeItem(item.id)}
                                                disabled={items.length <= 1}
                                                className={cn(
                                                    'p-1 rounded-md transition-colors',
                                                    items.length <= 1
                                                        ? 'text-gray-300 cursor-not-allowed'
                                                        : 'text-gray-600 hover:text-error-600 hover:bg-error-50',
                                                )}
                                                aria-label={`Remove item ${index + 1}`}
                                            >
                                                <Trash className="w-3.5 h-3.5" weight="duotone" />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {/* Selected Item Properties */}
                                {selectedItemData && (
                                    <div className="p-3 bg-surface rounded-lg border border-primary-200 space-y-3">
                                        <span className="text-xs font-semibold text-primary-800">
                                            Item {items.findIndex((i) => i.id === selectedItem) + 1} properties
                                        </span>

                                        {/* Flex Grow / Shrink */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs text-gray-600">Grow</span>
                                                    <span className="text-xs text-gray-600 tabular-nums">
                                                        {selectedItemData.flexGrow}
                                                    </span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={5}
                                                    value={selectedItemData.flexGrow}
                                                    onChange={(e) =>
                                                        updateItem(selectedItemData.id, {
                                                            flexGrow: parseInt(e.target.value),
                                                        })
                                                    }
                                                    aria-label="Flex grow"
                                                    className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs text-gray-600">Shrink</span>
                                                    <span className="text-xs text-gray-600 tabular-nums">
                                                        {selectedItemData.flexShrink}
                                                    </span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={5}
                                                    value={selectedItemData.flexShrink}
                                                    onChange={(e) =>
                                                        updateItem(selectedItemData.id, {
                                                            flexShrink: parseInt(e.target.value),
                                                        })
                                                    }
                                                    aria-label="Flex shrink"
                                                    className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                                />
                                            </div>
                                        </div>

                                        {/* Order */}
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs text-gray-600">Order</span>
                                                <span className="text-xs text-gray-600 tabular-nums">
                                                    {selectedItemData.order}
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min={-5}
                                                max={5}
                                                value={selectedItemData.order}
                                                onChange={(e) =>
                                                    updateItem(selectedItemData.id, { order: parseInt(e.target.value) })
                                                }
                                                aria-label="Order"
                                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-primary bg-gray-200"
                                            />
                                        </div>

                                        {/* Flex Basis */}
                                        <div className="space-y-1.5">
                                            <span className="text-xs text-gray-600">Basis</span>
                                            <div className="flex flex-wrap gap-1.5">
                                                {['auto', '0', '50px', '100px', '150px', '25%', '33%', '50%'].map(
                                                    (basis) => (
                                                        <button
                                                            key={basis}
                                                            onClick={() =>
                                                                updateItem(selectedItemData.id, { flexBasis: basis })
                                                            }
                                                            aria-pressed={selectedItemData.flexBasis === basis}
                                                            className={cn(
                                                                'min-h-11 px-3 text-xs rounded-full border transition-colors',
                                                                selectedItemData.flexBasis === basis
                                                                    ? 'bg-solid text-white border-ink'
                                                                    : 'bg-washi-deep text-gray-700 border-transparent hover:text-ink',
                                                            )}
                                                        >
                                                            {basis}
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </div>

                                        {/* Align Self */}
                                        <div className="space-y-1.5">
                                            <span className="text-xs text-gray-600">Align self</span>
                                            <OptionButtons
                                                label="Align self"
                                                options={ALIGN_SELF_OPTIONS}
                                                value={selectedItemData.alignSelf}
                                                onChange={(v) => updateItem(selectedItemData.id, { alignSelf: v })}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* CSS Output */}
                            <div className="space-y-2 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-semibold text-ink">CSS code</Label>
                                    <Button
                                        variant="outline"
                                        onClick={handleCopy}
                                        className={cn(
                                            'h-11 text-xs gap-1.5 transition-colors',
                                            copied && 'text-success-600 border-success-500 bg-success-50',
                                        )}
                                    >
                                        {copied ? (
                                            <Check className="w-3 h-3" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3 h-3" weight="duotone" />
                                        )}
                                        {copied ? 'Copied' : 'Copy CSS'}
                                    </Button>
                                </div>
                                <div className="theme-fixed bg-ink text-gray-100 rounded-lg p-4 font-mono text-sm leading-relaxed overflow-x-auto whitespace-pre">
                                    {fullCss.split('\n').map((line, i) => (
                                        <Fragment key={i}>
                                            <CssLine line={line} />
                                            {'\n'}
                                        </Fragment>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
