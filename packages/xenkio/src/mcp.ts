import { McpServer } from '@modelcontextprotocol/server';
import { version } from '../package.json';
import type { Files } from './files';
import { TOOLS } from './tools';

const MAX_TEXT_LENGTH = 100_000;

const INSTRUCTIONS =
    'Tools for files on this computer. Nothing is uploaded and existing files are never replaced. ' +
    'Pass output when a result is long or private, and it is saved without entering the conversation. ' +
    'To answer a question about a long document, search_document costs far fewer tokens than reading it.';

export function createServer(files: Files): McpServer {
    const server = new McpServer({ name: 'xenkio', title: 'Xenkio', version }, { instructions: INSTRUCTIONS });
    for (const tool of TOOLS) {
        server.registerTool(
            tool.name,
            {
                title: tool.title,
                description: tool.description,
                inputSchema: tool.schema,
                annotations: { readOnlyHint: tool.readOnly ?? false, destructiveHint: false, openWorldHint: false },
            },
            async (args) => {
                const { text, note } = await tool.run(args, files);
                if (text.length > MAX_TEXT_LENGTH) {
                    throw new Error(
                        `The result has ${text.length} characters. Ask for fewer pages, or set output to save it to a file.`,
                    );
                }
                return { content: [text, note].flatMap((part) => (part ? [{ type: 'text', text: part }] : [])) };
            },
        );
    }
    return server;
}
