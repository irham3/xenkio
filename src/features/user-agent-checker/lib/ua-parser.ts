import type { ParsedUserAgent, BrowserInfo, OsInfo, DeviceInfo, EngineInfo, CpuInfo } from '../types';

// "CUBOT" is a phone maker, not a bot.
const BOT =
    /(?<!cu)bot(?![a-z0-9])|crawl|spider|slurp|facebookexternalhit|HeadlessChrome|Lighthouse|WhatsApp\/|ChatGPT-User|Mediapartners-Google|^(?:curl|Wget|python-requests|Go-http-client)\//i;
const BOT_NAME =
    /([\w.-]*(?:(?<!cu)bot(?![a-z0-9])|crawl|spider|slurp)[\w.-]*|facebookexternalhit|HeadlessChrome|Chrome-Lighthouse|WhatsApp|ChatGPT-User|Mediapartners-Google|curl|Wget|python-requests|Go-http-client)(?:\/([\d.]+))?/i;

// Order matters: most browsers also claim to be Chrome and Safari.
const BROWSERS: [RegExp, string][] = [
    [/(?:Edg|Edge|EdgA|EdgiOS)\/([\d.]+)/, 'Microsoft Edge'],
    [/Opera Mini\/([\d.]+)/, 'Opera Mini'],
    [/(?:OPR|OPiOS|OPT)\/([\d.]+)/, 'Opera'],
    [/Opera.*Version\/([\d.]+)/, 'Opera'],
    [/Opera[ /]([\d.]+)/, 'Opera'],
    [/SamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
    [/UCBrowser\/([\d.]+)/, 'UC Browser'],
    [/YaBrowser\/([\d.]+)/, 'Yandex Browser'],
    [/Brave\/([\d.]+)/, 'Brave'],
    [/Vivaldi\/([\d.]+)/, 'Vivaldi'],
    [/Whale\/([\d.]+)/, 'Naver Whale'],
    [/MiuiBrowser\/([\d.]+)/, 'Mi Browser'],
    [/HuaweiBrowser\/([\d.]+)/, 'Huawei Browser'],
    [/(?:DuckDuckGo|Ddg)\/([\d.]+)/, 'DuckDuckGo'],
    [/Silk\/([\d.]+)/, 'Amazon Silk'],
    [/Instagram ([\d.]+)/, 'Instagram in-app browser'],
    [/FBAV\/([\d.]+)/, 'Facebook in-app browser'],
    [/\bLine\/([\d.]+)/, 'LINE in-app browser'],
    [/GSA\/([\d.]+)/, 'Google app'],
    [/Electron\/([\d.]+)/, 'Electron'],
    [/; wv\).*Chrome\/([\d.]+)/, 'Android WebView'],
    [/(?:Chrome|CriOS)\/([\d.]+)/, 'Chrome'],
    [/(?:Firefox|FxiOS)\/([\d.]+)/, 'Firefox'],
    [/Android.*Version\/([\d.]+).*Safari\//, 'Android Browser'],
    // The Safari/ token is a WebKit build number; the release is in Version/.
    [/Version\/([\d.]+).*Safari\//, 'Safari'],
    [/Safari\/()/, 'Safari'],
    [/MSIE ([\d.]+)/, 'Internet Explorer'],
    [/Trident.*rv:([\d.]+)/, 'Internet Explorer'],
    [/(?:iPhone|iPad|iPod).*AppleWebKit()/, 'iOS WebView'],
];

function toBrowser(name: string, version = ''): BrowserInfo {
    return { name, version, majorVersion: version.split('.')[0] };
}

function parseBrowser(ua: string): BrowserInfo {
    for (const [regex, name] of BROWSERS) {
        const match = ua.match(regex);
        if (match) return toBrowser(name, match[1]);
    }
    return toBrowser('Unknown');
}

const WINDOWS_VERSIONS: Record<string, string> = {
    '10.0': '10 / 11',
    '6.3': '8.1',
    '6.2': '8',
    '6.1': '7',
    '6.0': 'Vista',
    '5.1': 'XP',
    '5.0': '2000',
};

// iPadOS Safari and iPad browsers in desktop mode introduce themselves as a Mac.
function isDesktopModeIpad(ua: string, touchPoints: number): boolean {
    return /Macintosh/.test(ua) && (/CriOS|FxiOS|EdgiOS|Mobile\//.test(ua) || touchPoints > 1);
}

function parseOs(ua: string, desktopIpad: boolean): OsInfo {
    const version = (regex: RegExp) => ua.match(regex)?.[1]?.replace(/_/g, '.') ?? '';
    const os = (name: string, v = ''): OsInfo => ({ name, version: v });

    if (/Windows Phone/.test(ua)) return os('Windows Phone', version(/Windows Phone(?: OS)? ([\d.]+)/));
    if (/HarmonyOS/.test(ua)) return os('HarmonyOS');
    if (/Android/.test(ua)) return os('Android', version(/Android[ /-]([\d.]+)/));
    if (desktopIpad) return os('iPadOS');
    if (/iPad/.test(ua)) return os('iPadOS', version(/OS (\d+(?:_\d+)*)/));
    if (/iPhone|iPod/.test(ua)) return os('iOS', version(/OS (\d+(?:_\d+)*)/));
    if (/Mac OS X|Macintosh/.test(ua)) return os('macOS', version(/Mac OS X (\d+(?:[_.]\d+)*)/));
    if (/Windows/.test(ua)) return os('Windows', WINDOWS_VERSIONS[version(/Windows NT ([\d.]+)/)] ?? '');
    if (/CrOS/.test(ua)) return os('ChromeOS', version(/CrOS \S+ ([\d.]+)/));
    if (/KaiOS/i.test(ua)) return os('KaiOS', version(/KaiOS\/([\d.]+)/i));
    const other = ua.match(/Ubuntu|Fedora|Debian|FreeBSD|OpenBSD|Linux/)?.[0];
    return os(other ?? 'Unknown');
}

function parseAndroidModel(ua: string): string {
    // Model names may contain their own brackets, as in "moto g(30)".
    const platform = ua.match(/\(Linux;[^()]*?Android[^;()]*;((?:[^()]|\([^()]*\))*)\)/)?.[1] ?? '';
    const model = platform
        .split(';')
        .map((part) => part.replace(/\s*Build\/.*$/, '').trim())
        .find((part) => part && !/^(?:wv|U|K|Mobile|Tablet|rv:.*|[a-z]{2}[-_][a-zA-Z]{2})$/.test(part));
    return model ?? '';
}

function parseDevice(ua: string, os: OsInfo): DeviceInfo {
    const device = (type: DeviceInfo['type'], brand = '', model = ''): DeviceInfo => ({ type, brand, model });

    if (os.name === 'iPadOS') return device('Tablet', 'Apple', ua.match(/iPad\d+,\d+/)?.[0] ?? 'iPad');
    if (os.name === 'iOS') return device('Mobile', 'Apple', /iPod/.test(ua) ? 'iPod' : 'iPhone');
    if (os.name === 'Windows Phone') return device('Mobile', 'Microsoft', 'Windows Phone');
    if (os.name === 'Android') {
        // Android phones say "Mobile"; tablets leave it out.
        const tablet = /Tablet|SM-[TXP]\d|Silk|Kindle/.test(ua) || !/Mobile|Opera Mini/.test(ua);
        return device(tablet ? 'Tablet' : 'Mobile', '', parseAndroidModel(ua));
    }
    if (/Tablet|PlayBook/.test(ua)) return device('Tablet');
    if (/Mobile|webOS|BlackBerry|IEMobile|Opera Mini|KaiOS/.test(ua)) return device('Mobile');
    return device(os.name === 'Unknown' ? 'Unknown' : 'Desktop');
}

const ENGINES: [RegExp, string][] = [
    [/Presto\/([\d.]+)/, 'Presto'],
    [/Trident\/([\d.]+)/, 'Trident'],
    [/Edge\/([\d.]+)/, 'EdgeHTML'],
    [/(?:Chrome|Chromium)\/([\d.]+)/, 'Blink'],
    [/AppleWebKit\/([\d.]+)/, 'WebKit'],
    [/rv:([\d.]+)\) Gecko\/\d/, 'Gecko'],
];

function parseEngine(ua: string): EngineInfo {
    for (const [regex, name] of ENGINES) {
        const match = ua.match(regex);
        if (match) return { name, version: match[1] };
    }
    return { name: 'Unknown', version: '' };
}

const ARCHITECTURES: [RegExp, string][] = [
    [/\b(?:arm64|aarch64)\b/i, 'arm64'],
    [/\bia64\b/i, 'ia64'],
    [/WOW64|Win64|x86_64|x86-64|\bx64\b|amd64/i, 'amd64'],
    [/\barm(?:v\d\w*)?\b/i, 'arm'],
    [/\bi[3-6]86\b|i86pc|\bx86\b/i, 'ia32'],
    [/sparc64/i, 'sparc64'],
    [/mips/i, 'mips'],
];

function parseCpu(ua: string): CpuInfo {
    return { architecture: ARCHITECTURES.find(([regex]) => regex.test(ua))?.[1] ?? 'Unknown' };
}

/** What the string cannot tell, because browsers now freeze parts of it. */
function parseNotes(ua: string, desktopIpad: boolean): string[] {
    const notes: string[] = [];
    if (desktopIpad) notes.push('This iPad introduces itself as a Mac, so its iPadOS version is hidden.');
    else if (/Mac OS X 10[_.]15/.test(ua)) {
        notes.push('Browsers on macOS report 10.15 and Intel on newer systems and Apple silicon too.');
    }
    if (/Android 10; K\)/.test(ua))
        notes.push('The Android version and device model are placeholders sent by this browser.');
    if (/Windows NT 10\.0/.test(ua)) notes.push('Windows 10 and 11 send the same version number.');
    return notes;
}

/** `touchPoints` is navigator.maxTouchPoints, known only for the visitor's own browser. */
export function parseUserAgent(ua: string, touchPoints = 0): ParsedUserAgent {
    const desktopIpad = isDesktopModeIpad(ua, touchPoints);
    const os = parseOs(ua, desktopIpad);
    const isBot = BOT.test(ua);
    const bot = isBot ? ua.match(BOT_NAME) : null;
    const device: DeviceInfo = isBot ? { type: 'Bot', brand: '', model: '' } : parseDevice(ua, os);

    return {
        raw: ua,
        browser: bot ? toBrowser(bot[1], bot[2]) : parseBrowser(ua),
        os,
        device,
        engine: parseEngine(ua),
        cpu: parseCpu(ua),
        notes: parseNotes(ua, desktopIpad),
        isBot,
        isMobile: device.type === 'Mobile',
        isTablet: device.type === 'Tablet',
        isDesktop: device.type === 'Desktop',
    };
}
