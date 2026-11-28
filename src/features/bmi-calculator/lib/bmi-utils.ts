import type { BmiCategory, BmiResult, WeightGoal } from '../types';

export const BMI_NORMAL_MIN = 18.5;
export const BMI_NORMAL_MAX = 24.9;

const KG_PER_LB = 0.45359237;
// Outside these the input is a typo or the wrong unit, not an adult body.
const HEIGHT_CM = { min: 50, max: 280 };
const WEIGHT_KG = { min: 2, max: 650 };

export function cmToMeters(cm: number): number {
    return cm / 100;
}

export function lbsToKg(lbs: number): number {
    return lbs * KG_PER_LB;
}

export function kgToLbs(kg: number): number {
    return kg / KG_PER_LB;
}

export function inchesToCm(inches: number): number {
    return inches * 2.54;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
    // Round the total first so 11.96 in carries into the next foot.
    const total = Math.round((cm / 2.54) * 10) / 10;
    const feet = Math.floor(total / 12);
    return { feet, inches: Math.round((total - feet * 12) * 10) / 10 };
}

export function getMeasurementError(heightCm: number, weightKg: number): string | null {
    if (!(heightCm >= HEIGHT_CM.min && heightCm <= HEIGHT_CM.max)) {
        return 'Height must be between 50 and 280 cm (1 ft 8 in to 9 ft 2 in).';
    }
    if (!(weightKg >= WEIGHT_KG.min && weightKg <= WEIGHT_KG.max)) {
        return 'Weight must be between 2 and 650 kg (4.5 to 1,433 lbs).';
    }
    return null;
}

export function calculateBmi(weightKg: number, heightM: number): number {
    if (heightM <= 0 || weightKg <= 0) return 0;
    return weightKg / (heightM * heightM);
}

export function getBmiCategory(rawBmi: number): BmiCategory {
    // Classify the one-decimal value the user sees, so "25.0" is never labelled normal.
    const bmi = Number(rawBmi.toFixed(1));
    if (bmi < 18.5) return 'underweight';
    if (bmi < 25) return 'normal';
    if (bmi < 30) return 'overweight';
    if (bmi < 40) return 'obese';
    return 'severely-obese';
}

export function getBmiResult(bmi: number): BmiResult {
    const category = getBmiCategory(bmi);

    const categoryData: Record<BmiCategory, Omit<BmiResult, 'bmi' | 'category'>> = {
        underweight: {
            label: 'Underweight',
            color: 'text-primary-600',
            bgColor: 'bg-primary-50',
            range: '< 18.5',
            healthRisk:
                'Being underweight may indicate malnutrition or other health problems. Consider consulting a healthcare provider.',
        },
        normal: {
            label: 'Normal weight',
            color: 'text-primary-600',
            bgColor: 'bg-primary-50',
            range: '18.5 – 24.9',
            healthRisk:
                'You have a healthy weight. Maintaining a balanced diet and regular physical activity is recommended.',
        },
        overweight: {
            label: 'Overweight',
            color: 'text-amber-600',
            bgColor: 'bg-amber-50',
            range: '25 – 29.9',
            healthRisk:
                'You are slightly above the healthy weight range. Moderate lifestyle changes can help reduce health risks.',
        },
        obese: {
            label: 'Obese',
            color: 'text-error-600',
            bgColor: 'bg-error-50',
            range: '30 – 39.9',
            healthRisk:
                'Obesity is associated with increased risk of heart disease, diabetes, and other conditions. Consult a healthcare provider.',
        },
        'severely-obese': {
            label: 'Severely obese',
            color: 'text-red-700',
            bgColor: 'bg-red-100',
            range: '≥ 40',
            healthRisk:
                'Severe obesity significantly raises the risk of serious health conditions. Medical guidance is strongly recommended.',
        },
    };

    return { bmi, category, ...categoryData[category] };
}

export function getHealthyWeightRange(heightM: number): { min: number; max: number } {
    return {
        min: BMI_NORMAL_MIN * heightM * heightM,
        max: BMI_NORMAL_MAX * heightM * heightM,
    };
}

/** Kilograms to gain or lose to reach the healthy range; null when already in it. */
export function getWeightGoal(
    weightKg: number,
    heightM: number
): WeightGoal | null {
    const category = getBmiCategory(calculateBmi(weightKg, heightM));
    if (category === 'normal') return null;
    const { min, max } = getHealthyWeightRange(heightM);
    return category === 'underweight'
        ? { direction: 'gain', kg: min - weightKg }
        : { direction: 'lose', kg: weightKg - max };
}
