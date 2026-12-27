'use client';

import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DownloadRowList } from '@/components/tools/download-rows';
import { Choices } from '@/components/tools/spread';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { ClickMode, EditMode, EditTool, useBackgroundEditor } from '../hooks/use-background-editor';
import { OBJECT_MODEL_DOWNLOAD } from '../hooks/use-object-select';
import { MARK_COLOURS } from './mark-layer';

type Editor = ReturnType<typeof useBackgroundEditor>;

const TOOLS: { value: EditTool; label: string }[] = [
    { value: 'click', label: 'Click a part' },
    { value: 'brush', label: 'Brush' },
    { value: 'object', label: 'Object' },
];

const CLICK_MODES: { value: ClickMode; label: string }[] = [
    { value: 'auto', label: 'Either' },
    { value: 'restore', label: 'Bring back' },
    { value: 'erase', label: 'Remove' },
];

const BRUSH_MODES: { value: EditMode; label: string }[] = [
    { value: 'erase', label: 'Erase' },
    { value: 'restore', label: 'Restore' },
];

const CLICK_HINTS: Record<ClickMode, string> = {
    auto: 'Click a missing part to bring it back, or a part you do not want to remove its colour. Lines around it stay.',
    restore: 'Click where something is missing. The whole part comes back.',
    erase: 'Click a colour to remove it. Lines around it stay.',
};

const OBJECT_HINTS = {
    idle: 'Starting the selection model…',
    looking: 'Looking at the photo…',
    ready: 'Click an object to select it. More clicks add to it.',
    finding: 'Finding the object…',
} as const;

const parts = (count: number, one: string, many: string) => (count === 1 ? `1 ${one}` : `${count} ${many}`);

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3 border-b border-dashed border-gray-300 py-5 first:pt-0 last:border-0 last:pb-0">
            <h3 className="text-lg font-semibold text-ink">{title}</h3>
            {children}
        </section>
    );
}

