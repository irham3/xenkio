import { describe, expect, it } from 'vitest';
import { commandPatch, cycleCase, textShortcut } from './text-format';
import type { TextItem } from '../types';

const key = (k: string, extra: Partial<Parameters<typeof textShortcut>[0]> = {}) =>
    textShortcut({ key: k, code: '', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, ...extra });

const item = {
    kind: 'text',
    id: 'a',
    pageIndex: 0,
    box: { x: 0, y: 0, width: 10, height: 10, rotation: 0 },
    text: 'one\ntwo',
    size: 12,
    color: '#000',
    family: 'sans',
    bold: false,
    italic: false,
} satisfies TextItem;

describe('text shortcuts', () => {
    it('maps the Word keys', () => {
        expect(key('b')).toBe('bold');
        expect(key('i')).toBe('italic');
        expect(key('e')).toBe('align-center');
        expect(key('x', { shiftKey: true })).toBe('strike');
        expect(key('>', { shiftKey: true, code: 'Period' })).toBe('size-up');
        expect(key('b', { ctrlKey: false })).toBeNull();
        expect(key('c')).toBeNull();
    });
});

describe('text commands', () => {
    it('toggles bold but leaves an added font alone', () => {
        expect(commandPatch(item, 'bold')).toEqual({ bold: true });
        expect(commandPatch({ ...item, family: 'custom:1' }, 'bold')).toEqual({});
    });

    it('adds and removes list markers per line', () => {
        const bulleted = commandPatch(item, 'bullets').text!;
        expect(bulleted).toBe('• one\n• two');
        expect(commandPatch({ ...item, text: bulleted }, 'bullets').text).toBe('one\ntwo');
        expect(commandPatch(item, 'numbers').text).toBe('1. one\n2. two');
    });

    it('steps the size through the usual sizes and cycles case', () => {
        expect(commandPatch(item, 'size-up').size).toBe(14);
        expect(commandPatch(item, 'size-down').size).toBe(11);
        expect(cycleCase('Hello world')).toBe('HELLO WORLD');
        expect(cycleCase('HELLO WORLD')).toBe('hello world');
        expect(cycleCase('hello world')).toBe('Hello World');
        expect(cycleCase('Hello World')).toBe('HELLO WORLD');
    });
});
