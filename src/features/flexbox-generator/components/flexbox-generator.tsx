'use client';

import { useState, useCallback, useId, useMemo } from 'react';
import { Choices } from '@/components/tools/spread';
import { CssSheet, Group, PresetRow, SliderRow } from '@/features/box-shadow/components/css-sheet';
import { cn } from '@/lib/utils';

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
        name: 'Space between',
        container: { ...DEFAULT_CONTAINER, justifyContent: 'space-between', alignItems: 'center' },
        itemCount: 3,
    },
    {
        name: 'Column Stack',
        container: { ...DEFAULT_CONTAINER, flexDirection: 'column', alignItems: 'stretch', gap: 12 },
        itemCount: 3,
    },
    {
        name: 'Wrap grid',
        container: { ...DEFAULT_CONTAINER, flexWrap: 'wrap', gap: 12 },
        itemCount: 6,
    },
    {
        name: 'Navbar',
        container: { ...DEFAULT_CONTAINER, justifyContent: 'space-between', alignItems: 'center' },
        itemCount: 3,
    },
    {
        name: 'Holy grail',
        container: { ...DEFAULT_CONTAINER, flexWrap: 'wrap', gap: 0 },
        itemCount: 5,
    },
    {
        name: 'Sidebar layout',
        container: { ...DEFAULT_CONTAINER, alignItems: 'stretch', gap: 0 },
        itemCount: 2,
    },
    {
        name: 'Equal width',
        container: { ...DEFAULT_CONTAINER, gap: 12 },
        itemCount: 3,
    },
];

const ITEM_COLORS = ['bg-[#ffe08a]', 'bg-[#bfe0f5]', 'bg-[#ffc9b5]', 'bg-[#cdeac0]'];

const BASIS_OPTIONS = ['auto', '0', '50px', '100px', '150px', '25%', '33%', '50%'].map((value) => ({
    value,
    label: value,
}));

