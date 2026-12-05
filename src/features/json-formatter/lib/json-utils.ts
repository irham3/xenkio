import type { IndentType, IndentSize } from '../types';
import { parseJson, stringifyJson } from './json-parse';

export function formatJson(json: string, indentType: IndentType, indentSize: IndentSize, sortKeys: boolean): string {
    const space = indentType === 'TAB' ? '\t' : ' '.repeat(indentSize);
    return stringifyJson(parseJson(json), space, sortKeys);
}

export function minifyJson(json: string, sortKeys = false): string {
    return stringifyJson(parseJson(json), '', sortKeys);
}

export function jsonToTypeScript(json: string, rootName = 'RootObject'): string {
    let root: unknown;
    try {
        root = JSON.parse(json.replace(/^\uFEFF/, ''));
    } catch {
        return '// Invalid JSON';
    }

    // Built-in names are reserved so a "date" or "array" key cannot shadow them.
    const usedNames = new Set([
        'Array',
        'Object',
        'String',
        'Number',
        'Boolean',
        'Date',
        'Record',
        'Map',
        'Set',
        rootName,
    ]);
    const declarations: string[] = [];

    const uniqueName = (wanted: string): string => {
        let name = wanted;
        for (let suffix = 2; usedNames.has(name); suffix++) name = wanted + suffix;
        usedNames.add(name);
        return name;
    };

    const declareInterface = (objects: object[], name: string): void => {
        const fields = new Map<string, unknown[]>();
        for (const object of objects) {
            for (const [key, value] of Object.entries(object)) {
                const samples = fields.get(key);
                if (samples) samples.push(value);
                else fields.set(key, [value]);
            }
        }
        const slot = declarations.push('') - 1;
        const lines = Array.from(fields, ([key, samples]) => {
            const property = /^[$_\p{ID_Start}][$\p{ID_Continue}]*$/u.test(key) ? key : JSON.stringify(key);
            const optional = samples.length < objects.length ? '?' : '';
            return `  ${property}${optional}: ${typeOf(samples, toTypeName(key))};`;
        });
        declarations[slot] = `export interface ${name} {\n${lines.join('\n')}\n}`;
    };

    /** One TypeScript type covering every sample value found at the same path. */
    const typeOf = (samples: unknown[], name: string): string => {
        const primitives = new Set<string>();
        const objects: object[] = [];
        const elements: unknown[] = [];
        let hasArray = false;

        for (const sample of samples) {
            if (Array.isArray(sample)) {
                hasArray = true;
                for (const element of sample) elements.push(element);
            } else if (sample === null) {
                primitives.add('null');
            } else if (typeof sample === 'object') {
                objects.push(sample);
            } else {
                primitives.add(typeof sample);
            }
        }

        const types = Array.from(primitives);
        if (objects.length) {
            const interfaceName = uniqueName(name);
            declareInterface(objects, interfaceName);
            types.push(interfaceName);
        }
        if (hasArray) {
            const element = elements.length ? typeOf(elements, singular(name)) : 'unknown';
            types.push(element.includes(' | ') ? `(${element})[]` : `${element}[]`);
        }
        return types.join(' | ');
    };

    if (typeof root === 'object' && root !== null && !Array.isArray(root)) {
        declareInterface([root], rootName);
    } else {
        const slot = declarations.push('') - 1;
        declarations[slot] = `export type ${rootName} = ${typeOf([root], `${rootName}Item`)};`;
    }

    return declarations.join('\n\n') + '\n';
}

function toTypeName(key: string): string {
    const name = key
        .split(/[^\p{L}\p{N}]+/u)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
    return /^\p{L}/u.test(name) ? name : `Item${name}`;
}

function singular(name: string): string {
    return name.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') || name;
}
