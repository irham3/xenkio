// Run: npx jiti src/features/user-agent-checker/lib/ua-parser.selfcheck.ts
import assert from 'node:assert/strict';
import { parseUserAgent } from './ua-parser';

const summary = (ua: string, touchPoints?: number) => {
    const { browser, os, device, engine } = parseUserAgent(ua, touchPoints);
    return [browser.name, browser.majorVersion, os.name, os.version, device.type, engine.name].join('|');
};

const webkit = 'AppleWebKit/537.36 (KHTML, like Gecko)';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const win = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

const cases: [string, string][] = [
    [
        `${win} ${webkit} Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0`,
        'Microsoft Edge|130|Windows|10 / 11|Desktop|Blink',
    ],
    [`${win} ${webkit} Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0`, 'Opera|115|Windows|10 / 11|Desktop|Blink'],
    [`${win} ${webkit} Chrome/64.0 Safari/537.36 Edge/18.17763`, 'Microsoft Edge|18|Windows|10 / 11|Desktop|EdgeHTML'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0', 'Firefox|132|Linux||Desktop|Gecko'],
    [`${mac} Version/18.1 Safari/605.1.15`, 'Safari|18|macOS|10.15.7|Desktop|WebKit'],
    [`${mac} CriOS/130.0 Mobile/15E148 Safari/604.1`, 'Chrome|130|iPadOS||Tablet|WebKit'],
    [
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1',
        'Chrome|130|iOS|17.5|Mobile|WebKit',
    ],
    [
        `Mozilla/5.0 (Linux; Android 13; SM-S918B) ${webkit} SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36`,
        'Samsung Internet|25|Android|13|Mobile|Blink',
    ],
    [
        `Mozilla/5.0 (Linux; Android 14; Pixel Tablet) ${webkit} Chrome/130.0 Safari/537.36`,
        'Chrome|130|Android|14|Tablet|Blink',
    ],
    ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Googlebot|2|Unknown||Bot|Unknown'],
    ['not a user agent', 'Unknown||Unknown||Unknown|Unknown'],
];
for (const [ua, expected] of cases) assert.equal(summary(ua), expected, ua);

assert.equal(summary(`${mac} Version/18.1 Safari/605.1.15`, 5), 'Safari|18|iPadOS||Tablet|WebKit');

const cubot = parseUserAgent(
    `Mozilla/5.0 (Linux; Android 11; CUBOT NOTE 20 Build/RP1A) ${webkit} Chrome/130.0 Mobile Safari/537.36`,
);
assert.equal(cubot.isBot, false);
assert.equal(cubot.device.model, 'CUBOT NOTE 20');
assert.equal(
    parseUserAgent(`Mozilla/5.0 (Linux; Android 10; K) ${webkit} Chrome/130.0 Mobile Safari/537.36`).device.model,
    '',
);
assert.equal(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; ARM64)').cpu.architecture, 'arm64');

console.log('ua-parser ok');
