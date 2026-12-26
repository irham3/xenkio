import { z } from 'zod';
import type { Tool } from './tools';

/** One option of a command, as the help text and the docs page show it. */
export interface Option {
    /** Name in the schema, such as `sort_keys`. */
    key: string;
    /** Name on the command line, such as `sort-keys`. */
    flag: string;
    type: 'string' | 'number' | 'boolean' | 'list';
    help: string;
    /** The file or files are given without a flag. */
    positional: boolean;
}

const propertySchema = z.object({
    type: z.string().optional(),
    description: z.string().default(''),
    enum: z.array(z.union([z.string(), z.number()])).optional(),
    default: z.unknown().optional(),
});

function typeOf(schemaType?: string): Option['type'] {
    if (schemaType === 'integer' || schemaType === 'number') return 'number';
    if (schemaType === 'boolean') return 'boolean';
    return schemaType === 'array' ? 'list' : 'string';
}

/** The options of a command, read from the schema the MCP server also uses. */
export function optionsOf(tool: Tool): Option[] {
    const { properties = {}, required = [] } = z.toJSONSchema(tool.schema, { io: 'input' });
    return Object.entries(properties).map(([key, property]) => {
        const { type, description, enum: choices, default: standard } = propertySchema.parse(property);
        const extras: string[] = [];
        if (required.includes(key)) extras.push('required');
        if (choices) extras.push(`one of: ${choices.join(', ')}`);
        // An empty default says nothing a reader could use.
        if (typeof standard === 'number' || (typeof standard === 'string' && standard)) {
            extras.push(`default: ${standard}`);
        }
        return {
            key,
            flag: key.replaceAll('_', '-'),
            type: typeOf(type),
            help: extras.length ? `${description} (${extras.join('; ')})` : description,
            positional: key === 'input' || key === 'inputs',
        };
    });
}
