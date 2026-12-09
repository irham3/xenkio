'use client';

import { useId, useRef } from 'react';
import { QRConfig } from '../types';
import { Button } from '@/components/ui/button';
import { FileImage, FileCode, CheckCircle, XCircle, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { QRCodeSVG } from 'qrcode.react';
import { QR_BYTE_CAPACITY, qrByteLength } from '../constants';
import { useQrMatrix, useScannability } from '../hooks/use-qr-render';

interface QrPreviewProps {
    config: QRConfig;
    onDownload: (format: 'png' | 'svg', elementId: string) => void;
}

// FrameLayer component moved outside to avoid "creating components during render" error
function FrameLayer({ config, SIZE }: { config: QRConfig; SIZE: number }) {
    if (!config.frame || config.frame.style === 'none') return null;

    const { style, text, color } = config.frame;
    const CENTER = SIZE / 2;

    if (style === 'simple') {
        return (
            <g>
                <rect
                    x="10"
                    y="10"
                    width={SIZE - 20}
                    height={SIZE - 20}
                    rx="24"
                    ry="24"
                    fill="none"
                    stroke={color}
                    strokeWidth="8"
                />
                <rect
                    x={CENTER - 80}
                    y={SIZE - 55}
                    width="160"
                    height="40"
                    rx="8"
                    fill="white"
                    stroke={color}
                    strokeWidth="2"
                />
                <text
                    x={CENTER}
                    y={SIZE - 28}
                    textAnchor="middle"
                    fill={color}
                    fontSize="18"
                    fontWeight="bold"
                    letterSpacing="1"
                >
                    {text.toUpperCase()}
                </text>
            </g>
        );
    }

    if (style === 'modern') {
        return (
            <g>
                <rect x="0" y="0" width={SIZE} height={SIZE} rx="40" ry="40" fill={color} fillOpacity="0.08" />
                <rect x={CENTER - 90} y="15" width="180" height="40" rx="20" fill={color} />
                <text
                    x={CENTER}
                    y="41"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="15"
                    fontWeight="900"
                    letterSpacing="1"
                >
                    {text.toUpperCase()}
                </text>
            </g>
        );
    }

    if (style === 'badge') {
        return (
            <g>
                <rect
                    x="0"
                    y="0"
                    width={SIZE}
                    height={SIZE}
                    rx="20"
                    ry="20"
                    fill="white"
                    stroke="#e5e7eb"
                    strokeWidth="2"
                />
                <path
                    d={`M 0 20 A 20 20 0 0 1 20 0 L ${SIZE - 20} 0 A 20 20 0 0 1 ${SIZE} 20 L ${SIZE} 60 L 0 60 Z`}
                    fill={color}
                />
                <text
                    x={CENTER}
                    y="38"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="20"
                    fontWeight="bold"
                    letterSpacing="3"
                >
                    {text.toUpperCase()}
                </text>
                <rect x="20" y="80" width={SIZE - 40} height={SIZE - 100} rx="12" fill={color} fillOpacity="0.03" />
            </g>
        );
    }

    return null;
}

export function QrPreview({ config, onDownload }: QrPreviewProps) {
    const baseId = `qr-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
    const gradientId = `${baseId}-gradient`;
    const logoClipId = `${baseId}-logo-clip`;
    const svgId = 'qr-preview-svg';
    const svgRef = useRef<SVGSVGElement>(null);

    const byteLength = qrByteLength(config.value);
    const capacity = QR_BYTE_CAPACITY[config.level];
    const hasValue = config.value.trim().length > 0;
    const tooLong = byteLength > capacity;
    const canRender = hasValue && !tooLong;

    const { sourceRef, matrix } = useQrMatrix(config.value, config.level);
    const scanStatus = useScannability(svgRef, config.bgColor, canRender && matrix.length > 0, config, matrix);

    // Fixed canvas size for display
    const SIZE = 350;
    const QR_SIZE = 220;
    const OFFSET = (SIZE - QR_SIZE) / 2;

    const renderDots = () => {
        if (!canRender || matrix.length === 0) return null;

        const moduleCount = matrix.length;
        const mSize = QR_SIZE / moduleCount;
        const dots: React.ReactNode[] = [];

        // Helper to check if a module is part of the 3 main corners
        const isCorner = (r: number, c: number) => {
            // Top-left: (0,0) to (6,6)
            if (r < 7 && c < 7) return true;
            // Top-right: (0, N-7) to (6, N-1)
            if (r < 7 && c >= moduleCount - 7) return true;
            // Bottom-left: (N-7, 0) to (N-1, 6)
            if (r >= moduleCount - 7 && c < 7) return true;
            return false;
        };

        // Helper to check if a module is masked by the logo
        const isMaskedByLogo = (r: number, c: number) => {
            if (!config.imageSettings?.excavate) return false;
            const logoSize = config.imageSettings.width + 2 * (config.imageSettings.borderSize ?? 0);
            const logoModules = (logoSize / QR_SIZE) * moduleCount;
            const center = moduleCount / 2;
            const half = logoModules / 2 + 0.5;
            return r > center - half && r < center + half && c > center - half && c < center + half;
        };

        matrix.forEach((row, r) => {
            row.forEach((isOn, c) => {
                if (!isOn || isCorner(r, c) || isMaskedByLogo(r, c)) return;

                const x = c * mSize;
                const y = r * mSize;

                if (config.dotStyle === 'dots') {
                    dots.push(
                        <circle key={`d-${r}-${c}`} cx={x + mSize / 2} cy={y + mSize / 2} r={(mSize / 2) * 0.85} />,
                    );
                } else if (config.dotStyle === 'rounded') {
                    dots.push(
                        <rect
                            key={`d-${r}-${c}`}
                            x={x + 0.5}
                            y={y + 0.5}
                            width={mSize - 1}
                            height={mSize - 1}
                            rx={mSize / 3}
                            ry={mSize / 3}
                        />,
                    );
                } else {
                    dots.push(<rect key={`d-${r}-${c}`} x={x} y={y} width={mSize} height={mSize} />);
                }
            });
        });

        return dots;
    };

    const renderCorners = () => {
        if (!canRender || matrix.length === 0) return null;
        const moduleCount = matrix.length;
        const mSize = QR_SIZE / moduleCount;
        const corners: React.ReactNode[] = [];

        const fallbackFill = config.gradient?.enabled ? `url(#${gradientId})` : config.fgColor;

        const drawCorner = (x: number, y: number, key: string) => {
            const outerSize = 7 * mSize;
            const innerSize = 3 * mSize;
            const innerOffset = 2 * mSize;

            let radius = 0;
            if (config.cornerStyle === 'rounded') radius = mSize * 1.5;
            if (config.cornerStyle === 'extra-rounded') radius = mSize * 3;

            corners.push(
                <g key={key} transform={`translate(${x}, ${y})`}>
                    {/* Outer square */}
                    <path
                        d={`M ${radius} 0 L ${outerSize - radius} 0 A ${radius} ${radius} 0 0 1 ${outerSize} ${radius} L ${outerSize} ${outerSize - radius} A ${radius} ${radius} 0 0 1 ${outerSize - radius} ${outerSize} L ${radius} ${outerSize} A ${radius} ${radius} 0 0 1 0 ${outerSize - radius} L 0 ${radius} A ${radius} ${radius} 0 0 1 ${radius} 0 Z
                       M ${mSize + radius / 2} ${mSize} A ${radius / 2} ${radius / 2} 0 0 0 ${mSize} ${mSize + radius / 2} L ${mSize} ${outerSize - mSize - radius / 2} A ${radius / 2} ${radius / 2} 0 0 0 ${mSize + radius / 2} ${outerSize - mSize} L ${outerSize - mSize - radius / 2} ${outerSize - mSize} A ${radius / 2} ${radius / 2} 0 0 0 ${outerSize - mSize} ${outerSize - mSize - radius / 2} L ${outerSize - mSize} ${mSize + radius / 2} A ${radius / 2} ${radius / 2} 0 0 0 ${outerSize - mSize - radius / 2} ${mSize} Z`}
                        fill={config.cornerColor || fallbackFill}
                        fillRule="evenodd"
                    />
                    {/* Inner square */}
                    <rect
                        x={innerOffset}
                        y={innerOffset}
                        width={innerSize}
                        height={innerSize}
                        rx={radius / 3}
                        ry={radius / 3}
                        fill={config.cornerDotColor || fallbackFill}
                    />
                </g>,
            );
        };

        drawCorner(0, 0, 'c1');
        drawCorner((moduleCount - 7) * mSize, 0, 'c2');
        drawCorner(0, (moduleCount - 7) * mSize, 'c3');

        return corners;
    };

    const renderLogo = () => {
        if (!canRender || !config.imageSettings?.src) return null;
        const { src, width, opacity, borderRadius, borderSize, borderColor } = config.imageSettings;
        const size = width;
        const x = (QR_SIZE - size) / 2;
        const y = (QR_SIZE - size) / 2;

        return (
            <g transform={`translate(${x}, ${y})`}>
                {borderSize !== undefined && borderSize > 0 && (
                    <rect
                        x={-borderSize}
                        y={-borderSize}
                        width={size + borderSize * 2}
                        height={size + borderSize * 2}
                        rx={(borderRadius || 0) + borderSize}
                        fill={borderColor || config.bgColor}
                    />
                )}
                <defs>
                    <clipPath id={logoClipId}>
                        <rect x="0" y="0" width={size} height={size} rx={borderRadius || 0} />
                    </clipPath>
                </defs>
                <image href={src} width={size} height={size} opacity={opacity ?? 1} clipPath={`url(#${logoClipId})`} />
            </g>
        );
    };

    // Without a frame, "no margin" crops the export to the code itself.
    const cropToCode = !config.includeMargin && (!config.frame || config.frame.style === 'none');
    const viewBox = cropToCode ? `${OFFSET} ${OFFSET} ${QR_SIZE} ${QR_SIZE}` : `0 0 ${SIZE} ${SIZE}`;

    return (
        <div className="flex flex-col items-center justify-center gap-6">
            {/* Hidden source SVG; its module matrix drives the styled render below */}
            {canRender && (
                <QRCodeSVG
                    ref={sourceRef}
                    value={config.value}
                    level={config.level}
                    marginSize={0}
                    className="hidden"
                    aria-hidden="true"
                />
            )}

            <div className="theme-fixed relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-washi p-4 pt-10 [&>svg]:h-auto [&>svg]:max-w-full">
                {/* Scannability Status Badge */}
                <div className="absolute top-2 right-2 z-10" aria-live="polite">
                    {scanStatus === 'checking' ? (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                            <SpinnerGap weight="bold" className="w-3 h-3 animate-spin" />
                            Validating...
                        </div>
                    ) : scanStatus === 'ok' ? (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-success-50 text-success-700 text-xs font-semibold border border-success-100">
                            <CheckCircle className="w-3 h-3" weight="bold" />
                            Safe to scan
                        </div>
                    ) : scanStatus === 'fail' ? (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-error-50 text-error-600 text-xs font-semibold">
                            <XCircle className="w-3 h-3" weight="bold" />
                            Unscannable
                        </div>
                    ) : null}
                </div>

                {!canRender && (
                    <p
                        role="alert"
                        className="absolute inset-x-8 top-1/2 -translate-y-1/2 z-10 text-center text-sm font-medium text-gray-600"
                    >
                        {tooLong
                            ? `Content is too long: ${byteLength} of ${capacity} bytes allowed at this error correction level.`
                            : 'Enter content to generate a QR code'}
                    </p>
                )}

                <svg
                    ref={svgRef}
                    id={svgId}
                    width={SIZE}
                    height={SIZE}
                    viewBox={viewBox}
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label="QR code preview"
                >
                    <defs>
                        {config.gradient?.enabled && (
                            <linearGradient
                                id={gradientId}
                                x1="0%"
                                y1="0%"
                                x2="100%"
                                y2="100%"
                                gradientTransform={`rotate(${config.gradient.rotation})`}
                            >
                                <stop offset="0%" stopColor={config.gradient.startColor} />
                                <stop offset="100%" stopColor={config.gradient.endColor} />
                            </linearGradient>
                        )}
                    </defs>

                    {/* Background */}
                    <rect x="0" y="0" width={SIZE} height={SIZE} fill={config.bgColor} rx={cropToCode ? 0 : 12} />

                    {/* Frame Layer */}
                    <FrameLayer config={config} SIZE={SIZE} />

                    {/* QR Code and Logo */}
                    <g
                        transform={`translate(${OFFSET}, ${OFFSET})`}
                        fill={config.gradient?.enabled ? `url(#${gradientId})` : config.fgColor}
                    >
                        {renderDots()}
                        {renderCorners()}
                        {renderLogo()}
                    </g>
                </svg>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 max-w-xs">
                <Button onClick={() => onDownload('png', svgId)} className="w-full" disabled={!canRender}>
                    <FileImage weight="bold" className="mr-2 h-4 w-4" />
                    PNG
                </Button>
                <Button
                    onClick={() => onDownload('svg', svgId)}
                    variant="outline"
                    className="w-full"
                    disabled={!canRender}
                >
                    <FileCode className="mr-2 h-4 w-4" weight="bold" />
                    SVG
                </Button>
            </div>
        </div>
    );
}
