'use client';

import { useState } from 'react';
import { detectAlgorithm, verifyHash as verifyHashUtil } from '../lib/hash-utils';
import { HASH_ALGORITHMS } from '../constants';
import { HashAlgorithm } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CaretDown, ShieldCheck, ShieldSlash, Lightning, CheckCircle, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export function HashVerify() {
    const [verifyText, setVerifyText] = useState('');
    const [verifyHash, setVerifyHash] = useState('');
    const [verifyAlgorithm, setVerifyAlgorithm] = useState<HashAlgorithm>('SHA256');
    const [isMatch, setIsMatch] = useState<boolean | null>(null);
    const [isVerifying, setIsVerifying] = useState(false);

    const handleVerify = async () => {
        if (!verifyHash || !verifyText) {
            setIsMatch(null);
            return;
        }

        setIsVerifying(true);
        try {
            const match = await verifyHashUtil(verifyText, verifyHash, verifyAlgorithm);
            setIsMatch(match);
        } catch {
            setIsMatch(null);
            toast.error('The target is not a readable hash for this algorithm.');
        } finally {
            setIsVerifying(false);
        }
    };

    const handleReset = () => {
        setVerifyText('');
        setVerifyHash('');
        setVerifyAlgorithm('SHA256');
        setIsMatch(null);
        setIsVerifying(false);
    };

    return (
        <div className="panel overflow-hidden">
            <div className="grid lg:grid-cols-5 gap-0">

                {/* LEFT PANEL: Inputs */}
                <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-white">
                    <div className="space-y-5">
                        {/* Verify Text Input */}
                        <div className="space-y-2">
                            <Label htmlFor="verify-text" className="text-sm font-semibold text-ink">
                                Original Text
                            </Label>
                            <textarea
                                id="verify-text"
                                value={verifyText}
                                onChange={(e) => {
                                    setVerifyText(e.target.value);
                                    setIsMatch(null);
                                }}
                                placeholder="Enter the original text..."
                                className="field w-full min-h-25 text-[14px] leading-relaxed resize-none"
                            />
                        </div>

                        {/* Verify Algorithm Select */}
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-ink">Algorithm</Label>
                            <div className="relative">
                                <select
                                    value={verifyAlgorithm}
                                    onChange={(e) => {
                                        const algorithm = HASH_ALGORITHMS.find(a => a.id === e.target.value);
                                        if (algorithm) setVerifyAlgorithm(algorithm.id);
                                        setIsMatch(null);
                                    }}
                                    className="field w-full appearance-none text-sm pr-10 cursor-pointer"
                                >
                                    {HASH_ALGORITHMS.map((algo) => (
                                        <option key={algo.id} value={algo.id}>
                                            {algo.name}
                                        </option>
                                    ))}
                                </select>
                                <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none"  weight="duotone"/>
                            </div>
                        </div>

                        {/* Hash to Verify Input */}
                        <div className="space-y-2">
                            <Label htmlFor="verify-hash" className="text-sm font-semibold text-ink">
                                Target Hash
                            </Label>
                            <Input
                                id="verify-hash"
                                value={verifyHash}
                                onChange={(e) => {
                                    setVerifyHash(e.target.value);
                                    const detected = detectAlgorithm(e.target.value);
                                    if (detected) setVerifyAlgorithm(detected);
                                    setIsMatch(null);
                                }}
                                placeholder="Paste hash here..."
                                className={cn(
                                    "bg-gray-50 focus:bg-white font-mono text-sm",
                                    verifyHash && isMatch !== null && (isMatch
                                        ? "border-success-500 focus:ring-success-500/20"
                                        : "border-error-500 focus:ring-error-500/20")
                                )}
                            />
                        </div>

                        <div className="pt-2 flex gap-2">
                            <Button
                                onClick={handleVerify}
                                disabled={isVerifying || !verifyText || !verifyHash}
                                className="flex-1 bg-ink hover:bg-primary-900 text-white shadow-sm transition-colors"
                            >
                                {isVerifying ? (
                                    <>
                                        <Lightning className="w-4 h-4 mr-2 animate-pulse"  weight="duotone"/>
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck className="w-4 h-4 mr-2"  weight="duotone"/>
                                        Verify Hash
                                    </>
                                )}
                            </Button>
                            <Button
                                onClick={handleReset}
                                variant="outline"
                                className="px-3 border-gray-200 hover:bg-gray-100"
                                title="Reset"
                            >
                                <ArrowCounterClockwise className="w-4 h-4"  weight="duotone"/>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* RIGHT PANEL: Results */}
                <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-75 border-l border-gray-100">
                    <div className="flex flex-col h-full justify-center">
                        {isVerifying ? (
                            <div className="flex flex-col items-center justify-center p-8 opacity-60">
                                <span className="relative flex h-8 w-8 mb-4">
                                    <span className="relative inline-flex rounded-full h-8 w-8 bg-primary-500 justify-center items-center">
                                        <Lightning className="w-4 h-4 text-white"  weight="duotone"/>
                                    </span>
                                </span>
                                <h3 className="text-sm font-semibold text-ink mb-1">Verifying...</h3>
                                <p className="text-xs text-gray-600">Comparing cryptographic signatures</p>
                            </div>
                        ) : isMatch !== null ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className={cn(
                                    "p-8 rounded-2xl border-2 text-center transition-colors duration-300 bg-white shadow-sm mx-auto w-full max-w-sm",
                                    isMatch
                                        ? "border-success-200 ring-4 ring-success-50"
                                        : "border-error-200 ring-4 ring-error-50"
                                )}
                            >
                                <div className={cn(
                                    "w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 shadow-sm",
                                    isMatch ? "bg-success-100 text-success-600" : "bg-error-100 text-error-600"
                                )}>
                                    {isMatch
                                        ? <ShieldCheck className="w-10 h-10"  weight="duotone"/>
                                        : <ShieldSlash className="w-10 h-10" />
                                    }
                                </div>

                                <h4 className={cn(
                                    "text-xl font-semibold mb-2 tracking-tight",
                                    isMatch ? "text-success-700" : "text-error-700"
                                )}>
                                    {isMatch ? "Match Confirmed" : "Match Failed"}
                                </h4>

                                <p className={cn(
                                    "text-sm font-medium leading-relaxed",
                                    isMatch ? "text-success-600/80" : "text-error-600/80"
                                )}>
                                    {isMatch
                                        ? "The provided hash is valid for the given text."
                                        : "The provided hash does not match the original text."
                                    }
                                </p>
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center text-center p-8 opacity-60">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                    <CheckCircle className="w-8 h-8 text-gray-400"  weight="duotone"/>
                                </div>
                                <h3 className="text-sm font-semibold text-ink mb-1">Ready to Verify</h3>
                                <p className="text-xs text-gray-600 max-w-50">Enter original text and the hash to compare them instantly.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
