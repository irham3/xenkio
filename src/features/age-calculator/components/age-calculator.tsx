'use client';

import { ErrorSlip } from '@/components/tools/spread';
import { Blank, Receipt, Sentence, Worksheet } from '@/components/tools/worksheet';
import { useAgeCalculator } from '../hooks/use-age-calculator';
import { addMonths, formatDate, formatNumber, parseDateString, toDateString } from '../lib/age-utils';
import { LifeLine } from './life-line';

const PRESETS = [18, 25, 30, 50];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function AgeCalculator() {
    const { today, birthDateStr, setBirthDateStr, asOfStr, setAsOfStr, ageDetails, error } = useAgeCalculator();
    const todayDate = parseDateString(today);
    const born = parseDateString(birthDateStr);
    const asOf = parseDateString(asOfStr);

    return (
        <Worksheet
            aside={
                ageDetails ? (
                    <Receipt
                        label="Your age"
                        value={
                            <span className="text-[1.75rem] leading-snug">
                                {plural(ageDetails.age.years, 'year')}, {plural(ageDetails.age.months, 'month')},{' '}
                                {plural(ageDetails.age.days, 'day')}
                            </span>
                        }
                        rows={[
                            { label: 'Months lived', value: formatNumber(ageDetails.totalMonths) },
                            { label: 'Weeks lived', value: formatNumber(ageDetails.totalWeeks) },
                            { label: 'Days lived', value: formatNumber(ageDetails.totalDays) },
                            { label: 'Hours (full days × 24)', value: formatNumber(ageDetails.totalHours) },
                            { label: 'Born on a', value: ageDetails.dayOfBirth },
                            { label: 'Birthstone', value: ageDetails.birthstone },
                            { label: 'Season (northern half)', value: ageDetails.season },
                            { label: 'Born in a leap year', value: ageDetails.leapYearBorn ? 'Yes' : 'No' },
                        ]}
                    />
                ) : (
                    <Receipt label="Your age" value="?">
                        <p>Pick your date of birth and the receipt fills in</p>
                    </Receipt>
                )
            }
        >
            <Sentence>
                I was born on{' '}
                <Blank
                    type="date"
                    aria-label="Date of birth"
                    aria-invalid={error !== null}
                    value={birthDateStr}
                    onChange={setBirthDateStr}
                    min="1900-01-01"
                    max={asOfStr}
                    className="w-[9.2em]!"
                />
                . My age on{' '}
                <Blank type="date" aria-label="Age on" value={asOfStr} onChange={setAsOfStr} className="w-[9.2em]!" />
            </Sentence>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 text-gray-600">
                <span>Or born</span>
                {PRESETS.map((years) => (
                    <button
                        key={years}
                        type="button"
                        className="link-action"
                        onClick={() =>
                            setBirthDateStr(todayDate ? toDateString(addMonths(todayDate, -years * 12)) : '')
                        }
                    >
                        {years} years ago
                    </button>
                ))}
            </div>
            {error && <ErrorSlip>{error}</ErrorSlip>}
            {ageDetails && born && asOf && (
                <>
                    <LifeLine
                        born={born}
                        asOf={asOf}
                        nextBirthday={ageDetails.nextBirthday}
                        turningAge={ageDetails.turningAge}
                    />
                    <p className="mt-4 text-lg text-ink">
                        {ageDetails.daysUntilBirthday === 0
                            ? `Happy birthday, you turn ${ageDetails.turningAge} on ${formatDate(asOf)}`
                            : `${plural(ageDetails.daysUntilBirthday, 'day')} until you turn ${ageDetails.turningAge}`}
                    </p>
                    {ageDetails.leapDayBorn && (
                        <p className="mt-1 text-gray-600">
                            Born February 29: common years count the birthday on February 28
                        </p>
                    )}
                </>
            )}
        </Worksheet>
    );
}
