'use client';

import { Fragment, useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { formatWarning } from '../lib/review';
import type { DataRow, DataCheckerStats } from '../types';
import { CheckCircle, XCircle, CaretLeft, CaretRight, SkipForward, Pencil, FloppyDisk, ArrowCounterClockwise, Warning, Clock } from '@phosphor-icons/react/dist/ssr';

interface ReviewCardProps {
    currentRow: DataRow | null;
    nextRow: DataRow | null;
    currentIndex: number;
    stats: DataCheckerStats;
    onMarkValid: () => void;
    onMarkInvalid: (comment: string) => void;
    onGoToNext: () => void;
    onGoToPrev: () => void;
    onGoToNextUnchecked: () => void;
    headers: string[] | null;
    onUpdateValue: (value: string, cells?: string[]) => void;
    onUndo: () => void;
    canUndo: boolean;
    onMarkRemainingAsValid: () => void;
}

const QUICK_TAGS = [
    "Typo",
    "Invalid Format",
    "Empty Field",
    "Wrong Category",
    "Duplicate",
    "Incomplete",
];

function playTone(from: number, to: number, volume: number, seconds: number) {
    try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(from, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds / 3);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
        // Browsers cap the number of open audio contexts.
        osc.onended = () => void ctx.close();
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + seconds);
    } catch {
        // Silently ignore if Web Audio API is not available
    }
}

const playSuccessSound = () => playTone(440, 480, 0.12, 0.25);
const playErrorSound = () => playTone(300, 180, 0.1, 0.1);

