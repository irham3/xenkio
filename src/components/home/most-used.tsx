'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { CATEGORY_TINTS, ToolIcon } from '@/components/icons/ki';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

const MOST_USED = toolsBySlug([
    'merge-pdf', 'background-remover', 'json-formatter', 'password-generator',
    'pdf-compressor', 'image-compressor', 'color-picker', 'speech-to-text',
    'split-pdf', 'sign-pdf', 'pdf-to-word', 'doc-to-md', 'pdf-to-image', 'image-to-pdf', 'word-to-pdf', 'crop-pdf',
    'image-converter', 'qr-code-generator', 'video-to-gif', 'image-resizer', 'video-compressor', 'image-cropper',
    'regex-tester', 'diff-checker', 'uuid-generator', 'base64-encoder', 'sql-formatter', 'html-formatter', 'jwt-debugger',
    'hash-generator', 'text-encryptor', 'password-strength', 'totp-authenticator', 'hmac-generator', 'checksum-checker', 'image-steganography',
]);

const TABS = [
    { id: 'all', label: 'All' },
    { id: 'documents', label: 'Documents' },
    { id: 'media-images', label: 'Images' },
    { id: 'developer-tools', label: 'Developer' },
    { id: 'security-privacy', label: 'Security' },
];

export function MostUsed() {
    const [tab, setTab] = useState('all');
    const shown = MOST_USED.filter((tool) => tab === 'all' || tool.categoryId === tab).slice(0, 8);

    return (
        <section aria-labelledby="most-used" className="relative z-10 mx-auto -mt-24 w-full max-w-[74rem] px-4 sm:px-8">
            <div className="flex flex-col gap-5 rounded-[1.875rem] bg-white p-4 shadow-lift sm:p-6">
                <div className="flex flex-wrap items-center gap-1.5">
                    <h2 id="most-used" className="mr-auto px-2 text-2xl font-semibold tracking-tight text-ink">Used the most</h2>
                    {TABS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={tab === item.id}
                            onClick={() => setTab(item.id)}
                            className="h-11 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-ink aria-pressed:text-white"
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
                <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <AnimatePresence mode="popLayout" initial={false}>
                        {shown.map((tool) => (
                            <motion.li
                                key={tool.id}
                                layout
                                initial={{ opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                whileHover={{ y: -4, rotate: -0.8 }}
                                transition={{ duration: 0.2 }}
                            >
                                <Link
                                    href={tool.href}
                                    style={{ backgroundColor: CATEGORY_TINTS[tool.categoryId] }}
                                    className="flex h-full min-h-44 flex-col gap-5 rounded-[0.375rem_1.375rem_1.375rem_1.375rem] p-4 shadow-soft sm:p-5"
                                >
                                    <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={58} />
                                    <span>
                                        <span className="block text-[1.0625rem] font-semibold tracking-tight text-ink">{tool.title}</span>
                                        <span className="mt-1 line-clamp-2 text-sm text-gray-700">{tool.description}</span>
                                    </span>
                                </Link>
                            </motion.li>
                        ))}
                    </AnimatePresence>
                </ul>
            </div>
        </section>
    );
}
