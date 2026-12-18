// Chrome and Edge report RAM in GB, rounded down and capped at 8. Safari and Firefox report nothing.
interface MemoryNavigator {
    deviceMemory?: number;
}

// Opening the eyes on the processor holds about 1.2 GB; at this much RAM or less the tab can be closed.
const LOW_MEMORY_GB = 4;

export function hasLowMemory(): boolean {
    const nav: Navigator & MemoryNavigator = navigator;
    return nav.deviceMemory !== undefined && nav.deviceMemory <= LOW_MEMORY_GB;
}
