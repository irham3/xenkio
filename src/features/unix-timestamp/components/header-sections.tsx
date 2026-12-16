import { Button } from '@/components/ui/button';
import { Copy, Check, Clock, Calendar } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { formatTimestampDisplay } from '../lib/timestamp-utils';
import type { TabMode } from '../types';

interface LiveTimestampProps {
    liveTimestamp: number;
    copiedField: string | null;
    onCopy: (text: string, field: string) => void;
}

export function LiveTimestamp({ liveTimestamp, copiedField, onCopy }: LiveTimestampProps) {
    return (
        <div className="mb-6 p-4 panel">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs text-gray-500 font-medium mb-0.5">Current Unix timestamp</p>
                    <p className="text-xl font-semibold text-ink font-mono tracking-tight">
                        {liveTimestamp ? formatTimestampDisplay(liveTimestamp) : '...'}
                    </p>
                </div>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCopy(liveTimestamp.toString(), 'live')}
                    className={cn(
                        'h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface',
                        copiedField === 'live' && 'text-success-600 border-success-500 bg-success-50',
                    )}
                >
                    {copiedField === 'live' ? (
                        <Check className="w-3.5 h-3.5" weight="bold" />
                    ) : (
                        <Copy className="w-3.5 h-3.5" weight="bold" />
                    )}
                    {copiedField === 'live' ? 'Copied' : 'Copy'}
                </Button>
            </div>
        </div>
    );
}

interface TabSwitcherProps {
    activeTab: TabMode;
    onChange: (tab: TabMode) => void;
}

export function TabSwitcher({ activeTab, onChange }: TabSwitcherProps) {
    return (
        <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 max-w-md">
            <button
                onClick={() => onChange('timestamp-to-date')}
                className={cn(
                    'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                    activeTab === 'timestamp-to-date' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                )}
            >
                <Clock className="w-4 h-4" weight="bold" />
                Timestamp → Date
            </button>
            <button
                onClick={() => onChange('date-to-timestamp')}
                className={cn(
                    'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                    activeTab === 'date-to-timestamp' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                )}
            >
                <Calendar className="w-4 h-4" weight="bold" />
                Date → Timestamp
            </button>
        </div>
    );
}
