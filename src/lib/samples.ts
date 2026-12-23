/** Small files a visitor can try a tool with. All are ours or public domain; see /credits. */
const SAMPLES = {
    photo: { path: 'spacewalk.jpg', type: 'image/jpeg' },
    walker: { path: 'red-shore.jpg', type: 'image/jpeg' },
    contract: { path: 'contract.pdf', type: 'application/pdf' },
    invoice: { path: 'invoice.pdf', type: 'application/pdf' },
    video: { path: 'spacewalk.mp4', type: 'video/mp4' },
    table: { path: 'orders.csv', type: 'text/csv' },
    archive: { path: 'garden.zip', type: 'application/zip' },
} as const;

export type SampleName = keyof typeof SAMPLES;

/** Fetches a sample from this site as a file, ready for the same handler as a chosen file. */
export async function loadSample(name: SampleName): Promise<File> {
    const { path, type } = SAMPLES[name];
    const response = await fetch(`/samples/${path}`);
    if (!response.ok) throw new Error(`Sample ${path} did not load`);
    return new File([await response.blob()], path, { type });
}
