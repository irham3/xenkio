'use client';

import {
    DownloadSimple,
    ArrowCounterClockwise,
    Globe,
    ShareNetwork,
    MagnifyingGlass,
    XLogo,
    Warning,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CopyButton } from '@/components/shared';
import { useMetaTagGenerator } from '../hooks/use-meta-tag-generator';
import { MetaTagConfig } from '../types';
import {
    PRESETS,
    ROBOTS_OPTIONS,
    OG_TYPES,
    TWITTER_CARD_TYPES,
    TWITTER_TITLE_MAX,
    TWITTER_DESCRIPTION_MAX,
    LengthStatus,
    getTitleCharCount,
    getDescriptionCharCount,
    getTitleStatusLabel,
    getDescriptionStatusLabel,
    getWarnings,
} from '../lib/meta-tag-utils';
import { CollapsibleCard, SelectField, TextAreaField, TextField } from './form-fields';
import { Previews } from './previews';

const ICON_CLASS = 'h-5 w-5 text-brand';
const toOption = (value: string) => ({ value, label: value });

function CharCounter({ count, status, label }: { count: number; status: LengthStatus; label: string }) {
    if (count === 0) return null;
    const colors = {
        good: 'text-success-700 bg-success-50',
        warning: 'text-amber-700 bg-amber-50',
        danger: 'text-red-700 bg-error-50',
    };
    return (
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-md', colors[status])}>
            {count} chars, {label}
        </span>
    );
}

function LimitCounter({ value, max }: { value: string; max: number }) {
    return (
        <span
            className={cn('text-xs tabular-nums', value.length > max ? 'text-red-700 font-semibold' : 'text-gray-600')}
        >
            {value.length}/{max}
        </span>
    );
}