function Setting({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
    return (
        <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-ink">{label}</span>
                {value && <span className="font-mono text-sm text-gray-600">{value}</span>}
            </div>
            {children}
        </div>
    );
}

function Toggle({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-ink">
            {label}
            <Switch checked={checked} onCheckedChange={onChange} />
        </label>
    );
}

/** What the check of the cut-out found, each with the button that fixes all of it. */
function Findings({ editor }: { editor: Editor }) {
    const { flaws, applyToGuide, tool } = editor;
    const still = useReducedMotion();
    const rows = flaws
        ? [
              {
                  kind: 'restore' as const,
                  count: flaws.missingCount,
                  text: parts(flaws.missingCount, 'part looks missing', 'parts look missing'),
                  action: 'Bring back',
                  mask: flaws.missing,
              },
              {
                  kind: 'erase' as const,
                  count: flaws.leftoverCount,
                  text: parts(flaws.leftoverCount, 'leftover of the background', 'leftovers of the background'),
                  action: 'Remove',
                  mask: flaws.leftover,
              },
          ].filter((row) => row.count > 0)
        : [];

    return (
        <div aria-live="polite">
            <AnimatePresence initial={false}>
                {rows.map((row) => (
                    <motion.div
                        key={row.kind}
                        initial={still ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={still ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                    >
                        <div className="flex min-h-14 items-center gap-3 py-1.5">
                            <span
                                aria-hidden
                                className="size-5 shrink-0 rounded-[3px]"
                                style={{ backgroundColor: `rgb(${MARK_COLOURS[row.kind].join(' ')})` }}
                            />
                            <span className="min-w-0 flex-1 text-ink">{row.text}</span>
                            <Button variant="outline" size="sm" onClick={() => applyToGuide(row.mask, row.kind)}>
                                {row.action}
                            </Button>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
            <p className="text-pretty text-gray-600">
                {!flaws
                    ? 'Checking the cut-out…'
                    : rows.length > 0
                      ? tool === 'click'
                          ? 'They are striped on the picture. Click one there to fix only that one.'
                          : 'Each button fixes all of them at once.'
                      : 'Nothing looks missing or left over.'}
            </p>
        </div>
    );
}

function ClickSettings({ click }: Pick<Editor, 'click'>) {
    return (
        <>
            <p className="text-pretty text-gray-600">{CLICK_HINTS[click.mode]}</p>
            <Choices
                legend="What a click does"
                name="click-mode"
                value={click.mode}
                options={CLICK_MODES}
                onChange={click.setMode}
            />
            <Setting label="How much one click takes" value={String(click.range)}>
                <Slider
                    aria-label="How much one click takes"
                    value={[click.range]}
                    onValueChange={([value]) => click.setRange(value)}
                    min={1}
                    max={100}
                />
            </Setting>
            <Toggle label="Same colour everywhere" checked={click.everywhere} onChange={click.setEverywhere} />
        </>
    );
}

function BrushSettings({ brush }: Pick<Editor, 'brush'>) {
    return (
        <>
            <Choices
                legend="What the brush does"
                name="brush-mode"
                value={brush.mode}
                options={BRUSH_MODES}
                onChange={brush.setMode}
            />
            <Setting label="Size" value={`${brush.size}`}>
                <Slider
                    aria-label="Brush size"
                    value={[brush.size]}
                    onValueChange={([value]) => brush.setSize(value)}
                    min={brush.limits[0]}
                    max={brush.limits[1]}
                    step={2}
                />
            </Setting>
            <Toggle label="Stop at edges" checked={brush.stopAtEdges} onChange={brush.setStopAtEdges} />
            <p className="text-pretty text-gray-600">
                {brush.stopAtEdges
                    ? 'Keep the middle of the brush on the part you want. It will not run over the edge.'
                    : 'Paints everything under the brush.'}
            </p>
        </>
    );
}

function ObjectSettings({ object }: Pick<Editor, 'object'>) {
    if (!object.saved)
        return (
            <>
                <p className="text-pretty text-gray-600">
                    One click selects a whole thing, such as a bag or a chair. This needs a model.
                </p>
                <DownloadRowList ids={[OBJECT_MODEL_DOWNLOAD]} compact />
            </>
        );
    return (
        <>
            <p role="status" className="text-pretty text-gray-600">
                {object.error || (object.selection ? 'What should happen to it?' : OBJECT_HINTS[object.status])}
            </p>
            {object.selection && (
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => object.apply('erase')}>
                        Remove it
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => object.apply('restore')}>
                        Bring it back
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => object.apply('only')}>
                        Keep only this
                    </Button>
                    <Button variant="ghost" size="sm" onClick={object.clearSelection}>
                        Clear
                    </Button>
                </div>
            )}
            <Toggle label="Clicks leave a part out" checked={object.leaveOut} onChange={object.setLeaveOut} />
        </>
    );
}

/** Everything that changes the cut-out itself. */
export function FixPanel({ editor }: { editor: Editor }) {
    const { tool, chooseTool, flaws, applyToGuide, linesOnly, startOver, canUndo } = editor;
    return (
        <div>
            <Section title="Found in this cut-out">
                <Findings editor={editor} />
            </Section>
            <Section title="Fix it yourself">
                <div role="group" aria-label="Tool" className="grid grid-cols-3 gap-1">
                    {TOOLS.map(({ value, label }) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={tool === value}
                            onClick={() => chooseTool(value)}
                            className={cn(
                                'min-h-11 cursor-pointer rounded-[3px] px-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary-500',
                                tool === value
                                    ? 'theme-fixed bg-marker font-semibold text-ink'
                                    : 'text-gray-700 hover:bg-washi-deep hover:text-ink',
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {tool === 'click' && <ClickSettings click={editor.click} />}
                {tool === 'brush' && <BrushSettings brush={editor.brush} />}
                {tool === 'object' && <ObjectSettings object={editor.object} />}
            </Section>
            <Section title="Whole picture">
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!flaws || flaws.hollowPixels === 0}
                        onClick={() => flaws && applyToGuide(flaws.hollow, 'restore')}
                    >
                        Fill inside the outline
                    </Button>
                    <Button variant="outline" size="sm" onClick={linesOnly}>
                        Keep only the lines
                    </Button>
                    <Button variant="ghost" size="sm" disabled={!canUndo} onClick={() => void startOver()}>
                        Start over
                    </Button>
                </div>
                <p className="text-pretty text-gray-600">
                    Keep only the lines clears every colour inside a drawing. Undo brings it back.
                </p>
            </Section>
        </div>
    );
}
