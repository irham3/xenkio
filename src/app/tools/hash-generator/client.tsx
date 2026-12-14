'use client';

import { useState } from 'react';
import { HashGenerate } from '@/features/hash-generator/components/hash-generate';
import { HashVerify } from '@/features/hash-generator/components/hash-verify';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

type TabMode = 'generate' | 'verify';

export default function HashGeneratorClient() {
    const [activeTab, setActiveTab] = useState<TabMode>('generate');

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full [&_button]:min-h-11 [&_button]:rounded-full">
                <button
                    onClick={() => setActiveTab('generate')}
                    className={cn(
                        'flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                        activeTab === 'generate'
                            ? 'bg-solid text-white'
                            : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                    )}
                >
                    Generate
                </button>
                <button
                    onClick={() => setActiveTab('verify')}
                    className={cn(
                        'flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                        activeTab === 'verify'
                            ? 'bg-solid text-white'
                            : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                    )}
                >
                    Verify
                </button>
            </div>

            {/* Content Area - Both components stay mounted to preserve state */}
            <div className="relative overflow-x-clip">
                <motion.div
                    animate={{
                        opacity: activeTab === 'generate' ? 1 : 0,
                        x: activeTab === 'generate' ? 0 : -20,
                        pointerEvents: activeTab === 'generate' ? 'auto' : 'none',
                    }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className={cn(activeTab === 'generate' ? 'relative' : 'absolute inset-0')}
                >
                    <HashGenerate />
                </motion.div>

                <motion.div
                    animate={{
                        opacity: activeTab === 'verify' ? 1 : 0,
                        x: activeTab === 'verify' ? 0 : 20,
                        pointerEvents: activeTab === 'verify' ? 'auto' : 'none',
                    }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className={cn(activeTab === 'verify' ? 'relative' : 'absolute inset-0')}
                >
                    <HashVerify />
                </motion.div>
            </div>
        </div>
    );
}
