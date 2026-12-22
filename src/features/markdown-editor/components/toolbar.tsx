import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
    ArrowCounterClockwise,
    ArrowClockwise,
    TextB,
    TextItalic,
    TextUnderline,
    TextStrikethrough,
    TextHOne,
    TextHTwo,
    TextHThree,
    TextHFour,
    TextHFive,
    TextHSix,
    ListBullets,
    ListNumbers,
    CheckSquare,
    Quotes,
    Link as LinkIcon,
    Image as ImageIcon,
    Code,
    Table,
    Minus,
    DotsThree,
    Eraser,
} from '@phosphor-icons/react/dist/ssr';

interface ToolbarProps {
    undo: () => void;
    redo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    applyFormatting: (prefix: string, suffix?: string, defaultValue?: string) => void;
    insertLinePrefix: (prefix: string) => void;
    clearAll: () => void;
    transformText: (fn: (text: string) => string) => void;
}

const TOOL_BUTTON =
    'flex size-11 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-washi-deep hover:text-ink';

export const Toolbar = ({
    undo,
    redo,
    canUndo,
    canRedo,
    applyFormatting,
    insertLinePrefix,
    clearAll,
    transformText,
}: ToolbarProps) => {
    const [showTools, setShowTools] = useState(false);
    const tableTemplate = `| Column 1 | Column 2 | Column 3 |
| :--- | :--- | :--- |
| Row 1 | Row 1 | Row 1 |
| Row 2 | Row 2 | Row 2 |`;

    return (
        <div className="relative flex shrink-0 flex-wrap items-center gap-x-4 border-b border-dashed border-gray-300 px-2 py-1 sm:px-5">
            {/* History Group */}
            <div className="flex flex-wrap items-center">
                <button
                    onClick={undo}
                    disabled={!canUndo}
                    className={cn(TOOL_BUTTON, 'disabled:cursor-default disabled:opacity-30')}
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo"
                >
                    <ArrowCounterClockwise className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={redo}
                    disabled={!canRedo}
                    className={cn(TOOL_BUTTON, 'disabled:cursor-default disabled:opacity-30')}
                    title="Redo (Ctrl+Y/Ctrl+Shift+Z)"
                    aria-label="Redo"
                >
                    <ArrowClockwise className="w-4 h-4" weight="bold" />
                </button>
            </div>

            {/* Formatting Group */}
            <div className="flex flex-wrap items-center">
                <button
                    onClick={() => applyFormatting('**', '**', 'bold text')}
                    className={TOOL_BUTTON}
                    title="Bold (Ctrl+B)"
                    aria-label="Bold"
                >
                    <TextB weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('*', '*', 'italic text')}
                    className={TOOL_BUTTON}
                    title="Italic (Ctrl+I)"
                    aria-label="Italic"
                >
                    <TextItalic weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('<u>', '</u>', 'underlined text')}
                    className={TOOL_BUTTON}
                    title="Underline"
                    aria-label="Underline"
                >
                    <TextUnderline weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('~~', '~~', 'strikethrough text')}
                    className={TOOL_BUTTON}
                    title="Strikethrough"
                    aria-label="Strikethrough"
                >
                    <TextStrikethrough weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Headings Group */}
            <div className="flex flex-wrap items-center">
                <button
                    onClick={() => insertLinePrefix('# ')}
                    className={TOOL_BUTTON}
                    title="Heading 1"
                    aria-label="Heading 1"
                >
                    <TextHOne weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('## ')}
                    className={TOOL_BUTTON}
                    title="Heading 2"
                    aria-label="Heading 2"
                >
                    <TextHTwo weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('### ')}
                    className={TOOL_BUTTON}
                    title="Heading 3"
                    aria-label="Heading 3"
                >
                    <TextHThree weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('#### ')}
                    className={TOOL_BUTTON}
                    title="Heading 4"
                    aria-label="Heading 4"
                >
                    <TextHFour weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('##### ')}
                    className={TOOL_BUTTON}
                    title="Heading 5"
                    aria-label="Heading 5"
                >
                    <TextHFive weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('###### ')}
                    className={TOOL_BUTTON}
                    title="Heading 6"
                    aria-label="Heading 6"
                >
                    <TextHSix weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Lists & Blocks Group */}
            <div className="flex flex-wrap items-center">
                <button
                    onClick={() => insertLinePrefix('- ')}
                    className={TOOL_BUTTON}
                    title="Bullet list"
                    aria-label="Bullet list"
                >
                    <ListBullets weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('1. ')}
                    className={TOOL_BUTTON}
                    title="Numbered list"
                    aria-label="Numbered list"
                >
                    <ListNumbers weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('- [ ] ')}
                    className={TOOL_BUTTON}
                    title="Task list"
                    aria-label="Task list"
                >
                    <CheckSquare weight="bold" className="w-4 h-4" />
                </button>
                <button onClick={() => insertLinePrefix('> ')} className={TOOL_BUTTON} title="Quote" aria-label="Quote">
                    <Quotes weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Insert Group */}
            <div className="flex flex-wrap items-center">
                <button
                    onClick={() => applyFormatting('[', '](https://example.com)', 'link text')}
                    className={TOOL_BUTTON}
                    title="Link (Ctrl+K)"
                    aria-label="Link"
                >
                    <LinkIcon weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('![alt text](', ')', 'https://example.com/image.png')}
                    className={TOOL_BUTTON}
                    title="Image"
                    aria-label="Image"
                >
                    <ImageIcon weight="bold" className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                    onClick={() => applyFormatting('`', '`', 'inline code')}
                    className={TOOL_BUTTON}
                    title="Inline code"
                    aria-label="Inline code"
                >
                    <Code className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={() => applyFormatting('\n```javascript\n', '\n```\n', '// code here')}
                    className={TOOL_BUTTON}
                    title="Code block"
                    aria-label="Code block"
                >
                    <Code className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={() => applyFormatting('\n' + tableTemplate + '\n', '', '')}
                    className={TOOL_BUTTON}
                    title="Insert table"
                    aria-label="Insert table"
                >
                    <Table className="w-4 h-4" weight="bold" />
                </button>
            </div>

            {/* Tools Group */}
            <div className="flex items-center">
                <button
                    onClick={() => applyFormatting('\n\n---\n\n', '', '')}
                    className={TOOL_BUTTON}
                    title="Horizontal rule"
                    aria-label="Horizontal rule"
                >
                    <Minus className="w-4 h-4" weight="bold" />
                </button>

                <div className="relative group">
                    <button
                        onClick={() => setShowTools(!showTools)}
                        data-idle=""
                        aria-expanded={showTools}
                        className={cn(TOOL_BUTTON, showTools && 'bg-washi-deep')}
                        title="Advanced tools"
                        aria-label="Advanced tools"
                    >
                        <DotsThree className="w-4 h-4" weight="bold" />
                    </button>

                    {showTools && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowTools(false)} />
                            <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-gray-200 z-20 overflow-hidden py-1 shadow-[0_10px_24px_var(--color-shade)]">
                                <button
                                    onClick={() => {
                                        transformText((t) => t.toUpperCase());
                                        setShowTools(false);
                                    }}
                                    className="min-h-11 w-full text-left px-4 py-2 text-ink hover:bg-washi-deep flex items-center justify-between cursor-pointer"
                                >
                                    Uppercase
                                    <span className="text-[0.9375rem] text-gray-600">ABC</span>
                                </button>
                                <button
                                    onClick={() => {
                                        transformText((t) => t.toLowerCase());
                                        setShowTools(false);
                                    }}
                                    className="min-h-11 w-full text-left px-4 py-2 text-ink hover:bg-washi-deep flex items-center justify-between cursor-pointer"
                                >
                                    Lowercase
                                    <span className="text-[0.9375rem] text-gray-600">abc</span>
                                </button>
                                <div className="h-px bg-gray-100 my-1" />
                                <button
                                    onClick={() => {
                                        transformText((t) => t.replace(/(\S)[ \t]{2,}(?=\S)/g, '$1 '));
                                        setShowTools(false);
                                    }}
                                    className="min-h-11 w-full text-left px-4 py-2 text-ink hover:bg-washi-deep cursor-pointer"
                                >
                                    Remove double spaces
                                </button>
                                <button
                                    onClick={() => {
                                        transformText((t) =>
                                            t
                                                .split('\n')
                                                .filter((l) => l.trim() !== '')
                                                .join('\n'),
                                        );
                                        setShowTools(false);
                                    }}
                                    className="min-h-11 w-full text-left px-4 py-2 text-ink hover:bg-washi-deep cursor-pointer"
                                >
                                    Remove empty lines
                                </button>
                                <div className="h-px bg-gray-100 my-1" />
                                <button
                                    onClick={() => {
                                        clearAll();
                                        setShowTools(false);
                                    }}
                                    className="min-h-11 w-full text-left px-4 py-2 text-error-600 hover:bg-error-50 flex items-center gap-2 cursor-pointer"
                                >
                                    <Eraser weight="bold" className="w-3 h-3" />
                                    Clear all content
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
