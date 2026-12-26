import { homedir } from 'node:os';
import { parse } from 'node:path';
import { parseArgs, type ParseArgsConfig } from 'node:util';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { version } from '../package.json';
import { folderFiles, localFiles, STDIN } from './files';
import { createServer } from './mcp';
import { optionsOf } from './options';
import { TOOLS, type Tool } from './tools';

/** Text tools do not need a file: they take the text as an option or from standard input. */
const isFileOptional = ({ schema }: Tool) => schema.shape.input?.safeParse(undefined).success ?? false;

function toolHelp(tool: Tool): string {
    const files = 'inputs' in tool.schema.shape ? '<files...>' : isFileOptional(tool) ? '[file]' : '<file>';
    const rows = optionsOf(tool)
        .filter(({ positional }) => !positional)
        .map(({ flag, help }) => `  ${(flag === 'output' ? '-o, --output' : `--${flag}`).padEnd(20)}${help}`);
    return [
        `${tool.title}: ${tool.description}`,
        `Usage: xenkio ${tool.command} ${files} [options]`,
        ['Options:', ...rows, `  ${'-f, --force'.padEnd(20)}Replace files that already exist`].join('\n'),
        `Example:\n  xenkio ${tool.example}`,
    ].join('\n\n');
}

function generalHelp(): string {
    const list = TOOLS.map(({ command, title }) => `  ${command.padEnd(14)}${title}`).join('\n');
    return `Xenkio ${version}: document, PDF, image, audio and data tools that run on this computer.

Usage:
  xenkio <command> [files] [options]
  xenkio mcp [folders...]   Start the MCP server for these folders

Commands:
${list}

Run "xenkio <command> --help" for its options. Docs: https://xenkio.com/developers`;
}

async function runTool(tool: Tool, argv: string[]): Promise<void> {
    const options = optionsOf(tool);
    const config: NonNullable<ParseArgsConfig['options']> = {
        help: { type: 'boolean', short: 'h' },
        force: { type: 'boolean', short: 'f' },
    };
    for (const { flag, type } of options) {
        config[flag] = {
            type: type === 'boolean' ? 'boolean' : 'string',
            multiple: type === 'list',
            ...(flag === 'output' ? { short: 'o' } : {}),
        };
    }
    const { values, positionals } = parseArgs({ args: argv, options: config, allowPositionals: true });
    if (values.help) {
        console.log(toolHelp(tool));
        return;
    }

    const args: Record<string, unknown> = {};
    for (const { key, flag, type } of options) {
        const value = values[flag];
        if (value !== undefined) args[key] = type === 'number' ? Number(value) : value;
    }
    if ('inputs' in tool.schema.shape) {
        args.inputs = positionals;
    } else {
        if (positionals.length > 1) throw new Error(`"${tool.command}" takes one file, not ${positionals.length}.`);
        const useStdin = isFileOptional(tool) && args.text === undefined && !process.stdin.isTTY;
        if (positionals.length === 1 || useStdin) args.input = positionals[0] ?? STDIN;
    }

    const { text, note } = await tool.run(args, localFiles(values.force === true));
    process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
    if (note) console.error(note);
}

async function runServer(folders: string[]): Promise<void> {
    const start = process.cwd();
    if (folders.length === 0 && (start === parse(start).root || start === homedir())) {
        throw new Error('Name the folders the server may use, for example: xenkio mcp ~/Documents/pdfs');
    }
    const files = await folderFiles(folders.length ? folders : [start]);
    serveStdio(() => createServer(files));
    console.error(`Xenkio ${version} is ready. Folders: ${(folders.length ? folders : [start]).join(', ')}`);
}

function describe(error: unknown): string {
    if (error instanceof z.ZodError) return z.prettifyError(error);
    return error instanceof Error ? error.message : String(error);
}

async function main([command, ...rest]: string[]): Promise<void> {
    if (
        command === undefined ||
        command === 'help' ||
        command === '--help' ||
        command === '-h' ||
        (command === 'mcp' && rest.includes('--help'))
    ) {
        console.log(generalHelp());
    } else if (command === '--version' || command === '-v') {
        console.log(version);
    } else if (command === 'mcp') {
        await runServer(rest);
    } else {
        const tool = TOOLS.find((candidate) => candidate.command === command);
        if (!tool) throw new Error(`There is no "${command}" command. Run "xenkio help" for the list.`);
        await runTool(tool, rest);
    }
}

main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(describe(error));
    process.exitCode = 1;
});
