'use client';

import { useState, useSyncExternalStore } from 'react';
import { ArrowsClockwise, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listOllamaModels } from '../lib/ollama';

const noSubscription = () => () => {};

interface OllamaPanelProps {
    model: string;
    onChange: (model: string) => void;
    disabled?: boolean;
}

type State = { step: 'idle' | 'checking' | 'failed' } | { step: 'ready'; models: string[] };

export function OllamaPanel({ model, onChange, disabled }: OllamaPanelProps) {
    const [state, setState] = useState<State>({ step: 'idle' });
    const origin = useSyncExternalStore(
        noSubscription,
        () => window.location.origin,
        () => 'https://xenkio.com',
    );

    const connect = async () => {
        setState({ step: 'checking' });
        try {
            const models = await listOllamaModels();
            setState({ step: 'ready', models });
            if (models.length > 0 && !models.includes(model)) onChange(models[0]);
        } catch {
            setState({ step: 'failed' });
        }
    };

    return (
        <div className="space-y-2 text-sm">
            <Button variant="outline" size="sm" onClick={connect} disabled={disabled || state.step === 'checking'}>
                <ArrowsClockwise className="mr-2 size-4" weight="bold" />
                {state.step === 'checking' ? 'Connecting…' : model ? 'Refresh models' : 'Connect to Ollama'}
            </Button>
            {state.step === 'ready' && state.models.length > 0 && (
                <>
                    <p role="status" className="flex items-center gap-1.5 text-success-700">
                        <CheckCircle className="size-4" weight="bold" aria-hidden="true" />
                        Connected
                    </p>
                    <Select value={model} onValueChange={onChange} disabled={disabled}>
                        <SelectTrigger
                            className="h-11 rounded-xl border-gray-300 bg-surface text-ink"
                            aria-label="Ollama model"
                        >
                            <SelectValue placeholder="Choose a model" />
                        </SelectTrigger>
                        <SelectContent className="z-[100] border bg-surface text-ink shadow-medium">
                            {state.models.map((name) => (
                                <SelectItem key={name} value={name}>
                                    {name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </>
            )}
            {state.step === 'idle' && model && <p className="text-gray-600">Using {model}</p>}
            {state.step === 'ready' && state.models.length === 0 && (
                <p role="status" className="text-gray-600">
                    Ollama is running but has no text model. Get one with{' '}
                    <code className="break-all font-mono text-ink">ollama pull gemma3:12b</code>.
                </p>
            )}
            {state.step === 'failed' && (
                <div role="alert" className="space-y-2 rounded-xl bg-washi-deep p-3 text-gray-700">
                    <p>
                        Could not reach Ollama. Check that it is installed and allows this site. Quit Ollama, then run:
                    </p>
                    <code className="block break-all font-mono text-ink">OLLAMA_ORIGINS={origin} ollama serve</code>
                    <p>
                        If the browser asks to reach apps on this device, allow it. Safari blocks this connection; use
                        Chrome, Edge or Firefox.
                    </p>
                </div>
            )}
        </div>
    );
}
