import { afterEach, expect, it, vi } from 'vitest';
import { submitFeedback } from './submit-feedback';

afterEach(() => {
    vi.unstubAllGlobals();
});

it('requires a positive receipt before reporting that feedback was saved', async () => {
    const request = vi
        .fn()
        .mockResolvedValueOnce(new Response('OK'))
        .mockResolvedValueOnce(Response.json({ success: false }))
        .mockResolvedValueOnce(Response.json({ success: true }));
    vi.stubGlobal('fetch', request);
    const draft = { id: 'a'.repeat(32), category: 'Idea', tool: '', feedback: 'Add a shortcut', email: '', device: '' };
    expect(await submitFeedback(draft)).toBe('unknown');
    expect(await submitFeedback(draft)).toBe('failed');
    expect(await submitFeedback(draft)).toBe('sent');
});
