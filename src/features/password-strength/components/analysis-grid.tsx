import { PasswordStrength } from '../lib/password-utils';
import { Card } from '@/components/ui/card';
import { Shield, Clock, Binary, Gauge } from '@phosphor-icons/react/dist/ssr';

interface AnalysisGridProps {
    strength: PasswordStrength;
}

export function AnalysisGrid({ strength }: AnalysisGridProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            <Card className="p-4 flex flex-col gap-2 bg-surface/50 border-gray-100 shadow-soft transition-shadow">
                <div className="flex items-center gap-2 text-gray-600 text-xs font-medium">
                    <Clock size={14} weight="bold" />
                    <span>Time to crack</span>
                </div>
                <div className="text-xl font-semibold text-ink line-clamp-1">
                    {strength.metrics.length > 0 ? strength.crackTime : '-'}
                </div>
            </Card>

            <Card className="p-4 flex flex-col gap-2 bg-surface/50 border-gray-100 shadow-soft transition-shadow">
                <div className="flex items-center gap-2 text-gray-600 text-xs font-medium">
                    <Binary weight="bold" size={14} />
                    <span>Entropy</span>
                </div>
                <div className="text-xl font-semibold text-ink">
                    {strength.metrics.length > 0 ? `${strength.entropy} bits` : '-'}
                </div>
            </Card>

            <Card className="p-4 flex flex-col gap-2 bg-surface/50 border-gray-100 shadow-soft transition-shadow">
                <div className="flex items-center gap-2 text-gray-600 text-xs font-medium">
                    <Gauge weight="bold" size={14} />
                    <span>Score</span>
                </div>
                <div className="text-xl font-semibold text-ink">
                    {strength.metrics.length > 0 ? `${strength.score}/4` : '-'}
                </div>
            </Card>

            <Card className="p-4 flex flex-col gap-2 bg-surface/50 border-gray-100 shadow-soft transition-shadow">
                <div className="flex items-center gap-2 text-gray-600 text-xs font-medium">
                    <Shield size={14} weight="bold" />
                    <span>Length</span>
                </div>
                <div className="text-xl font-semibold text-ink">
                    {strength.metrics.length} <span className="text-sm font-normal text-gray-400">chars</span>
                </div>
            </Card>
        </div>
    );
}
