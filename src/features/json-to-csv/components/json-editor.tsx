import React, { useRef, useMemo } from 'react';
import { cn } from '@/lib/utils';

interface JsonEditorProps {
    id?: string;
    value: string;
    onChange: (val: string) => void;
    errorPosition: number | null;
    placeholder?: string;
    className?: string;
    readOnly?: boolean;
}

interface JsonToken {
    text: string;
    type: 'key' | 'string' | 'keyword' | 'number' | 'punctuation' | 'whitespace' | 'error';
    start: number;
    end: number;
}

function tokenizeJson(input: string): JsonToken[] {
    const tokens: JsonToken[] = [];
    // Regex explanation:
    // Group 1: String literals (captures the string including quotes)
    // Group 2: Keywords (true|false|null)
    // Group 3: Numbers
    // Group 4: Punctuation (braces, brackets, comma, colon)
    // Group 5: Whitespace (spaces, tabs, newlines)
    // Sticky lookahead: slicing the rest of the input per string would be quadratic.
    const colonAhead = /\s*:/y;
    const regex =
        /("(?:[^\\"]|\\.)*")|(\b(?:true|false|null)\b)|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)|([\[\]{},:])|(\s+)/g;

    let lastIndex = 0;
    let match;

    while ((match = regex.exec(input)) !== null) {
        // Find text between last match and current match (invalid JSON chars)
        if (match.index > lastIndex) {
            tokens.push({
                text: input.slice(lastIndex, match.index),
                type: 'error',
                start: lastIndex,
                end: match.index,
            });
        }

        const fullMatch = match[0];
        const startIndex = match.index;
        const endIndex = startIndex + fullMatch.length;
        let type: JsonToken['type'] = 'whitespace';

        if (match[1]) {
            // It's a string, check context to see if it's a key
            // Look ahead for colon (ignoring whitespace)
            colonAhead.lastIndex = endIndex;
            type = colonAhead.test(input) ? 'key' : 'string';
        } else if (match[2]) {
            type = 'keyword';
        } else if (match[3]) {
            type = 'number';
        } else if (match[4]) {
            type = 'punctuation';
        } else if (match[5]) {
            type = 'whitespace';
        }

        tokens.push({
            text: fullMatch,
            type,
            start: startIndex,
            end: endIndex,
        });

        lastIndex = regex.lastIndex;
    }

    // Capture remaining invalid chars at the end
    if (lastIndex < input.length) {
        tokens.push({
            text: input.slice(lastIndex),
            type: 'error',
            start: lastIndex,
            end: input.length,
        });
    }

    return tokens;
}

// Above this size highlighting is skipped so typing and pasting stay responsive.
const HIGHLIGHT_LIMIT = 50_000;

export const JsonEditor: React.FC<JsonEditorProps> = ({
    id,
    value,
    onChange,
    errorPosition,
    placeholder,
    className,
    readOnly,
}) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const preRef = useRef<HTMLPreElement>(null);

    // Sync scroll position from textarea to pre
    const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
        if (preRef.current) {
            preRef.current.scrollTop = e.currentTarget.scrollTop;
            preRef.current.scrollLeft = e.currentTarget.scrollLeft;
        }
    };

    const highlighted = value.length <= HIGHLIGHT_LIMIT;

    const highlightContent = useMemo(() => {
        if (!highlighted) return null;
        const tokens = tokenizeJson(value);
        return tokens.map((token, index) => {
            let className = '';

            // Standard Syntax Highlighting
            switch (token.type) {
                case 'key':
                    className = 'text-primary-600 font-semibold';
                    break;
                case 'string':
                    className = 'text-green-700';
                    break;
                case 'keyword':
                    className = 'text-primary-600 font-semibold';
                    break;
                case 'number':
                    className = 'text-orange-700';
                    break;
                case 'punctuation':
                    className = 'text-gray-600';
                    break;
                case 'error':
                    className = 'text-red-600 bg-red-50';
                    break;
                default:
                    className = '';
            }

            // Error Underline Logic
            // If we have an error position, we underline the token at/near that position
            let isErrorContext = false;

            if (errorPosition !== null) {
                // If the error position falls within this token
                if (errorPosition >= token.start && errorPosition < token.end) {
                    isErrorContext = true;
                }
                // If error is at the very end of input and this is the last token (often whitespace)
                if (errorPosition === value.length && index === tokens.length - 1) {
                    isErrorContext = true;
                }
            }

            return (
                <span
                    key={index}
                    className={cn(
                        className,
                        isErrorContext &&
                            'wavy-underline decoration-red-500 decoration-wavy underline underline-offset-4 bg-red-50/50 rounded-sm',
                    )}
                >
                    {token.text}
                </span>
            );
        });
    }, [value, errorPosition, highlighted]);

    // Apply exact styling to match overlay perfect
    const sharedStyles =
        'absolute inset-0 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words border-0 outline-none w-full h-full text-left';

    return (
        <div className={cn('relative w-full h-full bg-surface rounded-md overflow-hidden', className)}>
            {/* Syntax Highlighting Layer (Bottom) */}
            <pre
                ref={preRef}
                aria-hidden="true"
                className={cn(sharedStyles, 'pointer-events-none z-0 select-none bg-transparent m-0 overflow-hidden')}
                style={{ tabSize: 4 }}
            >
                {highlightContent}
                {/* Ensure explicit line break rendering matches textarea */}
                {value.endsWith('\n') && <br />}
            </pre>

            {/* Input Layer (Top) */}
            <textarea
                id={id}
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onScroll={handleScroll}
                readOnly={readOnly}
                spellCheck={false}
                placeholder={placeholder}
                className={cn(
                    sharedStyles,
                    'z-10 bg-transparent caret-gray-900 resize-none tabular-nums selection:bg-primary-500/20',
                    highlighted ? 'text-transparent selection:text-transparent' : 'text-ink',
                    'focus:ring-0 focus:border-0 placeholder:text-gray-600',
                )}
                style={{ tabSize: 4 }}
            />
        </div>
    );
};
