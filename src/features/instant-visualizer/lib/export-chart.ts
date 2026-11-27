import { saveAs } from 'file-saver';

const SCALE = 2;
const PADDING = 16;
const LINE_HEIGHT = 22;

/**
 * Draws the rendered chart SVG onto a canvas with its title and legend. html2canvas cannot parse
 * the modern CSS colour functions used by the page, while the SVG already carries its own colours.
 */
export async function exportChartPng(container: HTMLElement, title: string, legend: { name: string; color: string }[]) {
    const svg = container.querySelector('.recharts-wrapper > svg');
    if (!(svg instanceof SVGSVGElement)) throw new Error('Chart is not rendered yet.');
    const { width, height } = svg.getBoundingClientRect();

    const copy = svg.cloneNode(true);
    if (!(copy instanceof SVGSVGElement)) throw new Error('Chart could not be copied.');
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', String(width));
    copy.setAttribute('height', String(height));
    copy.style.fontFamily = 'sans-serif';

    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    await image.decode();

    const header = PADDING + LINE_HEIGHT * (legend.length > 1 ? 2 : 1);
    const canvas = document.createElement('canvas');
    canvas.width = (width + PADDING * 2) * SCALE;
    canvas.height = (height + header + PADDING) * SCALE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available.');
    context.scale(SCALE, SCALE);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textBaseline = 'middle';
    context.fillStyle = '#18181b';
    context.font = '600 14px sans-serif';
    context.fillText(title, PADDING, PADDING + LINE_HEIGHT / 2, width);

    if (legend.length > 1) {
        context.font = '12px sans-serif';
        let x = PADDING;
        const y = PADDING + LINE_HEIGHT * 1.5;
        for (const item of legend) {
            context.fillStyle = item.color;
            context.fillRect(x, y - 5, 10, 10);
            context.fillStyle = '#3f3f46';
            context.fillText(item.name, x + 15, y);
            x += context.measureText(item.name).width + 31;
        }
    }
    context.drawImage(image, PADDING, header, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('The image could not be created.');
    saveAs(blob, `${toFileName(title)}.png`);
}

export const toFileName = (title: string) => title.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '') || 'chart';
