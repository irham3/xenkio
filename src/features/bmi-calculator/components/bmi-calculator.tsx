'use client';

import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { useBmiCalculator } from '../hooks/use-bmi-calculator';
import { kgToLbs } from '../lib/bmi-utils';
import { BmiRuler } from './bmi-ruler';

const UNITS = [
    { value: 'metric', label: 'Metric (kg and cm)' },
    { value: 'imperial', label: 'Imperial (lbs and feet)' },
] as const;

const keepNumeric = (raw: string) => raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');

export function BmiCalculator() {
    const bmi = useBmiCalculator();
    const { unit, result, healthyWeightRange, weightGoal, error } = bmi;
    const unitLabel = unit === 'metric' ? 'kg' : 'lbs';
    const inUnit = (kg: number) => (unit === 'metric' ? kg : kgToLbs(kg)).toFixed(1);
    const invalid = error !== null;

    return (
        <Worksheet
            aside={
                result && healthyWeightRange ? (
                    <Receipt
                        label="Body mass index"
                        value={result.bmi.toFixed(1)}
                        rows={[
                            { label: 'Category', value: result.label },
                            { label: 'BMI of this group', value: result.range },
                            {
                                label: 'Healthy for your height',
                                value: `${inUnit(healthyWeightRange.min)} to ${inUnit(healthyWeightRange.max)} ${unitLabel}`,
                            },
                            ...(weightGoal
                                ? [
                                      {
                                          label: weightGoal.direction === 'lose' ? 'To lose' : 'To gain',
                                          value: `${inUnit(weightGoal.kg)} ${unitLabel}`,
                                      },
                                  ]
                                : []),
                        ]}
                    >
                        <p className="text-pretty">{result.healthRisk}</p>
                    </Receipt>
                ) : (
                    <Receipt label="Body mass index" value="?">
                        <p>Enter your height and weight and the mark lands on the ruler</p>
                    </Receipt>
                )
            }
        >
            <Choices legend="Units" name="bmi-unit" value={unit} options={UNITS} onChange={bmi.setUnit} />
            <Sentence>
                I am{' '}
                {unit === 'metric' ? (
                    <span className="whitespace-nowrap">
                        <Blank
                            id="height-cm"
                            aria-label="Height in centimetres"
                            aria-invalid={invalid}
                            placeholder="?"
                            value={bmi.heightCm}
                            onChange={(value) => bmi.setHeightCm(keepNumeric(value))}
                        />{' '}
                        cm
                    </span>
                ) : (
                    <span className="whitespace-nowrap">
                        <Blank
                            id="height-ft"
                            aria-label="Height, feet"
                            aria-invalid={invalid}
                            placeholder="?"
                            value={bmi.heightFt}
                            onChange={(value) => bmi.setHeightFt(keepNumeric(value))}
                        />{' '}
                        ft{' '}
                        <Blank
                            id="height-in"
                            aria-label="Height, inches"
                            aria-invalid={invalid}
                            placeholder="?"
                            value={bmi.heightIn}
                            onChange={(value) => bmi.setHeightIn(keepNumeric(value))}
                        />{' '}
                        in
                    </span>
                )}{' '}
                tall and weigh{' '}
                <span className="whitespace-nowrap">
                    <Blank
                        id="weight"
                        aria-label={`Weight in ${unitLabel}`}
                        aria-invalid={invalid}
                        placeholder="?"
                        value={bmi.weight}
                        onChange={(value) => bmi.setWeight(keepNumeric(value))}
                    />{' '}
                    {unitLabel}
                </span>
            </Sentence>
            {error && <ErrorSlip>{error}</ErrorSlip>}
            <BmiRuler bmi={result?.bmi ?? null} category={result?.category ?? null} />
            <p className="mt-4 text-gray-600">
                For adults 20 and over, not during pregnancy; it can overstate fat in muscular people
            </p>
        </Worksheet>
    );
}
