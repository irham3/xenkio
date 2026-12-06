'use client';

import { useState, useCallback } from 'react';
import { Copy, Check, Trash, NotePencil, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { countWords } from '@/features/word-counter/lib/text-stats';

type UnitType = 'paragraphs' | 'sentences' | 'words';

interface UnitOption {
    key: UnitType;
    label: string;
}

const UNIT_OPTIONS: UnitOption[] = [
    { key: 'paragraphs', label: 'Paragraphs' },
    { key: 'sentences', label: 'Sentences' },
    { key: 'words', label: 'Words' },
];

const MIN_COUNT = 1;
const MAX_COUNT: Record<UnitType, number> = { paragraphs: 100, sentences: 500, words: 5000 };

function parseCount(value: string, unit: UnitType): number {
    return Math.min(MAX_COUNT[unit], Math.max(MIN_COUNT, Math.trunc(Number(value)) || MIN_COUNT));
}

const LOREM_WORDS = [
    'lorem',
    'ipsum',
    'dolor',
    'sit',
    'amet',
    'consectetur',
    'adipiscing',
    'elit',
    'sed',
    'do',
    'eiusmod',
    'tempor',
    'incididunt',
    'ut',
    'labore',
    'et',
    'dolore',
    'magna',
    'aliqua',
    'enim',
    'ad',
    'minim',
    'veniam',
    'quis',
    'nostrud',
    'exercitation',
    'ullamco',
    'laboris',
    'nisi',
    'aliquip',
    'ex',
    'ea',
    'commodo',
    'consequat',
    'duis',
    'aute',
    'irure',
    'in',
    'reprehenderit',
    'voluptate',
    'velit',
    'esse',
    'cillum',
    'fugiat',
    'nulla',
    'pariatur',
    'excepteur',
    'sint',
    'occaecat',
    'cupidatat',
    'non',
    'proident',
    'sunt',
    'culpa',
    'qui',
    'officia',
    'deserunt',
    'mollit',
    'anim',
    'id',
    'est',
    'laborum',
    'perspiciatis',
    'unde',
    'omnis',
    'iste',
    'natus',
    'error',
    'voluptatem',
    'accusantium',
    'doloremque',
    'laudantium',
    'totam',
    'rem',
    'aperiam',
    'eaque',
    'ipsa',
    'quae',
    'ab',
    'illo',
    'inventore',
    'veritatis',
    'quasi',
    'architecto',
    'beatae',
    'vitae',
    'dicta',
    'explicabo',
    'nemo',
    'ipsam',
    'quia',
    'voluptas',
    'aspernatur',
    'aut',
    'odit',
    'fugit',
    'consequuntur',
    'magni',
    'dolores',
    'eos',
    'ratione',
    'sequi',
    'nesciunt',
    'neque',
    'porro',
    'quisquam',
    'nihil',
    'impedit',
    'quo',
    'minus',
    'placeat',
    'facere',
    'possimus',
    'assumenda',
    'repellendus',
    'temporibus',
    'quibusdam',
    'illum',
    'at',
    'vero',
    'accusamus',
    'iusto',
    'odio',
    'dignissimos',
    'ducimus',
    'blanditiis',
    'praesentium',
    'voluptatum',
    'deleniti',
    'atque',
    'corrupti',
    'quos',
    'quas',
    'molestias',
    'excepturi',
    'occaecati',
    'cupiditate',
    'provident',
    'similique',
    'mollitia',
    'animi',
    'dolorem',
    'fuga',
    'harum',
    'quidem',
    'rerum',
    'facilis',
    'expedita',
    'distinctio',
    'nam',
    'libero',
    'tempore',
    'cum',
    'soluta',
    'nobis',
    'eligendi',
    'optio',
    'cumque',
    'recusandae',
    'sapiente',
    'delectus',
    'reiciendis',
    'voluptatibus',
    'maiores',
    'alias',
    'perferendis',
    'doloribus',
    'asperiores',
    'repellat',
];

const FIRST_SENTENCE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

function getRandomWord(): string {
    return LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)];
}

function generateSentence(minWords: number = 6, maxWords: number = 14): string {
    const length = Math.floor(Math.random() * (maxWords - minWords + 1)) + minWords;
    const words: string[] = [];
    for (let i = 0; i < length; i++) {
        words.push(getRandomWord());
    }
    return words[0].charAt(0).toUpperCase() + words[0].slice(1) + ' ' + words.slice(1).join(' ') + '.';
}

function generateParagraph(minSentences: number = 4, maxSentences: number = 8): string {
    const count = Math.floor(Math.random() * (maxSentences - minSentences + 1)) + minSentences;
    const sentences: string[] = [];
    for (let i = 0; i < count; i++) {
        sentences.push(generateSentence());
    }
    return sentences.join(' ');
}

