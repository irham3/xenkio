import { expect, it, vi } from 'vitest';

it('gives an older browser the missing built-ins before the app runs', async () => {
    const withResolvers = Object.getOwnPropertyDescriptor(Promise, 'withResolvers')!;
    Reflect.deleteProperty(Promise, 'withResolvers');
    vi.resetModules();

    await import('./instrumentation-client');

    expect(Promise.withResolvers).toBeTypeOf('function');
    Object.defineProperty(Promise, 'withResolvers', withResolvers);
});
