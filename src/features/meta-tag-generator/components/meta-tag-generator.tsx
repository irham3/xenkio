'use client';

import { cn } from '@/lib/utils';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyAction, PresetRow } from '@/features/box-shadow/components/css-sheet';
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
import { CollapsibleSection, SelectField, TextAreaField, TextField } from './form-fields';
import { Previews } from './previews';

const toOption = (value: string) => ({ value, label: value });

function CharCounter({ count, status, label }: { count: number; status: LengthStatus; label: string }) {
    if (count === 0) return null;
    const colors = { good: 'text-success-700', warning: 'text-amber-700', danger: 'text-red-700' };
    return (
        <span className={cn('text-[0.9375rem] font-medium', colors[status])}>
            {count} chars, {label}
        </span>
    );
}

function LimitCounter({ value, max }: { value: string; max: number }) {
    return (
        <span
            className={cn(
                'text-[0.9375rem] tabular-nums',
                value.length > max ? 'font-semibold text-red-700' : 'text-gray-600',
            )}
        >
            {value.length}/{max}
        </span>
    );
}

export function MetaTagGenerator() {
    const { config, output, updateField, applyPreset, downloadFile } = useMetaTagGenerator();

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
        <Spread
            toolbar={
                <div className="flex flex-wrap items-center gap-x-5">
                    <span className="text-ink">Quick presets</span>
                    <PresetRow
                        names={PRESETS.map((preset) => preset.label)}
                        onPick={(index) => applyPreset(PRESETS[index].config)}
                    />
                </div>
            }
        >
            <Leaf title="Your page">
                <div className="space-y-4">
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
                    <SelectField label="Robots directive" {...bind('robots')} options={ROBOTS_OPTIONS.map(toOption)} />
                </div>

                <CollapsibleSection title="Open Graph (Facebook, LinkedIn)" defaultOpen>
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
                    <div className="grid grid-cols-2 gap-3">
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
                </CollapsibleSection>

                <CollapsibleSection title="Twitter card (X)" defaultOpen>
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
                            <div className="grid grid-cols-2 gap-3">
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
                </CollapsibleSection>

                <CollapsibleSection title="Advanced options">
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
                            className="size-11 shrink-0 cursor-pointer border border-gray-300 bg-surface p-1"
                        />
                        <div className="flex-1 min-w-0">
                            <TextField label="Theme color" {...bind('themeColor')} placeholder="#ffffff" />
                        </div>
                    </div>
                </CollapsibleSection>
            </Leaf>

            <Leaf title="What people see">
                <Previews config={config} />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <h2 className="text-xl font-semibold text-ink">Meta tags</h2>
                    <div className="flex flex-wrap items-center gap-x-4">
                        <button type="button" onClick={downloadFile} className="link-action">
                            Download meta-tags.html
                        </button>
                        <CopyAction text={output} what="Meta tags" />
                    </div>
                </div>
                <pre className="ruled wrap-anywhere whitespace-pre-wrap select-all">{output}</pre>
                {warnings.length > 0 && (
                    <ErrorSlip>
                        <ul aria-live="polite" className="space-y-1">
                            {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </ErrorSlip>
                )}
                <p className="text-gray-600">
                    Paste these tags inside the <code className="font-mono">&lt;head&gt;</code> of your HTML
                </p>
            </Leaf>
        </Spread>
    );
}
