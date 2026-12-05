import { describe, expect, it } from 'vitest';
import { buildCommand, parseLinks, type CommandRequest } from './commands';

const base: CommandRequest = {
    system: 'mac',
    mode: 'video',
    quality: 'best',
    links: '',
    login: false,
    browser: 'chrome',
};

describe('yt-dlp command builder', () => {
    it('accepts only http(s) links on the supported sites', () => {
        const { urls, rejected } = parseLinks(
            'https://youtu.be/abc\nhttps://evil.com/youtube.com\njavascript:alert(1)\nhttps://notyoutube.com/x',
        );
        expect(urls.map((u) => u.platform)).toEqual(['YouTube']);
        expect(rejected).toHaveLength(3);
    });

    it('builds nothing without a valid link and quotes shell metacharacters', () => {
        expect(buildCommand(base)).toBe('');
        expect(buildCommand({ ...base, links: "https://youtu.be/a'b" })).toMatch(/'https:\/\/youtu\.be\/a'\\''b'$/);
        expect(buildCommand({ ...base, system: 'windows', links: "https://youtu.be/a'b" })).toMatch(
            /'https:\/\/youtu\.be\/a''b'$/,
        );
    });

    it('never lets an unknown browser name reach the shell', () => {
        expect(buildCommand({ ...base, login: true, browser: 'x; rm -rf ~', links: 'https://youtu.be/abc' })).toContain(
            '--cookies-from-browser chrome ',
        );
    });
});
