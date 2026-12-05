'use client';

import {
    X,
    Palette,
    PaintBucket,
    ImageSquare as PhosphorImage,
    UploadSimple,
    Plus,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { SOLID_COLORS, GRADIENTS } from '../constants';
import type { BackgroundType } from '../types';

interface BackgroundPanelProps {
    bgType: BackgroundType;
    bgValue: string;
    onSelect: (type: BackgroundType, value: string) => void;
    onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function BackgroundPanel({ bgType, bgValue, onSelect, onUpload }: BackgroundPanelProps) {
    return (
        <div className="w-full max-w-5xl overflow-x-auto pb-2 scrollbar-hide">
            <Tabs defaultValue="color" className="w-full">
                <TabsList className="bg-transparent border-b border-white/10 w-full justify-start rounded-none h-auto p-0 mb-4 gap-6">
                    <TabsTrigger
                        value="color"
                        className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:border-b-2 border-primary-500 rounded-none px-0 py-2 text-white/60 data-[state=active]:text-white"
                    >
                        <Palette weight="duotone" className="w-4 h-4 mr-2" /> Colors
                    </TabsTrigger>
                    <TabsTrigger
                        value="gradient"
                        className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:border-b-2 border-primary-500 rounded-none px-0 py-2 text-white/60 data-[state=active]:text-white"
                    >
                        <PaintBucket weight="duotone" className="w-4 h-4 mr-2" /> Gradients
                    </TabsTrigger>
                    <TabsTrigger
                        value="image"
                        className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:border-b-2 border-primary-500 rounded-none px-0 py-2 text-white/60 data-[state=active]:text-white"
                    >
                        <PhosphorImage weight="duotone" className="w-4 h-4 mr-2" /> Images
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="color" className="flex items-center gap-3">
                    <button
                        onClick={() => onSelect('transparent', '')}
                        className={cn(
                            "w-10 h-10 rounded-full border-2 flex items-center justify-center bg-[url('/transparent-grid.png')] bg-contain",
                            bgType === 'transparent' ? 'border-white' : 'border-white/20',
                        )}
                        title="Transparent"
                    >
                        <X className="w-4 h-4 text-gray-500" weight="duotone" />
                    </button>

                    {/* Custom Color Input */}
                    <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-white/20 hover:border-white/50 cursor-pointer">
                        <input
                            type="color"
                            className="absolute inset-0 w-[150%] h-[150%] -translate-x-1/4 -translate-y-1/4 p-0 cursor-pointer border-0"
                            onChange={(e) => onSelect('color', e.target.value)}
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none mix-blend-difference">
                            <Plus className="w-4 h-4 text-white" weight="duotone" />
                        </div>
                    </div>

                    <div className="h-6 w-px bg-white/20 mx-2" />

                    {SOLID_COLORS.map((color) => (
                        <button
                            key={color}
                            onClick={() => onSelect('color', color)}
                            className={cn(
                                'w-8 h-8 rounded-full border-2 transition-transform',
                                bgValue === color && bgType === 'color' ? 'border-white scale-110' : 'border-white/10',
                            )}
                            style={{ backgroundColor: color }}
                        />
                    ))}
                </TabsContent>

                <TabsContent value="gradient" className="flex items-center gap-3 overflow-x-auto pb-2">
                    {GRADIENTS.map((grad) => (
                        <button
                            key={grad.id}
                            onClick={() => onSelect('gradient', grad.id)}
                            className={cn(
                                'w-12 h-12 rounded-lg border-2 transition-transform',
                                bgValue === grad.id && bgType === 'gradient' ? 'border-white' : 'border-white/10',
                            )}
                            style={{ background: grad.css }}
                        />
                    ))}
                </TabsContent>

                <TabsContent value="image" className="space-y-4">
                    <div className="flex gap-4 overflow-x-auto pb-2">
                        <label className="shrink-0 w-24 h-24 rounded-lg border-2 border-dashed border-white/20 hover:border-white/50 flex flex-col items-center justify-center cursor-pointer text-white/50 hover:text-white bg-white/5 hover:bg-white/10 transition-colors">
                            <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
                            <UploadSimple className="w-6 h-6 mb-2" weight="duotone" />
                            <span className="text-xs">Upload</span>
                        </label>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
