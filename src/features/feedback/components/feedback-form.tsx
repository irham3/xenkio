'use client';

import { usePathname } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
    Bug,
    Lightbulb,
    ChatText,
    CheckCircle,
    PaperPlaneTilt,
    CaretDown,
    SquaresFour,
    SpinnerGap,
} from '@phosphor-icons/react/dist/ssr';
import { motion, useReducedMotion } from 'motion/react';
import { ToolIcon } from '@/components/icons/ki';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TOOLS } from '@/data/tools';
import { track } from '@/lib/analytics';
import { submitFeedback } from '../actions/submit-feedback';

const categories = [
    { name: 'General', label: 'Your message', icon: ChatText, prompt: 'What worked well? What could we improve?' },
    { name: 'Bug', label: 'What went wrong?', icon: Bug, prompt: 'Tell us what you tried and what you expected.' },
    { name: 'Idea', label: 'What would you add?', icon: Lightbulb, prompt: 'How would you use it?' },
];
const tools = TOOLS.filter((tool) => !tool.isComingSoon).sort((a, b) => a.title.localeCompare(b.title, 'en'));

function deviceSummary() {
    const browser = /Edg\//.test(navigator.userAgent)
        ? 'Edge'
        : (/Firefox|Chrome|Safari/.exec(navigator.userAgent)?.[0] ?? 'Other browser');
    return browser + ' · ' + (matchMedia('(pointer: coarse)').matches ? 'Touch input' : 'Fine pointer');
}

interface Props {
    onSent: () => void;
    close: () => void;
}

