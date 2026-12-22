'use client';

import { Choices } from '@/components/tools/spread';
import { useDateCalculator } from '../hooks/use-date-calculator';
import { AddSubtract } from './add-subtract';
import { Difference } from './difference';

const MODES = [
    { value: 'difference', label: 'Time between two dates' },
    { value: 'add-subtract', label: 'Add or subtract' },
] as const;

export function DateCalculator() {
    const calc = useDateCalculator();
    const modes = (
        <Choices legend="What to work out" name="date-mode" value={calc.mode} options={MODES} onChange={calc.setMode} />
    );

    return calc.mode === 'difference' ? (
        <Difference {...calc} modes={modes} />
    ) : (
        <AddSubtract {...calc} modes={modes} />
    );
}