function generateLoremIpsum(count: number, unit: UnitType, startWithLorem: boolean): string {
    if (count <= 0) return '';

    switch (unit) {
        case 'words': {
            const words: string[] = [];
            if (startWithLorem) {
                const loremStart = ['lorem', 'ipsum', 'dolor', 'sit', 'amet'];
                const startWords = loremStart.slice(0, Math.min(count, loremStart.length));
                startWords[0] = 'Lorem';
                words.push(...startWords);
            }
            while (words.length < count) {
                words.push(getRandomWord());
            }
            return words.slice(0, count).join(' ');
        }
        case 'sentences': {
            const sentences: string[] = [];
            if (startWithLorem) {
                sentences.push(FIRST_SENTENCE);
            }
            while (sentences.length < count) {
                sentences.push(generateSentence());
            }
            return sentences.slice(0, count).join(' ');
        }
        case 'paragraphs': {
            const paragraphs: string[] = [];
            if (startWithLorem) {
                const firstParagraph = generateParagraph();
                paragraphs.push(FIRST_SENTENCE + ' ' + firstParagraph);
            }
            while (paragraphs.length < count) {
                paragraphs.push(generateParagraph());
            }
            return paragraphs.slice(0, count).join('\n\n');
        }
        default:
            return '';
    }
}

function countParagraphs(text: string): number {
    if (!text.trim()) return 0;
    return text.trim().split(/\n\n+/).length;
}

export function LoremIpsumTool() {
    const [unit, setUnit] = useState<UnitType>('paragraphs');
    // Kept as text while typing; clamping on each keystroke would fight the user.
    const [countText, setCountText] = useState<string>('3');
    const [startWithLorem, setStartWithLorem] = useState<boolean>(true);
    const [output, setOutput] = useState<string>('');
    const [copied, setCopied] = useState<boolean>(false);

    const handleGenerate = useCallback((): void => {
        const count = parseCount(countText, unit);
        setCountText(String(count));
        setOutput(generateLoremIpsum(count, unit, startWithLorem));
    }, [countText, unit, startWithLorem]);

    const handleCopy = useCallback(async (): Promise<void> => {
        if (!output) return;
        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            toast.success('Copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    }, [output]);

    const handleClear = useCallback((): void => {
        setOutput('');
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Options Section */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <NotePencil className="w-4 h-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Options</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        {/* Count input */}
                        <div className="flex items-center gap-2">
                            <label htmlFor="lorem-count" className="text-sm text-ink">
                                Generate
                            </label>
                            <input
                                id="lorem-count"
                                type="number"
                                min={MIN_COUNT}
                                max={MAX_COUNT[unit]}
                                value={countText}
                                onChange={(e) => setCountText(e.target.value)}
                                onBlur={() => setCountText(String(parseCount(countText, unit)))}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleGenerate();
                                }}
                                className="field w-24 text-sm"
                            />
                        </div>

                        {/* Unit selector */}
                        <div className="flex flex-wrap gap-1.5">
                            {UNIT_OPTIONS.map((option) => (
                                <button
                                    key={option.key}
                                    onClick={() => {
                                        setUnit(option.key);
                                        setCountText(String(parseCount(countText, option.key)));
                                    }}
                                    aria-pressed={unit === option.key}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <span className="text-xs text-gray-600">Max {MAX_COUNT[unit]}</span>

                        {/* Start with Lorem Ipsum toggle */}
                        <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                            <input
                                type="checkbox"
                                checked={startWithLorem}
                                onChange={(e) => setStartWithLorem(e.target.checked)}
                                className="h-5 w-5 shrink-0 accent-primary"
                            />
                            <span>Start with &ldquo;Lorem ipsum...&rdquo;</span>
                        </label>
                    </div>
                </div>

                {/* Generate Button + Output */}
                <div className="p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        <button onClick={handleGenerate} className="btn-primary text-sm">
                            <ArrowsClockwise className="w-4 h-4" weight="duotone" />
                            Generate
                        </button>
                        <button
                            onClick={handleCopy}
                            disabled={!output}
                            className={cn('btn-secondary gap-1.5 text-sm', copied && 'text-success-700')}
                        >
                            {copied ? (
                                <Check className="w-4 h-4" weight="duotone" />
                            ) : (
                                <Copy className="w-4 h-4" weight="duotone" />
                            )}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                        <button onClick={handleClear} disabled={!output} className="btn-secondary gap-1.5 text-sm">
                            <Trash className="w-3.5 h-3.5" weight="duotone" />
                            Clear
                        </button>
                    </div>

                    {/* Output Area */}
                    <div className="relative">
                        <textarea
                            id="lorem-output"
                            aria-label="Generated text"
                            value={output}
                            readOnly
                            placeholder="Generated text appears here"
                            className="field h-72 resize-y text-sm leading-relaxed bg-washi"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{countParagraphs(output)} paragraphs</span>
                            <span>{countWords(output)} words</span>
                            <span>{output.length} characters</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
