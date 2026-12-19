import { z } from 'zod';

const endpoint =
    process.env.NEXT_PUBLIC_FEEDBACK_API_URL ||
    'https://script.google.com/macros/s/AKfycbw5Z91nv1-t1pw2KD3Wr1IW-Hxsf5lphaPCODLpIN9HRC7p223w73WiRKQ4ub3n3P8g/exec';

const receipt = z.object({ success: z.boolean() });

export interface Feedback {
    id: string;
    category: string;
    tool: string;
    feedback: string;
    email: string;
    device: string;
}

export async function submitFeedback(input: Feedback) {
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            referrerPolicy: 'no-referrer',
            credentials: 'omit',
            signal: AbortSignal.timeout(20000),
            body: JSON.stringify({
                ...input,
                timestamp: new Date().toISOString(),
                source: 'xenkio_web',
            }),
        });
        if (!response.ok) return 'failed';
        const result = receipt.safeParse(await response.json().catch(() => null));
        if (!result.success) return 'unknown';
        return result.data.success ? 'sent' : 'failed';
    } catch {
        return 'failed';
    }
}
