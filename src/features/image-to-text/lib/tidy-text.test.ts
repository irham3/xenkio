import { describe, expect, it } from 'vitest';
import { tidyText } from './tidy-text';

describe('tidyText', () => {
    it('trims line ends, collapses blank runs and normalises newlines', () => {
        expect(tidyText('Hello  \r\n\r\n\r\n\r\nWorld \t\n')).toBe('Hello\n\nWorld');
    });

    it('returns an empty string when nothing was found', () => {
        expect(tidyText(' \n \n')).toBe('');
    });
});
