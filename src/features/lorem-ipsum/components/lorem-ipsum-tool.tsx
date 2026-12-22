'use client';

import { useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';

type UnitType = 'paragraphs' | 'sentences' | 'words';

const UNIT_OPTIONS: readonly { value: UnitType; label: string }[] = [
    { value: 'paragraphs', label: 'Paragraphs' },
    { value: 'sentences', label: 'Sentences' },
    { value: 'words', label: 'Words' },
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
    const [countText, setCountText] = useState('3');
    const [startWithLorem, setStartWithLorem] = useState(true);
    const [output, setOutput] = useState('');

    const generate = () => {
        const count = parseCount(countText, unit);
        setCountText(String(count));
        setOutput(generateLoremIpsum(count, unit, startWithLorem));
    };

    return (
        <Spread>
            <Leaf title="What you need">
                <label className="flex flex-wrap items-center gap-3 text-ink">
                    How many
                    <input
                        id="lorem-count"
                        type="number"
                        min={MIN_COUNT}
                        max={MAX_COUNT[unit]}
                        value={countText}
                        onChange={(event) => setCountText(event.target.value)}
                        onBlur={() => setCountText(String(parseCount(countText, unit)))}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') generate();
                        }}
                        className="field w-28"
                    />
                    <span className="text-gray-600">up to {MAX_COUNT[unit].toLocaleString()}</span>
                </label>
                <Choices
                    legend="Of what"
                    showLegend
                    name="lorem-unit"
                    value={unit}
                    options={UNIT_OPTIONS}
                    onChange={(next) => {
                        setUnit(next);
                        setCountText(String(parseCount(countText, next)));
                    }}
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        type="checkbox"
                        checked={startWithLorem}
                        onChange={(event) => setStartWithLorem(event.target.checked)}
                        className="size-[1.125rem] shrink-0 accent-primary"
                    />
                    Start with &ldquo;Lorem ipsum&rdquo;
                </label>
                <button type="button" onClick={generate} className="btn-primary self-start">
                    Generate
                </button>
            </Leaf>
            <Leaf
                title="Placeholder text"
                actions={output && <CopyButton value={output} />}
                foot={
                    output &&
                    `${countParagraphs(output).toLocaleString()} ${countParagraphs(output) === 1 ? 'paragraph' : 'paragraphs'}, ${countWords(output).toLocaleString()} words, ${output.length.toLocaleString()} characters`
                }
            >
                {output ? (
                    <div
                        id="lorem-output"
                        tabIndex={0}
                        aria-label="Generated text"
                        className="max-h-[32rem] overflow-auto text-lg leading-relaxed whitespace-pre-wrap text-ink"
                    >
                        {output}
                    </div>
                ) : (
                    <Example
                        from="3 words"
                        to={generateLoremIpsum(3, 'words', true)}
                        onTry={() => {
                            setUnit('words');
                            setCountText('3');
                            setStartWithLorem(true);
                            setOutput(generateLoremIpsum(3, 'words', true));
                        }}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
