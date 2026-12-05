export type System = 'mac' | 'windows';
export type OriginAction = 'keep' | 'remove' | 'set';

export interface CommandRequest {
    system: System;
    filename: string;
    /** Local wall clock as a datetime-local input gives it, or empty to leave the date alone. */
    created: string;
    modified: string;
    origin: OriginAction;
    url: string;
}

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/;

// A newline in a name or address would start a second command.
const oneLine = (text: string) => text.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, '');

const shellQuote = (text: string) => "'" + text.split("'").join("'\\''") + "'";

// PowerShell also closes a single-quoted string on typographic quotes.
const powerShellQuote = (text: string) => `'${text.replace(/['\u2018\u2019\u201a\u201b]/g, '$&$&')}'`;

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function macCommands({ filename, created, modified, origin, url }: CommandRequest): string[] {
    const name = oneLine(filename);
    // The prefix keeps a name that starts with a dash from being read as an option.
    const path = shellQuote(name.startsWith('/') ? name : `./${name}`);
    const attribute = 'com.apple.metadata:kMDItemWhereFroms';
    const lines: string[] = [];
    if (origin === 'remove') lines.push(`xattr -d ${attribute} ${path}`);
    if (origin === 'set' && url) {
        const plist = `<plist version="1.0"><array><string>${escapeXml(oneLine(url))}</string></array></plist>`;
        lines.push(`xattr -w ${attribute} ${shellQuote(plist)} ${path}`);
    }
    // Modified goes first: setting it earlier than the creation date moves the creation date too.
    const m = DATE_INPUT.exec(modified);
    if (m) lines.push(`touch -m -t ${m[1]}${m[2]}${m[3]}${m[4]}${m[5]}.${m[6] ?? '00'} ${path}`);
    const c = DATE_INPUT.exec(created);
    if (c) lines.push(`SetFile -d '${c[2]}/${c[3]}/${c[1]} ${c[4]}:${c[5]}:${c[6] ?? '00'}' ${path}`);
    return lines;
}

function windowsCommands({ filename, created, modified, origin, url }: CommandRequest): string[] {
    const path = powerShellQuote(oneLine(filename));
    const lines: string[] = [];
    // Origin goes first: writing the stream updates the modified date.
    if (origin === 'remove') lines.push(`Unblock-File -LiteralPath ${path}`);
    if (origin === 'set' && url) {
        const host = powerShellQuote(`HostUrl=${oneLine(url)}`);
        lines.push(
            `Set-Content -LiteralPath ${path} -Stream Zone.Identifier -Value '[ZoneTransfer]','ZoneId=3',${host}`,
        );
    }
    for (const [property, input] of [
        ['LastWriteTime', modified],
        ['CreationTime', created],
    ]) {
        const d = DATE_INPUT.exec(input);
        if (d)
            lines.push(
                `(Get-Item -LiteralPath ${path}).${property} = [datetime]'${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:${d[6] ?? '00'}'`,
            );
    }
    return lines;
}

export function buildCommands(request: CommandRequest): string {
    if (!oneLine(request.filename).trim()) return '';
    return (request.system === 'mac' ? macCommands(request) : windowsCommands(request)).join('\n');
}