export function FeedbackForm({ onSent, close }: Props) {
    const [pending, setPending] = useState(false);
    const reduced = useReducedMotion();
    const path = usePathname().replace(/\/$/, '');
    const [tool, setTool] = useState(() => tools.find((item) => item.href === path));
    const [category, setCategory] = useState(categories[0]);
    const [message, setMessage] = useState('');
    const [device] = useState(deviceSummary);
    const [status, setStatus] = useState<'idle' | Awaited<ReturnType<typeof submitFeedback>>>('idle');
    const [id, setId] = useState('');
    const [invalid, setInvalid] = useState(false);

    async function send(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        if (data.get('hp_field')) return;
        if (message.trim().length < 2) {
            setInvalid(true);
            event.currentTarget.querySelector('textarea')?.focus();
            return;
        }
        const requestId =
            id ||
            Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join(
                '',
            );
        setId(requestId);
        setPending(true);
        setStatus('idle');
        const result = await submitFeedback({
            id: requestId,
            category: category.name,
            feedback: message.trim(),
            email: String(data.get('email')).trim(),
            tool: String(data.get('tool')),
            device: data.has('device') ? device : '',
        });
        setPending(false);
        setStatus(result);
        track('feedback_submitted', { kind: category.name, result });
        if (result === 'sent') onSent();
    }

    if (status === 'sent')
        return (
            <motion.div
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
            >
                <div role="status" className="flex items-start gap-3 border-y border-dashed border-gray-300 py-5">
                    <CheckCircle aria-hidden="true" weight="duotone" className="size-9 shrink-0 text-brand" />
                    <div>
                        <p className="text-lg font-semibold">Thanks for taking the time.</p>
                        <p className="text-gray-600">We saved your feedback about {tool?.title ?? 'Xenkio'}.</p>
                    </div>
                </div>
                <Button autoFocus className="w-full" onClick={close}>
                    Done
                </Button>
            </motion.div>
        );

    return (
        <form
            onSubmit={send}
            onChange={() => {
                setId('');
                setStatus('idle');
            }}
        >
            <fieldset disabled={pending} className="min-w-0 space-y-3 text-sm sm:space-y-4">
                <input type="text" name="hp_field" hidden autoComplete="off" />
                <label className="relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-washi px-3 py-2 hover:bg-washi-deep focus-within:outline-2 focus-within:outline-brand">
                    {tool ? (
                        <ToolIcon slug={tool.slug} categoryId={tool.categoryId} size={34} />
                    ) : (
                        <SquaresFour aria-hidden="true" weight="duotone" className="size-8 text-brand" />
                    )}
                    <span className="min-w-0 flex-1">
                        <span className="block text-xs text-gray-600">Related tool</span>
                        <span className="block truncate text-base font-semibold">
                            {tool?.title ?? 'Xenkio in general'}
                        </span>
                    </span>
                    <CaretDown aria-hidden="true" className="size-4" weight="bold" />
                    <select
                        aria-label="Related tool"
                        name="tool"
                        value={tool?.title ?? ''}
                        onChange={(event) => setTool(tools.find((item) => item.title === event.target.value))}
                        className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
                    >
                        <option value="">Xenkio in general</option>
                        {tools.map((item) => (
                            <option key={item.slug}>{item.title}</option>
                        ))}
                    </select>
                </label>
                <fieldset className="flex gap-1 border-b border-gray-200">
                    <legend className="sr-only">Feedback type</legend>
                    {categories.map((item) => (
                        <label
                            key={item.name}
                            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 border-transparent font-medium text-gray-600 hover:text-ink has-checked:border-brand has-checked:font-semibold has-checked:text-brand has-focus-visible:outline-2 has-focus-visible:outline-brand"
                        >
                            <input
                                className="sr-only"
                                type="radio"
                                name="category"
                                value={item.name}
                                checked={category === item}
                                onChange={() => setCategory(item)}
                            />
                            <item.icon
                                aria-hidden="true"
                                className="size-5"
                                weight={category === item ? 'fill' : 'regular'}
                            />
                            {item.name}
                        </label>
                    ))}
                </fieldset>
                <div>
                    <label className="block space-y-2">
                        <span className="flex items-baseline justify-between gap-2 font-semibold">
                            {category.label}
                            <span
                                aria-hidden="true"
                                className="shrink-0 text-xs font-normal tabular-nums text-gray-600"
                            >
                                {message.length} / 2000
                            </span>
                        </span>
                        <Textarea
                            required
                            maxLength={2000}
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value);
                                setInvalid(false);
                            }}
                            aria-invalid={invalid || undefined}
                            aria-describedby={invalid ? 'message-error' : undefined}
                            placeholder={category.prompt}
                            className="min-h-24 rounded-xl border-gray-300 text-base shadow-none focus-visible:ring-brand user-invalid:border-destructive aria-invalid:border-destructive sm:min-h-28"
                        />
                    </label>
                    {invalid && (
                        <p id="message-error" role="alert" className="mt-1 text-error-700">
                            Enter at least two characters.
                        </p>
                    )}
                </div>
                <label className="block font-semibold">
                    Email <span className="font-normal text-gray-600">(optional, for replies)</span>
                    <Input
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        pattern=".+@.+\..+"
                        placeholder="you@example.com"
                        className="mt-2 text-base font-normal focus-visible:ring-brand user-invalid:border-destructive"
                    />
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                    <input type="checkbox" name="device" className="size-4 shrink-0 accent-brand" />
                    <span>
                        Include browser details <span className="text-gray-600">({device})</span>
                    </span>
                </label>
                {status === 'unknown' && (
                    <p role="alert">We couldn’t verify that your feedback was saved. Retrying may send it twice.</p>
                )}
                {status === 'failed' && (
                    <p role="alert" className="text-error-700">
                        Delivery unconfirmed. Your draft is here.
                    </p>
                )}
                <Button type="submit" className="w-full gap-2 text-base" disabled={pending}>
                    {pending ? (
                        <SpinnerGap aria-hidden="true" className="size-5 motion-safe:animate-spin" />
                    ) : (
                        <PaperPlaneTilt aria-hidden="true" weight="fill" className="size-4" />
                    )}
                    {pending ? 'Sending…' : status !== 'idle' ? 'Try again' : 'Send feedback'}
                </Button>
                <p className="text-center text-[0.8125rem] leading-snug text-gray-600">
                    Sent via Google Apps Script without files or tool inputs.
                </p>
            </fieldset>
        </form>
    );
}
