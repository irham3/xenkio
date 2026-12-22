'use client';

import { useRef } from 'react';
import { WifiQRConfig } from '../types';
import { generateWifiString } from '../lib/wifi-qr-utils';
import { QRCodeSVG } from 'qrcode.react';
import { useQrMatrix, useScannability } from '@/features/qr-generator/hooks/use-qr-render';

interface WifiQrPreviewProps {
    config: WifiQRConfig;
    onDownload: (format: 'png' | 'svg', elementId: string) => void;
}

export function WifiQrPreview({ config, onDownload }: WifiQrPreviewProps) {
    const svgId = 'wifi-qr-preview-svg';
    const svgRef = useRef<SVGSVGElement>(null);

    const wifiString = generateWifiString(config.wifi);
    const hasSSID = config.wifi.ssid.trim().length > 0;

    const { sourceRef, matrix } = useQrMatrix(wifiString, config.level);
    const scanStatus = useScannability(svgRef, config.bgColor, hasSSID && matrix.length > 0, config, matrix);

    const SIZE = 350;
    const QR_SIZE = 220;
    const OFFSET = (SIZE - QR_SIZE) / 2;

    const renderDots = () => {
        if (matrix.length === 0) return null;

        const moduleCount = matrix.length;
        const mSize = QR_SIZE / moduleCount;
        const dots: React.ReactNode[] = [];

        const isCorner = (r: number, c: number) => {
            if (r < 7 && c < 7) return true;
            if (r < 7 && c >= moduleCount - 7) return true;
            if (r >= moduleCount - 7 && c < 7) return true;
            return false;
        };

        matrix.forEach((row, r) => {
            row.forEach((isOn, c) => {
                if (!isOn || isCorner(r, c)) return;
                const x = c * mSize;
                const y = r * mSize;
                dots.push(<rect key={`d-${r}-${c}`} x={x} y={y} width={mSize} height={mSize} />);
            });
        });

        return dots;
    };

    const renderCorners = () => {
        if (matrix.length === 0) return null;
        const moduleCount = matrix.length;
        const mSize = QR_SIZE / moduleCount;
        const corners: React.ReactNode[] = [];

        const drawCorner = (x: number, y: number, key: string) => {
            const outerSize = 7 * mSize;
            const innerSize = 3 * mSize;
            const innerOffset = 2 * mSize;
            const radius = mSize * 1.5;

            corners.push(
                <g key={key} transform={`translate(${x}, ${y})`}>
                    <path
                        d={`M ${radius} 0 L ${outerSize - radius} 0 A ${radius} ${radius} 0 0 1 ${outerSize} ${radius} L ${outerSize} ${outerSize - radius} A ${radius} ${radius} 0 0 1 ${outerSize - radius} ${outerSize} L ${radius} ${outerSize} A ${radius} ${radius} 0 0 1 0 ${outerSize - radius} L 0 ${radius} A ${radius} ${radius} 0 0 1 ${radius} 0 Z
                               M ${mSize + radius / 2} ${mSize} A ${radius / 2} ${radius / 2} 0 0 0 ${mSize} ${mSize + radius / 2} L ${mSize} ${outerSize - mSize - radius / 2} A ${radius / 2} ${radius / 2} 0 0 0 ${mSize + radius / 2} ${outerSize - mSize} L ${outerSize - mSize - radius / 2} ${outerSize - mSize} A ${radius / 2} ${radius / 2} 0 0 0 ${outerSize - mSize} ${outerSize - mSize - radius / 2} L ${outerSize - mSize} ${mSize + radius / 2} A ${radius / 2} ${radius / 2} 0 0 0 ${outerSize - mSize - radius / 2} ${mSize} Z`}
                        fill={config.fgColor}
                        fillRule="evenodd"
                    />
                    <rect
                        x={innerOffset}
                        y={innerOffset}
                        width={innerSize}
                        height={innerSize}
                        rx={radius / 3}
                        ry={radius / 3}
                        fill={config.fgColor}
                    />
                </g>,
            );
        };

        drawCorner(0, 0, 'c1');
        drawCorner((moduleCount - 7) * mSize, 0, 'c2');
        drawCorner(0, (moduleCount - 7) * mSize, 'c3');

        return corners;
    };

    return (
        <div className="flex flex-col items-center gap-5">
            {hasSSID && (
                // Hidden source SVG; its module matrix drives the styled render below
                <QRCodeSVG
                    ref={sourceRef}
                    value={wifiString}
                    level={config.level}
                    marginSize={0}
                    className="hidden"
                    aria-hidden="true"
                />
            )}

            {/* A card to stand on a table. */}
            <div className="paper-grid flex w-full justify-center px-2 pt-8">
                <div className="theme-fixed w-full max-w-sm rounded-t-xl bg-white px-6 pt-6 pb-5 text-center text-[#0a1a2a] shadow-[0_14px_26px_var(--color-shade)]">
                    <p className="text-3xl font-semibold tracking-tight">Wi-Fi</p>
                    <p className="text-gray-600">Scan to join</p>
                    <div className="my-3 flex aspect-square w-full items-center justify-center [&>svg]:h-auto [&>svg]:max-w-full">
                        {hasSSID ? (
                            <svg
                                ref={svgRef}
                                id={svgId}
                                role="img"
                                aria-label={`WiFi QR code for ${config.wifi.ssid}`}
                                width={SIZE}
                                height={SIZE}
                                viewBox={`0 0 ${SIZE} ${SIZE}`}
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <rect x="0" y="0" width={SIZE} height={SIZE} fill={config.bgColor} rx="12" />
                                <g transform={`translate(${OFFSET}, ${OFFSET})`} fill={config.fgColor}>
                                    {renderDots()}
                                    {renderCorners()}
                                </g>
                            </svg>
                        ) : (
                            <p className="text-gray-600">The QR code appears here</p>
                        )}
                    </div>
                    <p className="text-xl font-semibold break-words">
                        {hasSSID ? config.wifi.ssid : 'Your network name'}
                    </p>
                    <p className="text-gray-600">
                        {config.wifi.encryption === 'nopass' ? 'Open network' : config.wifi.encryption}
                        {config.wifi.hidden ? ', hidden' : ''}
                    </p>
                </div>
            </div>
            {/* The foot the card stands on. */}
            <div aria-hidden="true" className="-mt-5 h-3 w-full max-w-md bg-[#e4ddc8]" />

            <p aria-live="polite" className="min-h-6 font-medium text-ink">
                {hasSSID && scanStatus === 'checking' && 'Checking that it scans'}
                {hasSSID && scanStatus === 'ok' && 'Safe to scan'}
                {hasSSID && scanStatus === 'fail' && <span className="text-error-600">Unscannable</span>}
            </p>

            {hasSSID && (
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                    <button type="button" onClick={() => onDownload('png', svgId)} className="btn-primary">
                        Download PNG
                    </button>
                    <button type="button" onClick={() => onDownload('svg', svgId)} className="link-action">
                        Download SVG
                    </button>
                </div>
            )}
        </div>
    );
}
