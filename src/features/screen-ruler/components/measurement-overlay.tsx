import { rectFromPoints } from '../lib/measurement';
import type { Point } from '../lib/measurement';
import type { RenderedItem } from '../hooks/use-rendered-items';

interface MeasurementOverlayProps {
    items: RenderedItem[];
    cursorPoint: Point | null;
    zoom: number;
    displayWidth: number;
    displayHeight: number;
}

export function MeasurementOverlay({ items, cursorPoint, zoom, displayWidth, displayHeight }: MeasurementOverlayProps) {
    return (
        <svg
            className="absolute inset-0 pointer-events-none"
            width={displayWidth}
            height={displayHeight}
        >
            {cursorPoint && (
                <g opacity="0.35">
                    <line
                        x1={0}
                        y1={cursorPoint.y * zoom}
                        x2={displayWidth}
                        y2={cursorPoint.y * zoom}
                        stroke="#0284C7"
                        strokeWidth={1}
                    />
                    <line
                        x1={cursorPoint.x * zoom}
                        y1={0}
                        x2={cursorPoint.x * zoom}
                        y2={displayHeight}
                        stroke="#0284C7"
                        strokeWidth={1}
                    />
                </g>
            )}

            {items.map((item) => {
                const start = {
                    x: item.start.x * zoom,
                    y: item.start.y * zoom,
                };
                const end = {
                    x: item.end.x * zoom,
                    y: item.end.y * zoom,
                };
                const labelX = item.shape === 'box'
                    ? (Math.min(item.start.x, item.end.x) + Math.abs(item.end.x - item.start.x) / 2) * zoom
                    : (start.x + end.x) / 2;
                const labelY = item.shape === 'box'
                    ? Math.min(item.start.y, item.end.y) * zoom
                    : (start.y + end.y) / 2;
                const labelWidth = Math.min(
                    Math.max(70, item.label.length * 7 + 14),
                    Math.max(70, displayWidth - 12),
                );
                const labelLeft = Math.min(
                    Math.max(6, labelX - labelWidth / 2),
                    Math.max(6, displayWidth - labelWidth - 6),
                );
                const labelTop = Math.min(
                    Math.max(6, labelY - 32),
                    Math.max(6, displayHeight - 30),
                );

                if (item.shape === 'box') {
                    const rect = rectFromPoints(item.start, item.end);
                    return (
                        <g key={item.id} opacity={item.isDraft ? 0.75 : 1}>
                            <rect
                                x={rect.x * zoom}
                                y={rect.y * zoom}
                                width={rect.width * zoom}
                                height={rect.height * zoom}
                                fill={`${item.color}17`}
                                stroke={item.color}
                                strokeWidth={2}
                                strokeDasharray={item.isDraft ? '6 5' : undefined}
                            />
                            <rect
                                x={labelLeft}
                                y={labelTop}
                                width={labelWidth}
                                height={24}
                                rx={6}
                                fill="rgba(255,255,255,0.94)"
                                stroke={item.color}
                            />
                            <text
                                x={labelLeft + 7}
                                y={labelTop + 17}
                                fill="#111827"
                                fontSize={12}
                                fontWeight={600}
                            >
                                {item.label}
                            </text>
                        </g>
                    );
                }

                return (
                    <g key={item.id} opacity={item.isDraft ? 0.75 : 1}>
                        <line
                            x1={start.x}
                            y1={start.y}
                            x2={end.x}
                            y2={end.y}
                            stroke={item.color}
                            strokeWidth={item.shape === 'calibrate' ? 2.5 : 2}
                            strokeDasharray={item.shape === 'calibrate' || item.isDraft ? '6 5' : undefined}
                            strokeLinecap="round"
                        />
                        <circle cx={start.x} cy={start.y} r={4} fill={item.color} />
                        <circle cx={end.x} cy={end.y} r={4} fill={item.color} />
                        <rect
                            x={labelLeft}
                            y={labelTop}
                            width={labelWidth}
                            height={24}
                            rx={6}
                            fill="rgba(255,255,255,0.94)"
                            stroke={item.color}
                        />
                        <text
                            x={labelLeft + 7}
                            y={labelTop + 17}
                            fill="#111827"
                            fontSize={12}
                            fontWeight={600}
                        >
                            {item.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}
