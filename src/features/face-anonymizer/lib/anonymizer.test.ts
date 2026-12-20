import { expect, it } from 'vitest';
import type { DetectedFace } from '../types';
import { selectedRegions } from './anonymizer';

it('requires an active area for export, even after deselecting every face', () => {
    const face: DetectedFace = { id: '1', topLeft: [20, 30], bottomRight: [60, 90], selected: false, probability: 1 };
    expect(selectedRegions([], 'all')).toEqual([]);
    expect(selectedRegions([face], 'selected')).toEqual([]);
    expect(selectedRegions([face], 'all')).toEqual([{ x: 20, y: 30, width: 40, height: 60 }]);
});
