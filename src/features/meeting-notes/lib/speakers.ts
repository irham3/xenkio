/** Voices closer than this (cosine similarity) are treated as one person when the count is automatic. */
const SAME_VOICE = 0.45;

function normalize(vector: Float32Array): Float32Array {
    let sum = 0;
    for (const value of vector) sum += value * value;
    const length = Math.sqrt(sum) || 1;
    return vector.map((value) => value / length);
}

function dot(a: Float32Array, b: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
}

/**
 * Average-linkage clustering of voice embeddings. Returns one group number per input, numbered in the
 * order people first speak. `count` forces that many speakers.
 */
export function clusterVoices(vectors: Float32Array[], count?: number): number[] {
    const units = vectors.map(normalize);
    const similarity = units.map((a) => units.map((b) => dot(a, b)));
    let groups = units.map((_, i) => [i]);
    const target = count ?? 1;
    const link = (a: number[], b: number[]) => {
        let sum = 0;
        for (const i of a) for (const j of b) sum += similarity[i][j];
        return sum / (a.length * b.length);
    };
    while (groups.length > target) {
        let best: [number, number] = [0, 1];
        let score = -Infinity;
        for (let i = 0; i < groups.length; i++) {
            for (let j = i + 1; j < groups.length; j++) {
                const value = link(groups[i], groups[j]);
                if (value > score) {
                    score = value;
                    best = [i, j];
                }
            }
        }
        if (count === undefined && score < SAME_VOICE) break;
        const [i, j] = best;
        groups[i] = [...groups[i], ...groups[j]];
        groups = groups.filter((_, index) => index !== j);
    }
    const labels = new Array<number>(vectors.length).fill(0);
    groups
        .toSorted((a, b) => Math.min(...a) - Math.min(...b))
        .forEach((group, label) => group.forEach((index) => (labels[index] = label)));
    return labels;
}
