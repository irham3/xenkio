export interface AgeResult {
    years: number;
    months: number;
    days: number;
}

export interface AgeDetails {
    age: AgeResult;
    totalDays: number;
    totalWeeks: number;
    totalMonths: number;
    totalHours: number;
    nextBirthday: Date;
    turningAge: number;
    daysUntilBirthday: number;
    dayOfBirth: string;
    birthstone: string;
    season: string;
    leapYearBorn: boolean;
    leapDayBorn: boolean;
}
