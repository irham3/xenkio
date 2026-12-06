// Deterministic synthetic photo for the compression benchmarks. Self-contained: Playwright runs it inside the page.
// Linear gradient, 260 translucent ellipses from an LCG (seed 12345), +-14 luminance noise, white text; JPEG q0.95.
export async function makeSyntheticPhoto() {
    const w = 3000;
    const h = 2000;
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#2a5d8f');
    gradient.addColorStop(0.5, '#d9a066');
    gradient.addColorStop(1, '#3b2a4a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    let seed = 12345;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(${(random() * 255) | 0},${(random() * 255) | 0},${(random() * 255) | 0},${0.1 + random() * 0.3})`;
        ctx.beginPath();
        ctx.ellipse(random() * w, random() * h, 40 + random() * 260, 30 + random() * 200, random() * 3, 0, 7);
        ctx.fill();
    }
    const pixels = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const noise = ((random() * 29) | 0) - 14;
        pixels.data[i] += noise;
        pixels.data[i + 1] += noise;
        pixels.data[i + 2] += noise;
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.font = '160px sans-serif';
    ctx.fillText('Benchmark 2026', 200, 1000);
    return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
}