export function MetaTagGenerator() {
    const { config, output, updateField, applyPreset, resetConfig, downloadFile } = useMetaTagGenerator();

    const titleInfo = getTitleCharCount(config.title);
    const descInfo = getDescriptionCharCount(config.description);
    const warnings = getWarnings(config);
    const isPlayer = config.twitterCard === 'player';
    const isApp = config.twitterCard === 'app';

    const bind = (field: keyof MetaTagConfig) => ({
        value: config[field],
        onChange: (value: string) => updateField(field, value),
    });

    return (
        <div className="w-full space-y-8">
            {/* Presets */}
            <div className="panel p-6 md:p-8">
                <h2 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">Quick presets</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPreset(preset.config)}
                            className="p-3 rounded-xl border-2 border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-colors cursor-pointer text-left group"
                        >
                            <span className="text-sm font-semibold text-ink block group-hover:text-brand transition-colors">
                                {preset.label}
                            </span>
                            <span className="text-xs text-gray-600 mt-1 block leading-snug">{preset.description}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Configuration Panel */}
                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8">
                        <h2 className="text-lg font-semibold text-ink mb-6 flex items-center gap-2">
                            <MagnifyingGlass className={ICON_CLASS} weight="duotone" />
                            Basic SEO
                        </h2>
                        <div className="space-y-5">
                            <TextField
                                label="Page title"
                                {...bind('title')}
                                placeholder="Acme Studio: Web Design in Jakarta"
                                hint="Recommended: 30 to 60 characters"
                                aside={
                                    <CharCounter
                                        count={titleInfo.count}
                                        status={titleInfo.status}
                                        label={getTitleStatusLabel(titleInfo.count)}
                                    />
                                }
                            />
                            <TextAreaField
                                label="Meta description"
                                {...bind('description')}
                                placeholder="A short description for search results"
                                hint="Recommended: 120 to 160 characters"
                                aside={
                                    <CharCounter
                                        count={descInfo.count}
                                        status={descInfo.status}
                                        label={getDescriptionStatusLabel(descInfo.count)}
                                    />
                                }
                            />
                            <TextField
                                label="Keywords"
                                {...bind('keywords')}
                                placeholder="keyword1, keyword2, keyword3"
                                hint="Optional, Google ignores the keywords tag"
                            />
                            <TextField label="Author" {...bind('author')} placeholder="Jane Doe" />
                            <TextField
                                label="Canonical URL"
                                type="url"
                                {...bind('canonical')}
                                placeholder="https://example.com/page"
                            />
                            <SelectField
                                label="Robots directive"
                                {...bind('robots')}
                                options={ROBOTS_OPTIONS.map(toOption)}
                            />
                        </div>
                    </div>

                    <CollapsibleCard
                        title="Open Graph (Facebook, LinkedIn)"
                        icon={<ShareNetwork className={ICON_CLASS} weight="duotone" />}
                        defaultOpen
                    >
                        <TextField
                            label="OG title"
                            {...bind('ogTitle')}
                            placeholder={config.title || 'Falls back to page title'}
                        />
                        <TextAreaField
                            label="OG description"
                            {...bind('ogDescription')}
                            placeholder={config.description || 'Falls back to meta description'}
                        />
                        <TextField
                            label="OG image URL"
                            type="url"
                            {...bind('ogImage')}
                            placeholder="https://example.com/og-image.jpg"
                            hint="Absolute URL, recommended 1200×630px"
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <TextField label="Image width" {...bind('ogImageWidth')} placeholder="1200" />
                            <TextField label="Image height" {...bind('ogImageHeight')} placeholder="630" />
                        </div>
                        <TextField
                            label="Image alt text"
                            {...bind('ogImageAlt')}
                            placeholder="Describe the preview image"
                        />
                        <TextField
                            label="OG URL"
                            type="url"
                            {...bind('ogUrl')}
                            placeholder={config.canonical || 'Falls back to canonical URL'}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <SelectField label="OG type" {...bind('ogType')} options={OG_TYPES.map(toOption)} />
                            <TextField label="Site name" {...bind('ogSiteName')} placeholder="My Website" />
                            <TextField label="Locale" {...bind('ogLocale')} placeholder="en_US" />
                        </div>
                    </CollapsibleCard>

                    <CollapsibleCard
                        title="Twitter card (X)"
                        icon={<XLogo className={ICON_CLASS} weight="duotone" />}
                        defaultOpen
                    >
                        <SelectField
                            label="Card type"
                            {...bind('twitterCard')}
                            options={TWITTER_CARD_TYPES}
                            hint={TWITTER_CARD_TYPES.find((type) => type.value === config.twitterCard)?.description}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField label="@Site" {...bind('twitterSite')} placeholder="@yoursite" />
                            <TextField label="@Creator" {...bind('twitterCreator')} placeholder="@creator" />
                        </div>
                        <TextField
                            label="Twitter title"
                            {...bind('twitterTitle')}
                            placeholder={config.ogTitle || config.title || 'Falls back to OG or page title'}
                            aside={
                                <LimitCounter
                                    value={config.twitterTitle || config.ogTitle || config.title}
                                    max={TWITTER_TITLE_MAX}
                                />
                            }
                        />
                        <TextAreaField
                            label="Twitter description"
                            {...bind('twitterDescription')}
                            placeholder={
                                config.ogDescription || config.description || 'Falls back to OG or meta description'
                            }
                            aside={
                                <LimitCounter
                                    value={config.twitterDescription || config.ogDescription || config.description}
                                    max={TWITTER_DESCRIPTION_MAX}
                                />
                            }
                        />
                        {!isApp && (
                            <>
                                <TextField
                                    label="Twitter image URL"
                                    type="url"
                                    {...bind('twitterImage')}
                                    placeholder={config.ogImage || 'Falls back to OG image'}
                                    hint={
                                        config.twitterCard === 'summary'
                                            ? 'Square image, at least 144×144px'
                                            : 'Recommended: 1200×600px, at least 300×157px'
                                    }
                                />
                                <TextField
                                    label="Twitter image alt text"
                                    {...bind('twitterImageAlt')}
                                    placeholder={config.ogImageAlt || 'Describe the card image'}
                                />
                            </>
                        )}
                        {isPlayer && (
                            <>
                                <TextField
                                    label="Player URL"
                                    type="url"
                                    {...bind('playerUrl')}
                                    placeholder="https://example.com/player"
                                    hint="HTTPS page that can be shown in an iframe"
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <TextField label="Player width" {...bind('playerWidth')} placeholder="480" />
                                    <TextField label="Player height" {...bind('playerHeight')} placeholder="270" />
                                </div>
                            </>
                        )}
                        {isApp && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <TextField label="iPhone app Name" {...bind('appNameIphone')} placeholder="App name" />
                                <TextField label="iPhone app ID" {...bind('appIdIphone')} placeholder="123456789" />
                                <TextField label="iPad app Name" {...bind('appNameIpad')} placeholder="App name" />
                                <TextField label="iPad app ID" {...bind('appIdIpad')} placeholder="123456789" />
                                <TextField
                                    label="Google Play app name"
                                    {...bind('appNameGooglePlay')}
                                    placeholder="App name"
                                />
                                <TextField
                                    label="Google Play app ID"
                                    {...bind('appIdGooglePlay')}
                                    placeholder="com.example.app"
                                />
                            </div>
                        )}
                    </CollapsibleCard>

                    <CollapsibleCard title="Advanced options" icon={<Globe className={ICON_CLASS} weight="duotone" />}>
                        <TextField
                            label="Viewport"
                            {...bind('viewport')}
                            placeholder="width=device-width, initial-scale=1.0"
                        />
                        <div className="flex items-end gap-3">
                            <input
                                type="color"
                                aria-label="Pick theme color"
                                value={/^#[0-9a-f]{6}$/i.test(config.themeColor) ? config.themeColor : '#ffffff'}
                                onChange={(e) => updateField('themeColor', e.target.value)}
                                className="h-10 w-12 shrink-0 rounded-lg border border-gray-200 cursor-pointer p-1"
                            />
                            <div className="flex-1 min-w-0">
                                <TextField label="Theme color" {...bind('themeColor')} placeholder="#ffffff" />
                            </div>
                        </div>
                    </CollapsibleCard>
                </div>

                {/* Output Panel */}
                <div className="space-y-6 min-w-0 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                    <div className="panel p-6 md:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                            <h2 className="text-lg font-semibold text-ink">Generated meta tags</h2>
                            <div className="flex items-center gap-2">
                                <Button onClick={resetConfig} variant="outline">
                                    <ArrowCounterClockwise className="h-3.5 w-3.5 mr-1" weight="duotone" />
                                    Reset
                                </Button>
                                <CopyButton value={output} label="Copy" className="min-h-11 rounded-full" />
                            </div>
                        </div>

                        <div className="theme-fixed bg-ink rounded-xl p-5 overflow-auto max-h-[60vh]">
                            <pre className="font-mono text-sm text-gray-100 whitespace-pre-wrap wrap-anywhere leading-relaxed select-all">
                                {output}
                            </pre>
                        </div>

                        {warnings.length > 0 && (
                            <ul
                                aria-live="polite"
                                className="mt-4 space-y-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed"
                            >
                                {warnings.map((warning) => (
                                    <li key={warning} className="flex items-start gap-2">
                                        <Warning className="h-4 w-4 shrink-0" weight="duotone" />
                                        {warning}
                                    </li>
                                ))}
                            </ul>
                        )}

                        <Button
                            onClick={downloadFile}
                            className="w-full mt-4 h-12 rounded-xl font-semibold text-base cursor-pointer bg-solid hover:bg-solid-hover text-white transition-colors"
                        >
                            <DownloadSimple className="h-5 w-5 mr-2" weight="duotone" />
                            Download meta-tags.html
                        </Button>

                        <div className="mt-6 p-4 rounded-xl bg-primary-50/30 border border-primary-200">
                            <p className="text-xs text-primary-800 leading-relaxed">
                                Paste these tags inside the{' '}
                                <code className="bg-primary-100 px-1.5 py-0.5 rounded text-primary-800 font-mono">
                                    &lt;head&gt;
                                </code>{' '}
                                of your HTML
                            </p>
                        </div>
                    </div>

                    <Previews config={config} />
                </div>
            </div>
        </div>
    );
}