const DIRECTION_OPTIONS: { value: FlexDirection; label: string }[] = [
    { value: 'row', label: 'Row' },
    { value: 'row-reverse', label: 'Row reverse' },
    { value: 'column', label: 'Column' },
    { value: 'column-reverse', label: 'Column reverse' },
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

const DEFAULT_ITEMS: FlexItem[] = [createItem(), createItem(), createItem()];

export function FlexboxGenerator() {
    const [container, setContainer] = useState<FlexContainerConfig>(DEFAULT_CONTAINER);
    const [items, setItems] = useState<FlexItem[]>(DEFAULT_ITEMS);
    const [selectedItem, setSelectedItem] = useState<string | null>(null);
    const groupName = useId();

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
            if (preset.name === 'Equal width') {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Holy grail' && i === 0) {
                newItems.push(createItem({ flexBasis: '100%' }));
            } else if (preset.name === 'Holy grail' && i === 4) {
                newItems.push(createItem({ flexBasis: '100%' }));
            } else if (preset.name === 'Holy grail' && (i === 1 || i === 3)) {
                newItems.push(createItem({ flexBasis: '100px' }));
            } else if (preset.name === 'Holy grail' && i === 2) {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Sidebar layout' && i === 0) {
                newItems.push(createItem({ flexBasis: '200px' }));
            } else if (preset.name === 'Sidebar layout' && i === 1) {
                newItems.push(createItem({ flexGrow: 1 }));
            } else if (preset.name === 'Wrap grid') {
                newItems.push(createItem({ flexBasis: '30%' }));
            } else {
                newItems.push(createItem());
            }
        }
        setItems(newItems);
        setSelectedItem(null);
    }, []);

    const selectedItemData = items.find((item) => item.id === selectedItem);

    const choose = <T extends string>(
        legend: string,
        options: readonly { value: T; label: string }[],
        value: T,
        onChange: (value: T) => void,
    ) => (
        <Choices
            legend={legend}
            showLegend
            name={`${groupName}${legend}`}
            value={value}
            options={options}
            onChange={onChange}
        />
    );

    return (
        <CssSheet
            code={fullCss}
            stageClassName="paper-grid"
            preview={
                <div
                    className="theme-fixed w-full overflow-auto rounded-xl border-2 border-[#0a1a2a] bg-white p-4 text-[#0a1a2a]"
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
                            type="button"
                            onClick={() => setSelectedItem(item.id === selectedItem ? null : item.id)}
                            aria-label={`Item ${index + 1}`}
                            aria-pressed={item.id === selectedItem}
                            className={cn(
                                'flex min-h-16 min-w-16 cursor-pointer items-center justify-center rounded-md px-4 py-3 text-xl font-semibold',
                                ITEM_COLORS[index % ITEM_COLORS.length],
                                item.id === selectedItem && 'outline-3 outline-offset-2 outline-[#0a1a2a]',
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
            }
            extra={
                <Group title="Presets">
                    <PresetRow
                        names={PRESET_LAYOUTS.map((preset) => preset.name)}
                        onPick={(index) => applyPreset(PRESET_LAYOUTS[index])}
                    />
                </Group>
            }
        >
            {choose('Direction', DIRECTION_OPTIONS, container.flexDirection, (v) =>
                updateContainer('flexDirection', v),
            )}
            {choose('Wrap', WRAP_OPTIONS, container.flexWrap, (v) => updateContainer('flexWrap', v))}
            {choose('Justify content', JUSTIFY_OPTIONS, container.justifyContent, (v) =>
                updateContainer('justifyContent', v),
            )}
            {choose('Align items', ALIGN_ITEMS_OPTIONS, container.alignItems, (v) => updateContainer('alignItems', v))}
            {container.flexWrap !== 'nowrap' &&
                choose('Align content', ALIGN_CONTENT_OPTIONS, container.alignContent, (v) =>
                    updateContainer('alignContent', v),
                )}

            <SliderRow
                label="Gap"
                shown={`${container.gap}px`}
                value={container.gap}
                min={0}
                max={48}
                onChange={(gap) => updateContainer('gap', gap)}
            />

            <section className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                <h2 className="text-lg font-semibold text-ink">Items ({items.length})</h2>
                <ul>
                    {items.map((item, index) => (
                        <li key={item.id} className="flex items-center justify-between gap-4">
                            <button
                                type="button"
                                onClick={() => setSelectedItem(item.id === selectedItem ? null : item.id)}
                                aria-pressed={item.id === selectedItem}
                                className={cn(
                                    'min-h-11 flex-1 cursor-pointer text-left text-ink',
                                    item.id === selectedItem && 'font-semibold underline underline-offset-4',
                                )}
                            >
                                Item {index + 1}
                                {buildItemCss(item) && <span className="text-gray-600"> (customized)</span>}
                            </button>
                            {items.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => removeItem(item.id)}
                                    aria-label={`Remove item ${index + 1}`}
                                    className="link-action"
                                >
                                    Remove
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <button type="button" onClick={addItem} className="btn-secondary">
                        Add item
                    </button>
                    <button type="button" onClick={handleRandom} className="link-action">
                        Random
                    </button>
                </div>
                {!selectedItemData && <p className="text-gray-600">Select an item to set how it grows and aligns</p>}
            </section>

            {selectedItemData && (
                <section className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                    <h2 className="text-lg font-semibold text-ink">
                        Item {items.findIndex((i) => i.id === selectedItem) + 1} properties
                    </h2>
                    {(
                        [
                            ['Grow', 'Flex grow', 'flexGrow', 0, 5],
                            ['Shrink', 'Flex shrink', 'flexShrink', 0, 5],
                            ['Order', 'Order', 'order', -5, 5],
                        ] as const
                    ).map(([label, aria, key, min, max]) => (
                        <SliderRow
                            key={key}
                            label={label}
                            aria-label={aria}
                            shown={selectedItemData[key]}
                            value={selectedItemData[key]}
                            min={min}
                            max={max}
                            onChange={(value) => updateItem(selectedItemData.id, { [key]: value })}
                        />
                    ))}
                    {choose('Basis', BASIS_OPTIONS, selectedItemData.flexBasis, (flexBasis) =>
                        updateItem(selectedItemData.id, { flexBasis }),
                    )}
                    {choose('Align self', ALIGN_SELF_OPTIONS, selectedItemData.alignSelf, (alignSelf) =>
                        updateItem(selectedItemData.id, { alignSelf }),
                    )}
                </section>
            )}
        </CssSheet>
    );
}
