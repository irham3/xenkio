import { describe, expect, it } from 'vitest';
import { exportLocalData, importLocalData, listLocalData, parseLocalDataImport, removeLocalData } from './local-data';

class MemoryStorage implements Storage {
    private map = new Map<string, string>();
    get length() {
        return this.map.size;
    }
    clear() {
        this.map.clear();
    }
    getItem(key: string) {
        return this.map.get(key) ?? null;
    }
    key(index: number) {
        return [...this.map.keys()][index] ?? null;
    }
    removeItem(key: string) {
        this.map.delete(key);
    }
    setItem(key: string, value: string) {
        this.map.set(key, value);
    }
}

function seeded() {
    const storage = new MemoryStorage();
    storage.setItem('xenkio-timer-v1', '{"a":1}');
    storage.setItem('totp-authenticator-accounts', '[{"secret":"X"}]');
    storage.setItem('xenkio-offline-pack', '[]');
    storage.setItem('something-else', 'x');
    return storage;
}

describe('local data', () => {
    it('lists known keys first and flags secrets and unknown keys', () => {
        const list = listLocalData(seeded());
        expect(list.at(-1)).toMatchObject({ key: 'something-else', known: false });
        expect(list.find((e) => e.key === 'totp-authenticator-accounts')?.sensitive).toBe(true);
    });

    it('exports without secrets or non-portable keys unless asked', () => {
        const plain = JSON.parse(exportLocalData(seeded(), { includeSensitive: false })).entries;
        expect(Object.keys(plain)).toEqual(['xenkio-timer-v1']);
        const full = JSON.parse(exportLocalData(seeded(), { includeSensitive: true })).entries;
        expect(Object.keys(full).sort()).toEqual(['totp-authenticator-accounts', 'xenkio-timer-v1']);
    });

    it('imports only known portable keys and rejects other files', () => {
        const file = JSON.stringify({
            app: 'xenkio-local-data',
            version: 1,
            entries: { 'xenkio-timer-v1': '{}', 'xenkio-offline-pack': '[]', evil: 'x', 'xenkio-uuid-history': 5 },
        });
        const parsed = parseLocalDataImport(file);
        expect(parsed).toEqual({ ok: true, entries: { 'xenkio-timer-v1': '{}' } });
        expect(parseLocalDataImport('{"app":"other"}').ok).toBe(false);
        expect(parseLocalDataImport('nope').ok).toBe(false);
    });

    it('round-trips and removes', () => {
        const source = seeded();
        const parsed = parseLocalDataImport(exportLocalData(source, { includeSensitive: true }));
        if (!parsed.ok) throw new Error(parsed.reason);
        const target = new MemoryStorage();
        expect(importLocalData(target, parsed.entries).saved).toBe(2);
        removeLocalData(target, ['xenkio-timer-v1']);
        expect(target.getItem('xenkio-timer-v1')).toBeNull();
    });
});
