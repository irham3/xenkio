interface LocalReadoutProps {
    network?: boolean;
    label?: string;
}

/** The brand signature: says where the work happens. */
export function LocalReadout({ network = false, label }: LocalReadoutProps) {
    if (network) {
        return (
            <span className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-2.5 py-1 text-sm font-medium text-gray-700">
                {label ?? 'Uses a third-party network service'}
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-2 rounded-md bg-primary-100 px-2.5 py-1 text-sm font-medium text-primary-800">
            <span aria-hidden="true" className="size-1.5 rounded-xs bg-solid" />
            {label ?? (
                <span>
                    Runs on this device
                    <span className="hidden sm:inline">
                        {' · '}
                        <span className="font-mono">0 B</span> uploaded
                    </span>
                </span>
            )}
        </span>
    );
}
