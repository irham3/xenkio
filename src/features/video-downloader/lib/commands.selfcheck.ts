// Run: npx jiti src/features/video-downloader/lib/commands.selfcheck.ts
import assert from 'node:assert/strict';
import { buildCommand, parseLinks, type CommandRequest } from './commands';

const base: CommandRequest = {
    system: 'mac',
    mode: 'video',
    quality: 'best',
    links: '',
    login: false,
    browser: 'chrome',
};

const parsed = parseLinks(
    'https://youtu.be/abc\nhttps://www.tiktok.com/@a/video/1\nhttps://evil.com/youtube.com\nnot a link\nhttps://notyoutube.com/x\njavascript:alert(1)',
);
assert.deepEqual(
    parsed.urls.map((u) => u.platform),
    ['YouTube', 'TikTok'],
);
assert.equal(parsed.rejected.length, 4);

assert.equal(buildCommand(base), '');
assert.equal(
    buildCommand({ ...base, links: 'https://youtu.be/abc' }),
    "yt-dlp -f 'bv*+ba/b' --merge-output-format mp4 --no-playlist -- 'https://youtu.be/abc'",
);
assert.match(
    buildCommand({ ...base, quality: '720', links: 'https://youtu.be/abc' }),
    /'bv\*\[height<=720\]\+ba\/b\[height<=720\]'/,
);
assert.match(buildCommand({ ...base, mode: 'audio', links: 'https://youtu.be/abc' }), /^yt-dlp -x --audio-format mp3 /);
assert.match(
    buildCommand({ ...base, login: true, browser: 'firefox', links: 'https://www.instagram.com/reel/x/' }),
    /--cookies-from-browser firefox /,
);
// An unknown browser name must not reach the shell.
assert.match(
    buildCommand({ ...base, login: true, browser: 'x; rm -rf ~', links: 'https://youtu.be/abc' }),
    /--cookies-from-browser chrome /,
);
// A quote in the address cannot end the quoted string.
const quoted = buildCommand({ ...base, links: "https://youtu.be/a'b" });
assert.ok(quoted.endsWith("'https://youtu.be/a'\\''b'"), quoted);
assert.match(buildCommand({ ...base, system: 'windows', links: 'https://youtu.be/abc' }), /-f 'bv\*\+ba\/b'/);

console.log('ok: video-downloader commands');
