'use client';

import { ArrowCounterClockwise, ArrowClockwise, X, Check } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface EditorHeaderProps {
    activeTab: 'manual' | 'background';
    onTabChange: (tab: 'manual' | 'background') => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    onCancel: () => void;
    onSave: () => void;
}

export function EditorHeader({
    activeTab,
    onTabChange,
    onUndo,
    onRedo,
    canUndo,
    canRedo,
    onCancel,
    onSave,
}: EditorHeaderProps) {
    return (
        <div className="min-h-14 shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6 bg-black/40 border-b border-white/10 text-white z-40">
            <div className="flex w-full items-center gap-4 sm:w-auto">
                <h3 className="hidden text-lg font-semibold mr-4 sm:block">Edit result</h3>
                <Tabs
                    value={activeTab}
                    onValueChange={(v) => onTabChange(v as 'manual' | 'background')}
                    className="w-full sm:w-100"
                >
                    <TabsList className="grid w-full grid-cols-2 bg-white/10 text-white">
                        <TabsTrigger
                            value="manual"
                            className="data-[state=active]:bg-white/20 data-[state=active]:text-white"
                        >
                            Manual edit
                        </TabsTrigger>
                        <TabsTrigger
                            value="background"
                            className="data-[state=active]:bg-white/20 data-[state=active]:text-white"
                        >
                            Background
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            <div className="ml-auto flex items-center gap-2">
                <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 w-9 p-0 text-white/70 hover:text-white hover:bg-white/20"
                    onClick={onUndo}
                    disabled={!canUndo}
                    title="Undo (Ctrl+Z)"
                >
                    <ArrowCounterClockwise weight="duotone" className="w-5 h-5" />
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 w-9 p-0 text-white/70 hover:text-white hover:bg-white/20"
                    onClick={onRedo}
                    disabled={!canRedo}
                    title="Redo (Ctrl+Y)"
                >
                    <ArrowClockwise weight="duotone" className="w-5 h-5" />
                </Button>

                <div className="h-6 w-px bg-white/20 mx-2 sm:mx-4" />

                <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 w-24 gap-2 text-white hover:bg-white/20 border border-white/20"
                    onClick={onCancel}
                >
                    <X weight="duotone" className="w-4 h-4" />
                    Cancel
                </Button>
                <Button
                    size="sm"
                    className="h-9 w-24 gap-2 bg-primary hover:bg-primary-700 text-white border-0"
                    onClick={onSave}
                >
                    <Check weight="duotone" className="w-4 h-4" />
                    Done
                </Button>
            </div>
        </div>
    );
}
