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
        <div className="flex flex-wrap items-center gap-1 p-2 bg-gray-50 border-b border-gray-100 shrink-0 relative">
            {/* History Group */}
            <div className="flex items-center gap-0.5 mr-2 px-1 border-r border-gray-200">
                <button
                    onClick={undo}
                    disabled={!canUndo}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                    title="Undo (Ctrl+Z)"
                >
                    <ArrowCounterClockwise className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={redo}
                    disabled={!canRedo}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                    title="Redo (Ctrl+Y/Ctrl+Shift+Z)"
                >
                    <ArrowClockwise className="w-4 h-4" weight="bold" />
                </button>
            </div>

            {/* Formatting Group */}
            <div className="flex items-center gap-0.5 mr-2 px-1 border-r border-gray-200">
                <button
                    onClick={() => applyFormatting('**', '**', 'bold text')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Bold (Ctrl+B)"
                >
                    <TextB weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('*', '*', 'italic text')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Italic (Ctrl+I)"
                >
                    <TextItalic weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('<u>', '</u>', 'underlined text')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Underline"
                >
                    <TextUnderline weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('~~', '~~', 'strikethrough text')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Strikethrough"
                >
                    <TextStrikethrough weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Headings Group */}
            <div className="flex items-center gap-0.5 mr-2 px-1 border-r border-gray-200">
                <button
                    onClick={() => insertLinePrefix('# ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 1"
                >
                    <TextHOne weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('## ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 2"
                >
                    <TextHTwo weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('### ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 3"
                >
                    <TextHThree weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('#### ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 4"
                >
                    <TextHFour weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('##### ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 5"
                >
                    <TextHFive weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('###### ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Heading 6"
                >
                    <TextHSix weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Lists & Blocks Group */}
            <div className="flex items-center gap-0.5 mr-2 px-1 border-r border-gray-200">
                <button
                    onClick={() => insertLinePrefix('- ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Bullet list"
                >
                    <ListBullets weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('1. ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Numbered list"
                >
                    <ListNumbers weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('- [ ] ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Task list"
                >
                    <CheckSquare weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => insertLinePrefix('> ')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Quote"
                >
                    <Quotes weight="bold" className="w-4 h-4" />
                </button>
            </div>

            {/* Insert Group */}
            <div className="flex items-center gap-0.5 mr-2 px-1 border-r border-gray-200">
                <button
                    onClick={() => applyFormatting('[', '](https://example.com)', 'link text')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Link (Ctrl+K)"
                >
                    <LinkIcon weight="bold" className="w-4 h-4" />
                </button>
                <button
                    onClick={() => applyFormatting('![alt text](', ')', 'https://example.com/image.png')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Image"
                >
                    <ImageIcon weight="bold" className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                    onClick={() => applyFormatting('`', '`', 'inline code')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Inline code"
                >
                    <Code className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={() => applyFormatting('\n```javascript\n', '\n```\n', '// code here')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Code block"
                >
                    <Code className="w-4 h-4" weight="bold" />
                </button>
                <button
                    onClick={() => applyFormatting('\n' + tableTemplate + '\n', '', '')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Insert table"
                >
                    <Table className="w-4 h-4" weight="bold" />
                </button>
            </div>

            {/* Tools Group */}
            <div className="flex items-center gap-0.5">
                <button
                    onClick={() => applyFormatting('\n\n---\n\n', '', '')}
                    className="flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer"
                    title="Horizontal rule"
                >
                    <Minus className="w-4 h-4" weight="bold" />
                </button>

                <div className="relative group">
                    <button
                        onClick={() => setShowTools(!showTools)}
                        className={cn(
                            'flex h-11 w-11 items-center justify-center text-gray-600 hover:text-ink hover:bg-washi-deep rounded-xl transition cursor-pointer',
                            showTools && 'bg-gray-100 text-primary-600',
                        )}
                        title="Advanced tools"
                    >
                        <DotsThree className="w-4 h-4" weight="bold" />
                    </button>

                    {showTools && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowTools(false)} />
                            <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-gray-200 rounded-xl shadow-soft z-20 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                                <button
                                    onClick={() => {
                                        transformText((t) => t.toUpperCase());
                                        setShowTools(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                                >
                                    UPPERCASE
                                    <span className="text-xs text-gray-400">ABC</span>
                                </button>
                                <button
                                    onClick={() => {
                                        transformText((t) => t.toLowerCase());
                                        setShowTools(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                                >
                                    lowercase
                                    <span className="text-xs text-gray-400">abc</span>
                                </button>
                                <div className="h-px bg-gray-100 my-1" />
                                <button
                                    onClick={() => {
                                        transformText((t) => t.replace(/(\S)[ \t]{2,}(?=\S)/g, '$1 '));
                                        setShowTools(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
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
                                    className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Remove empty lines
                                </button>
                                <div className="h-px bg-gray-100 my-1" />
                                <button
                                    onClick={() => {
                                        clearAll();
                                        setShowTools(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-xs text-error-600 hover:bg-error-50 flex items-center gap-2 cursor-pointer"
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