export function ReviewCard({
    currentRow,
    nextRow,
    currentIndex,
    stats,
    onMarkValid,
    onMarkInvalid,
    onGoToNext,
    onGoToPrev,
    onGoToNextUnchecked,
    headers,
    onUpdateValue,
    onUndo,
    canUndo,
    onMarkRemainingAsValid,
}: ReviewCardProps) {
    const [commentText, setCommentText] = useState('');
    const [isCommentMode, setIsCommentMode] = useState(false);
    const commentInputRef = useRef<HTMLTextAreaElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const editInputRef = useRef<HTMLInputElement>(null);

    const [isEditingValue, setIsEditingValue] = useState(false);
    const [draft, setDraft] = useState<string[]>([]);

    // Focus card or comment input based on mode. The parent remounts this card for every row.
    useEffect(() => {
        if (isCommentMode) commentInputRef.current?.focus();
        else if (isEditingValue) editInputRef.current?.focus();
        else cardRef.current?.focus({ preventScroll: true });
    }, [isCommentMode, isEditingValue]);

    const handleStartEditing = useCallback(() => {
        if (!currentRow) return;
        setDraft(currentRow.cells ?? [currentRow.value]);
        setIsEditingValue(true);
    }, [currentRow]);

    const handleMarkValid = useCallback(() => {
        playSuccessSound();
        onMarkValid();
    }, [onMarkValid]);

    const handleSaveEdit = useCallback(() => {
        const cells = draft.map((cell) => cell.trim());
        const value = cells.filter(Boolean).join(' | ');
        if (value && value !== currentRow?.value) {
            onUpdateValue(value, currentRow?.cells ? cells : undefined);
        }
        setIsEditingValue(false);
    }, [draft, currentRow, onUpdateValue]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (isCommentMode || isEditingValue) return; // Let inputs handle their own keys

        const key = e.key.toLowerCase();
        const hasCommand = e.ctrlKey || e.metaKey;
        const run = (action: () => void) => {
            e.preventDefault();
            action();
        };

        if (hasCommand && key === 'z') {
            if (canUndo) run(onUndo);
            return;
        }
        if (hasCommand && e.shiftKey && key === 'enter') {
            run(onMarkRemainingAsValid);
            return;
        }
        if (hasCommand || e.altKey) return; // leave browser shortcuts alone

        if (key === 'enter' || key === ' ') {
            // A focused button handles its own activation.
            if (!(e.target instanceof HTMLButtonElement)) run(handleMarkValid);
        } else if (key === 'v') run(handleMarkValid);
        else if (key === 'x') run(() => setIsCommentMode(true));
        else if (key === 'arrowright' || key === 'j') run(onGoToNext);
        else if (key === 'arrowleft' || key === 'k') run(onGoToPrev);
        else if (key === 'n') run(onGoToNextUnchecked);
        else if (key === 'e') run(handleStartEditing);
    }, [isCommentMode, isEditingValue, handleMarkValid, onGoToNext, onGoToPrev, onGoToNextUnchecked, handleStartEditing, onUndo, canUndo, onMarkRemainingAsValid]);

    const handleInvalidSubmit = useCallback(() => {
        playErrorSound();
        onMarkInvalid(commentText);
        setCommentText('');
        setIsCommentMode(false);
    }, [commentText, onMarkInvalid]);

    const handleCommentKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleInvalidSubmit();
        }
        if (e.key === 'Escape') {
            setIsCommentMode(false);
            setCommentText('');
            cardRef.current?.focus();
        }
    }, [handleInvalidSubmit]);

    const handleEditKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSaveEdit();
        }
        if (e.key === 'Escape') {
            setIsEditingValue(false);
        }
    }, [handleSaveEdit]);

    const patternWarning = currentRow ? formatWarning(currentRow.value) : null;

    if (!currentRow) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-5">
                    <CheckCircle className="w-10 h-10 text-emerald-500"  weight="duotone"/>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">All Done!</h3>
                <p className="text-sm text-gray-500">You&apos;ve reviewed all items.</p>
            </div>
        );
    }

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === stats.total - 1;
    const alreadyChecked = currentRow.status !== 'unchecked';

    return (
        <div
            ref={cardRef}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            className="outline-none"
        >
            {/* Counter + Navigation */}
            <div className="flex items-center justify-between px-1 mb-4">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onGoToPrev}
                        disabled={isFirst}
                        aria-label="Previous item"
                        className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <CaretLeft className="w-5 h-5"  weight="duotone"/>
                    </button>
                    <span className="text-sm font-semibold text-gray-600 tabular-nums">
                        {currentIndex + 1} <span className="text-gray-300 font-normal">of</span> {stats.total}
                    </span>
                    <button
                        onClick={onGoToNext}
                        disabled={isLast}
                        aria-label="Next item"
                        className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        <CaretRight className="w-5 h-5"  weight="duotone"/>
                    </button>
                    <div
                        className={cn(
                            "ml-2 flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors",
                            (currentRow.timeSpentMs || 0) > 15000 ? "bg-red-50 text-red-600" : "bg-gray-100/80 text-gray-500"
                        )}
                        title="Time spent on this item"
                    >
                        <Clock className="w-3.5 h-3.5"  weight="duotone"/>
                        {(Math.floor((currentRow.timeSpentMs || 0) / 100) / 10).toFixed(1)}s
                    </div>
                </div>

                {stats.unchecked > 0 && (
                    <button
                        onClick={onGoToNextUnchecked}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-all"
                    >
                        <SkipForward className="w-3.5 h-3.5"  weight="duotone"/>
                        Next unchecked
                    </button>
                )}

                {canUndo && (
                    <button
                        onClick={onUndo}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
                        title="Undo (Ctrl+Z)"
                    >
                        <ArrowCounterClockwise className="w-3.5 h-3.5"  weight="duotone"/>
                        Undo
                    </button>
                )}
            </div>

            {/* The Big Card */}
            <div className={cn(
                "relative rounded-2xl border-2 transition-all duration-300 overflow-hidden",
                currentRow.status === 'valid' && "border-emerald-300 bg-emerald-50/30",
                currentRow.status === 'invalid' && "border-red-300 bg-red-50/30",
                currentRow.status === 'unchecked' && "border-gray-200 bg-white",
            )}>
                {/* Status badge (if already checked) */}
                {alreadyChecked && (
                    <div className={cn(
                        "absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold",
                        currentRow.status === 'valid' && "bg-emerald-100 text-emerald-700",
                        currentRow.status === 'invalid' && "bg-red-100 text-red-700",
                    )}>
                        {currentRow.status === 'valid' ? (
                            <><CheckCircle className="w-3.5 h-3.5"  weight="duotone"/> Valid</>
                        ) : (
                            <><XCircle className="w-3.5 h-3.5"  weight="duotone"/> Invalid</>
                        )}
                    </div>
                )}

                {/* Data Content */}
                <div className="px-8 pt-10 pb-6">
                    {isEditingValue ? (
                        <div className="flex flex-col gap-3 animate-in fade-in duration-200">
                            {draft.map((cell, i) => (
                                <label key={i} className="flex flex-col gap-1">
                                    <span className={cn("text-xs font-semibold text-gray-500", !currentRow.cells && "sr-only")}>
                                        {currentRow.cells ? headers?.[i] : 'Item value'}
                                    </span>
                                    <input
                                        ref={i === 0 ? editInputRef : undefined}
                                        type="text"
                                        value={cell}
                                        onChange={(e) => setDraft(draft.map((old, j) => (j === i ? e.target.value : old)))}
                                        onKeyDown={handleEditKeyDown}
                                        className={cn(
                                            "font-semibold text-gray-900 leading-relaxed bg-white border-2 border-primary-300 rounded-xl px-4 py-2 outline-none focus:ring-4 focus:ring-primary-100 transition-all w-full",
                                            currentRow.cells ? "text-base" : "text-2xl md:text-3xl",
                                        )}
                                    />
                                </label>
                            ))}
                            <div className="flex gap-2">
                                <button
                                    onClick={handleSaveEdit}
                                    className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-primary-700 transition-all"
                                >
                                    <FloppyDisk className="w-4 h-4"  weight="duotone"/> Save Changes
                                </button>
                                <button
                                    onClick={() => setIsEditingValue(false)}
                                    className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="group relative">
                            {currentRow.cells ? (
                                <dl className="grid sm:grid-cols-[minmax(0,12rem)_1fr] gap-x-4 gap-y-2 pr-12">
                                    {currentRow.cells.map((cell, i) => (
                                        <Fragment key={i}>
                                            <dt className="text-sm text-gray-500 wrap-break-word">{headers?.[i]}</dt>
                                            <dd className="text-lg font-semibold text-gray-900 whitespace-pre-wrap wrap-break-word">{cell || <span className="font-normal text-gray-400">Empty</span>}</dd>
                                        </Fragment>
                                    ))}
                                </dl>
                            ) : (
                                <p className="text-2xl md:text-3xl font-semibold text-gray-900 leading-relaxed wrap-break-word pr-12">
                                    {currentRow.value}
                                </p>
                            )}
                            <button
                                onClick={handleStartEditing}
                                className="absolute top-0 right-0 p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                title="Edit value"
                                aria-label="Edit value"
                            >
                                <Pencil className="w-5 h-5"  weight="duotone"/>
                            </button>
                        </div>
                    )}

                    {patternWarning && !isEditingValue && (
                        <div className="mt-4 flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200/50 rounded-lg animate-pulse">
                            <Warning className="w-4 h-4 text-amber-500 shrink-0"  weight="duotone"/>
                            <p className="text-xs font-medium text-amber-700">{patternWarning}</p>
                        </div>
                    )}

                    {currentRow.comment && !isEditingValue && (
                        <div className="mt-4 flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-200/50 rounded-lg">
                            <XCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0"  weight="duotone"/>
                            <p className="text-sm text-red-600">{currentRow.comment}</p>
                        </div>
                    )}
                </div>

                {/* Action Area */}
                <div className="px-8 pb-8">
                    {!isCommentMode ? (
                        <div className="flex flex-col gap-3">
                            {/* BIG Valid Button */}
                            <button
                                onClick={handleMarkValid}
                                className={cn(
                                    "w-full flex items-center justify-center gap-3 py-5 rounded-xl text-lg font-bold transition-all duration-200 active:scale-[0.98]",
                                    "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md hover:shadow-lg",
                                    "focus-visible:ring-4 focus-visible:ring-emerald-300",
                                )}
                            >
                                <CheckCircle className="w-6 h-6"  weight="duotone"/>
                                Valid
                                <kbd className="ml-2 px-2 py-0.5 bg-emerald-600/50 rounded text-xs font-mono opacity-70">Enter / Space</kbd>
                            </button>

                            {/* Invalid Button */}
                            <button
                                onClick={() => setIsCommentMode(true)}
                                className={cn(
                                    "w-full flex items-center justify-center gap-3 py-4 rounded-xl text-base font-semibold transition-all duration-200 active:scale-[0.98]",
                                    "bg-white hover:bg-red-50 text-red-500 border-2 border-red-200 hover:border-red-300",
                                    "focus-visible:ring-4 focus-visible:ring-red-200",
                                )}
                            >
                                <XCircle className="w-5 h-5"  weight="duotone"/>
                                Invalid: add comment
                                <kbd className="ml-1 px-2 py-0.5 bg-red-50 rounded text-xs font-mono">X</kbd>
                            </button>
                        </div>
                    ) : (
                        /* Comment Mode */
                        <div className="space-y-3 animate-in slide-in-from-bottom-2 duration-200">
                            <div className="relative">
                                <textarea
                                    ref={commentInputRef}
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    onKeyDown={handleCommentKeyDown}
                                    aria-label="Comment"
                                    placeholder="What's wrong with this data? (optional)"
                                    rows={2}
                                    className="w-full px-4 py-3 text-sm bg-white border-2 border-red-200 rounded-xl outline-none focus:ring-2 focus:ring-red-300/50 focus:border-red-300 transition-all resize-none placeholder:text-gray-400"
                                />
                            </div>

                            {/* Quick Tags */}
                            <div className="flex flex-wrap gap-1.5 py-1">
                                {QUICK_TAGS.map(tag => (
                                    <button
                                        key={tag}
                                        onClick={() => {
                                            playErrorSound();
                                            onMarkInvalid(commentText.trim() ? `${tag}: ${commentText.trim()}` : tag);
                                        }}
                                        className="px-2.5 py-1 text-[10px] font-bold bg-white border border-red-100 text-red-500 hover:bg-red-500 hover:text-white rounded-full transition-all"
                                    >
                                        + {tag}
                                    </button>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleInvalidSubmit}
                                    className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl text-base font-bold bg-red-500 hover:bg-red-600 text-white transition-all duration-200 active:scale-[0.98] shadow-md"
                                >
                                    <XCircle className="w-5 h-5"  weight="duotone"/>
                                    Mark Invalid
                                    <kbd className="ml-1 px-2 py-0.5 bg-red-600/50 rounded text-xs font-mono opacity-70">Enter</kbd>
                                </button>
                                <button
                                    onClick={() => {
                                        setIsCommentMode(false);
                                        setCommentText('');
                                    }}
                                    className="px-5 py-4 rounded-xl text-sm font-medium text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                            <p className="text-[11px] text-gray-400 text-center">
                                Press <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-200 rounded text-[10px] font-mono">Enter</kbd> to submit · <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-200 rounded text-[10px] font-mono">Esc</kbd> to cancel
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Keyboard shortcuts hint */}
            {!isCommentMode && (
                <div className="flex items-center justify-center gap-4 mt-4">
                    <p className="text-[11px] text-gray-400 text-center flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">Enter/Space/V</kbd> Valid</span>
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">X</kbd> Invalid</span>
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">Ctrl+Shift+Enter</kbd> Valid All</span>
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">E</kbd> Edit</span>
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">Ctrl+Z</kbd> Undo</span>
                        <span><kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px] font-mono">←→</kbd> Navigate</span>
                    </p>
                </div>
            )}

            {/* Next Up Preview */}
            {!isCommentMode && nextRow && (
                <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col items-center animate-in fade-in slide-in-from-bottom-2 duration-500">
                    <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-widest">
                        <SkipForward className="w-3.5 h-3.5"  weight="duotone"/>
                        Next Up
                    </div>
                    <div className="w-full max-w-md px-4 py-3 bg-gray-50/50 border border-gray-200/50 rounded-xl text-center shadow-sm">
                        <p className="text-sm font-medium text-gray-600 truncate opacity-70">
                            {nextRow.value}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
