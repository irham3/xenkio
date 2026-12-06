import { Calendar, CalendarDots, Clock, Briefcase, Sun, Hash } from '@phosphor-icons/react/dist/ssr';
import { formatNumber } from '../lib/date-utils';
import type { DateDifference } from '../types';
import { StatCard } from './stat-card';
import { DetailRow } from './detail-row';

interface DifferenceStatsProps {
    dateDifference: DateDifference;
}

export function DifferenceStats({ dateDifference }: DifferenceStatsProps) {
    return (
        <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <StatCard
                    label="Total weeks"
                    value={formatNumber(dateDifference.totalWeeks)}
                    icon={<CalendarDots className="w-4 h-4" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
                <StatCard
                    label="Total hours"
                    value={formatNumber(dateDifference.totalHours)}
                    icon={<Clock className="w-4 h-4" weight="duotone" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
                <StatCard
                    label="Total minutes"
                    value={formatNumber(dateDifference.totalMinutes)}
                    icon={<Clock className="w-4 h-4" weight="duotone" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
                <StatCard
                    label="Weekdays"
                    value={formatNumber(dateDifference.weekdaysOnly)}
                    sublabel="Mon to Fri, holidays not removed"
                    icon={<Briefcase className="w-4 h-4" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
                <StatCard
                    label="Weekend days"
                    value={formatNumber(dateDifference.weekendsOnly)}
                    sublabel="Sat & Sun"
                    icon={<Sun className="w-4 h-4" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
                <StatCard
                    label="Total months"
                    value={formatNumber(dateDifference.totalMonths)}
                    icon={<Calendar className="w-4 h-4" weight="duotone" />}
                    color="text-primary-600"
                    bgColor="bg-primary-50"
                />
            </div>

            {/* Detailed breakdown */}
            <div className="panel p-5">
                <h3 className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
                    <Hash className="w-4 h-4 text-primary-700" />
                    Detailed breakdown
                </h3>
                <div>
                    <DetailRow
                        icon={<Calendar className="w-4 h-4" weight="duotone" />}
                        label="Total days"
                        value={formatNumber(dateDifference.totalDays)}
                        color="text-primary-700"
                    />
                    <DetailRow
                        icon={<CalendarDots className="w-4 h-4" />}
                        label="Total weeks"
                        value={`${formatNumber(dateDifference.totalWeeks)} weeks, ${dateDifference.totalDays % 7} days`}
                        color="text-primary-700"
                    />
                    <DetailRow
                        icon={<Clock className="w-4 h-4" weight="duotone" />}
                        label="Total seconds"
                        value={formatNumber(dateDifference.totalSeconds)}
                        color="text-primary-700"
                    />
                </div>
            </div>
        </>
    );
}
