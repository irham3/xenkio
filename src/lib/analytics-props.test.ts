import { describe, expect, it } from 'vitest';
import { describeFiles } from './analytics-props';

describe('describeFiles', () => {
    it('reports count, type and a size range, and nothing that came from the name', () => {
        const file = new File(['x'.repeat(2048)], 'salary-budi.pdf', { type: 'application/pdf' });
        expect(describeFiles([file, file])).toEqual({
            files: 2,
            file_type: 'application/pdf',
            total_size: 'under 1 MB',
        });
    });

    it('drops a type that is not a plain media type', () => {
        expect(describeFiles([{ type: 'my secret/file name', size: 5 * 1024 * 1024 }])).toEqual({
            files: 1,
            file_type: 'unknown',
            total_size: '1-10 MB',
        });
    });
});
