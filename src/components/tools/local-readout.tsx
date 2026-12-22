import { Globe, HardDrives } from '@phosphor-icons/react/dist/ssr';

interface LocalReadoutProps {
    network?: boolean;
    label?: string;
}

/** Says where the work happens. */
export function LocalReadout({ network = false, label }: LocalReadoutProps) {
    const Icon = network ? Globe : HardDrives;
    return (
        <p className="flex items-center gap-2 text-[0.9375rem] text-primary-950 sm:max-w-sm sm:text-right">
            <Icon aria-hidden="true" weight="bold" className="size-4 shrink-0" />
            {label ?? (network ? 'Uses a third-party network service' : 'Stays on this device')}
        </p>
    );
}
