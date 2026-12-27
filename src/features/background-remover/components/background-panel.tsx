'use client';

import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { CHECKERBOARD } from '@/components/tools/compare-view';
import { cn } from '@/lib/utils';
import { GRADIENTS, SOLID_COLORS } from '../constants';
import type { useBackgroundEditor } from '../hooks/use-background-editor';

type Background = ReturnType<typeof useBackgroundEditor>['background'];

const swatch = (chosen: boolean) =>
    cn(
        'aspect-square w-full cursor-pointer rounded-[3px] border border-gray-300 outline-offset-2 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-primary-500 motion-reduce:transform-none',
        chosen && 'outline-2 outline-ink',
    );

/** What goes behind the cut-out. */
export function BackgroundPanel({ background }: { background: Background }) {
    const { type, value, select, upload } = background;
    const isChosen = (kind: Background['type'], option: string) => type === kind && value === option;
    return (
        <div className="space-y-6">
            <section className="space-y-3">
                <h3 className="text-lg font-semibold text-ink">Colour</h3>
                <div className="grid grid-cols-7 gap-2">
                    <button
                        type="button"
                        aria-label="Transparent"
                        title="Transparent"
                        aria-pressed={type === 'transparent'}
                        onClick={() => void select('transparent', '')}
                        className={swatch(type === 'transparent')}
                        style={{ ...CHECKERBOARD, backgroundSize: '12px 12px', backgroundPosition: undefined }}
                    />
                    {SOLID_COLORS.map((color) => (
                        <button
                            key={color}
                            type="button"
                            aria-label={`Background ${color}`}
                            title={color}
                            aria-pressed={isChosen('color', color)}
                            onClick={() => void select('color', color)}
                            className={swatch(isChosen('color', color))}
                            style={{ backgroundColor: color }}
                        />
                    ))}
                </div>
                <label className="flex min-h-11 items-center justify-between gap-4 text-ink">
                    Another colour
                    <input
                        type="color"
                        value={type === 'color' ? value : '#ffffff'}
                        onChange={(event) => void select('color', event.target.value)}
                        className="h-9 w-14 cursor-pointer"
                    />
                </label>
            </section>
            <section className="space-y-3">
                <h3 className="text-lg font-semibold text-ink">Gradient</h3>
                <div className="grid grid-cols-7 gap-2">
                    {GRADIENTS.map((gradient, index) => (
                        <button
                            key={gradient.id}
                            type="button"
                            aria-label={`Gradient ${index + 1}`}
                            aria-pressed={isChosen('gradient', gradient.id)}
                            onClick={() => void select('gradient', gradient.id)}
                            className={swatch(isChosen('gradient', gradient.id))}
                            style={{ background: gradient.css }}
                        />
                    ))}
                </div>
            </section>
            <section className="space-y-3">
                <h3 className="text-lg font-semibold text-ink">Your own picture</h3>
                <label className="btn-secondary w-fit cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-primary-500">
                    <input type="file" accept="image/*" className="sr-only" onChange={upload} />
                    <UploadSimple weight="bold" className="size-4" />
                    {type === 'image' ? 'Choose another' : 'Choose a picture'}
                </label>
            </section>
        </div>
    );
}
