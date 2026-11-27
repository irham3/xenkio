import type { Unit, UnitCategory } from '../types';
import { UNIT_CATEGORIES } from '../constants';

export function getCategoryById(categoryId: UnitCategory) {
    return UNIT_CATEGORIES.find((c) => c.id === categoryId);
}

export function getUnitById(categoryId: UnitCategory, unitId: string): Unit | undefined {
    const category = getCategoryById(categoryId);
    return category?.units.find((u) => u.id === unitId);
}

export function generateConversionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function getDefaultUnitsForCategory(categoryId: UnitCategory): {
    from: string;
    to: string;
} {
    const category = getCategoryById(categoryId);
    if (!category || category.units.length < 2) {
        return { from: '', to: '' };
    }

    // Common default conversions for each category
    const defaults: Record<UnitCategory, { from: string; to: string }> = {
        length: { from: 'm', to: 'ft' },
        weight: { from: 'kg', to: 'lb' },
        temperature: { from: 'c', to: 'f' },
        volume: { from: 'l', to: 'gal_us' },
        area: { from: 'm2', to: 'ft2' },
        speed: { from: 'kph', to: 'mph' },
        pressure: { from: 'pa', to: 'psi' },
        energy: { from: 'j', to: 'cal' },
        power: { from: 'w', to: 'hp' },
        data: { from: 'mb', to: 'gb' },
        time: { from: 'min', to: 's' },
    };

    const defaultUnits = defaults[categoryId];

    // Verify units exist in category
    const fromExists = category.units.some((u) => u.id === defaultUnits.from);
    const toExists = category.units.some((u) => u.id === defaultUnits.to);

    return {
        from: fromExists ? defaultUnits.from : category.units[0].id,
        to: toExists ? defaultUnits.to : category.units[1]?.id || category.units[0].id,
    };
}
