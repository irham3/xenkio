'use client';

import { InvoiceData, InvoiceSettings, InvoiceColors, TEMPLATE_OPTIONS, COLOR_PRESETS } from '../types';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Section, ColorPicker } from './form-fields';

interface TemplateSectionProps {
    invoiceData: InvoiceData;
    updateSettings: (updates: Partial<InvoiceSettings>) => void;
    updateCustomColors: (updates: Partial<InvoiceColors>) => void;
}

export function TemplateSection({ invoiceData, updateSettings, updateCustomColors }: TemplateSectionProps) {
    return (
        <Section title="Template">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {TEMPLATE_OPTIONS.map((template) => (
                    <button
                        key={template.value}
                        type="button"
                        aria-pressed={
                            invoiceData.settings.template === template.value && !invoiceData.settings.useCustomColors
                        }
                        onClick={() => updateSettings({ template: template.value, useCustomColors: false })}
                        className="cursor-pointer text-left"
                    >
                        {/* Mini Preview */}
                        <div
                            className={cn(
                                'flex h-14 w-full overflow-hidden shadow-[0_4px_10px_var(--color-shade)]',
                                invoiceData.settings.template === template.value &&
                                    !invoiceData.settings.useCustomColors &&
                                    'outline-2 outline-offset-2 outline-ink',
                            )}
                            style={{
                                background:
                                    template.preview.headerStyle === 'gradient'
                                        ? `linear-gradient(135deg, ${template.colors.primary}, ${template.colors.accent})`
                                        : template.colors.background,
                            }}
                        >
                            {template.preview.accentPosition === 'left' && (
                                <div className="w-1.5 h-full" style={{ backgroundColor: template.colors.primary }} />
                            )}
                            <div className="flex-1 p-2">
                                {template.preview.accentPosition === 'top' &&
                                    template.preview.headerStyle !== 'gradient' && (
                                        <div
                                            className="h-1 w-full rounded mb-1"
                                            style={{ backgroundColor: template.colors.primary }}
                                        />
                                    )}
                                {template.preview.headerStyle === 'full' && (
                                    <div
                                        className="h-4 w-full rounded-sm mb-1"
                                        style={{ backgroundColor: template.colors.primary }}
                                    />
                                )}
                                <div className="space-y-0.5">
                                    <div
                                        className="h-0.5 w-8 rounded"
                                        style={{ backgroundColor: template.colors.primary, opacity: 0.6 }}
                                    />
                                    <div className="h-0.5 w-6 rounded bg-gray-300" />
                                </div>
                            </div>
                        </div>
                        <p
                            className={cn(
                                'mt-2 leading-tight text-[0.9375rem] text-ink',
                                invoiceData.settings.template === template.value &&
                                    !invoiceData.settings.useCustomColors &&
                                    'font-semibold',
                            )}
                        >
                            {template.label}
                        </p>
                    </button>
                ))}
            </div>

            {/* Custom colors Section */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <p className="text-ink">Custom colors</p>
                    </div>
                    <Switch
                        aria-label="Use custom colors"
                        checked={invoiceData.settings.useCustomColors}
                        onCheckedChange={(checked) => updateSettings({ useCustomColors: checked })}
                    />
                </div>

                {invoiceData.settings.useCustomColors && (
                    <>
                        {/* Color Presets */}
                        <div className="mb-4">
                            <p className="mb-1 text-gray-600">Quick presets</p>
                            <div className="flex flex-wrap gap-2">
                                {COLOR_PRESETS.map((preset) => (
                                    <button
                                        key={preset.name}
                                        onClick={() =>
                                            updateCustomColors({
                                                primary: preset.primary,
                                                secondary: preset.secondary,
                                            })
                                        }
                                        className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full"
                                        title={preset.name}
                                        aria-label={`${preset.name} preset`}
                                    >
                                        <div
                                            className="size-8 rounded-full border border-gray-300"
                                            style={{
                                                background: `linear-gradient(135deg, ${preset.primary} 50%, ${preset.secondary} 50%)`,
                                            }}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Manual Color Pickers */}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <ColorPicker
                                value={invoiceData.settings.customColors.primary}
                                onChange={(color) => updateCustomColors({ primary: color })}
                                label="Primary"
                            />
                            <ColorPicker
                                value={invoiceData.settings.customColors.secondary}
                                onChange={(color) => updateCustomColors({ secondary: color })}
                                label="Secondary"
                            />
                            <ColorPicker
                                value={invoiceData.settings.customColors.accent}
                                onChange={(color) => updateCustomColors({ accent: color })}
                                label="Accent"
                            />
                            <ColorPicker
                                value={invoiceData.settings.customColors.text}
                                onChange={(color) => updateCustomColors({ text: color })}
                                label="Text"
                            />
                        </div>
                    </>
                )}
            </div>
        </Section>
    );
}
