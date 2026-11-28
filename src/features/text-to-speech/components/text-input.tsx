"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, Trash, Check } from '@phosphor-icons/react/dist/ssr';
import { toast } from "sonner";

interface TextInputProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}

export function TextInput({ value, onChange, disabled }: TextInputProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            toast.success("Text copied to clipboard");
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Failed to copy text");
        }
    };

    const handleClear = () => {
        onChange("");
        toast.info("Text cleared");
    };

    return (
        <div className="panel flex w-full flex-1 flex-col gap-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-ink">Text</h2>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleCopy}
                        disabled={!value}
                    >
                        {copied ? (
                            <Check className="h-4 w-4 mr-2"  weight="duotone"/>
                        ) : (
                            <Copy className="h-4 w-4 mr-2"  weight="duotone"/>
                        )}
                        {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button
                        variant="ghost"
                        onClick={handleClear}
                        disabled={!value}
                        className="text-error-600 hover:bg-error-50 hover:text-error-600"
                    >
                        <Trash className="h-4 w-4 mr-2"  weight="duotone"/>
                        Clear
                    </Button>
                </div>
            </div>

            <textarea
                aria-label="Text to speak"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Type or paste your text here..."
                className="field min-h-[20rem] flex-1 resize-none text-base leading-relaxed disabled:bg-washi"
                disabled={disabled}
            />

            <div className="text-right text-xs text-gray-600">
                {value.length} characters | {value.split(/\s+/).filter(Boolean).length} words
            </div>
        </div>
    );
}
