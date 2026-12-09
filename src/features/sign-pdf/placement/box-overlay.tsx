import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { ArrowsOut, X } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { keepOnPage, resizeBox, type PlacedBox, type Size } from './geometry';

const ARROWS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

interface BoxOverlayProps {
    page: Size;
    box: PlacedBox;
    label: string;
    selected: boolean;
    minSize: Size;
    keepAspect?: boolean;
    onChange: (box: PlacedBox) => void;
    /** `additive` is set when a modifier key was held, to add to a selection. */
    onSelect: (additive?: boolean) => void;
    onDeselect: () => void;
    onRemove: () => void;
    /** Double click or Enter. */
    onActivate?: () => void;
    onContextMenu?: (e: MouseEvent) => void;
    /** Extra control shown at the top-left corner while selected. */
    action?: ReactNode;
    children: ReactNode;
}

interface Gesture {
    pointerId: number;
    mode: 'move' | 'resize';
    clientX: number;
    clientY: number;
    box: PlacedBox;
    /** Page points per CSS pixel. */
    ratio: number;
}

/** A box placed on a page: drag and resize with any pointer, or use the keyboard. */
export function BoxOverlay({
    page,
    box,
    label,
    selected,
    minSize,
    keepAspect = false,
    onChange,
    onSelect,
    onDeselect,
    onRemove,
    onActivate,
    onContextMenu,
    action,
    children,
}: BoxOverlayProps) {
    const elementRef = useRef<HTMLDivElement>(null);
    const gesture = useRef<Gesture | null>(null);
    // A pointer press selects by itself; only keyboard focus should select here.
    const pressed = useRef(false);

    const start = (mode: Gesture['mode'], e: PointerEvent<HTMLElement>) => {
        const element = elementRef.current;
        const overlay = element?.parentElement;
        if (!element || !overlay || e.button !== 0 || gesture.current) return;
        e.stopPropagation();
        e.preventDefault();
        pressed.current = true;
        element.focus({ preventScroll: true });
        pressed.current = false;
        onSelect(e.shiftKey || e.metaKey || e.ctrlKey);
        element.setPointerCapture(e.pointerId);
        gesture.current = {
            pointerId: e.pointerId,
            mode,
            clientX: e.clientX,
            clientY: e.clientY,
            box,
            ratio: page.width / overlay.getBoundingClientRect().width,
        };
    };

    const move = (e: PointerEvent) => {
        const active = gesture.current;
        if (!active || active.pointerId !== e.pointerId) return;
        const dx = (e.clientX - active.clientX) * active.ratio;
        const dy = (e.clientY - active.clientY) * active.ratio;
        onChange(
            active.mode === 'move'
                ? keepOnPage(page, { ...active.box, x: active.box.x + dx, y: active.box.y + dy })
                : resizeBox(page, active.box, dx, dy, minSize, keepAspect),
        );
    };

    const end = (e: PointerEvent) => {
        if (gesture.current?.pointerId === e.pointerId) gesture.current = null;
    };

    const handleKey = (e: KeyboardEvent) => {
        if (e.target !== e.currentTarget) return;
        const arrow = ARROWS[e.key];
        if (arrow) {
            const step = e.shiftKey ? 10 : 1;
            onChange(keepOnPage(page, { ...box, x: box.x + arrow[0] * step, y: box.y + arrow[1] * step }));
        } else if (e.key === '+' || e.key === '=' || e.key === '-') {
            const factor = e.key === '-' ? -0.05 : 0.05;
            // The delta is given in screen axes, so turn the box-local growth by its rotation.
            const radians = (box.rotation * Math.PI) / 180;
            const w = box.width * factor;
            const h = box.height * factor;
            const dx = w * Math.cos(radians) - h * Math.sin(radians);
            const dy = w * Math.sin(radians) + h * Math.cos(radians);
            onChange(resizeBox(page, box, dx, dy, minSize, keepAspect));
        } else if (e.key === 'Enter' && onActivate) {
            onActivate();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
            onRemove();
        } else if (e.key === 'Escape') {
            elementRef.current?.blur();
            onDeselect();
        } else {
            return;
        }
        e.preventDefault();
    };

    return (
        <div
            ref={elementRef}
            role="group"
            tabIndex={0}
            aria-label={`${label}. Arrow keys move, plus and minus resize, Delete removes.`}
            className={cn(
                'absolute cursor-grab touch-none select-none outline-none active:cursor-grabbing',
                selected
                    ? 'z-50 ring-2 ring-primary'
                    : 'z-10 hover:ring-1 hover:ring-gray-400 focus-visible:ring-2 focus-visible:ring-primary',
            )}
            style={{
                left: `${(box.x / page.width) * 100}%`,
                top: `${(box.y / page.height) * 100}%`,
                width: `${(box.width / page.width) * 100}%`,
                height: `${(box.height / page.height) * 100}%`,
                transform: box.rotation ? `rotate(${box.rotation}deg)` : undefined,
            }}
            onPointerDown={(e) => start('move', e)}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            onFocus={() => {
                if (!pressed.current) onSelect();
            }}
            onDoubleClick={onActivate}
            onContextMenu={onContextMenu}
            onKeyDown={handleKey}
        >
            {children}
            {selected && (
                <>
                    <button
                        type="button"
                        aria-label={`Remove ${label}`}
                        title="Remove"
                        className="absolute -top-3 left-full z-20 ml-1 rounded-full border border-gray-300 bg-surface p-1.5 shadow-medium transition-colors after:absolute after:-inset-2 hover:bg-error-50 hover:text-error-600"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={onRemove}
                    >
                        <X className="h-3.5 w-3.5" weight="bold" />
                    </button>
                    {action && (
                        <div
                            className="absolute -top-3 right-full z-20 mr-1"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            {action}
                        </div>
                    )}
                    <div
                        aria-hidden="true"
                        className="absolute left-full top-full z-20 flex h-6 w-6 cursor-se-resize touch-none items-center justify-center rounded-full border-2 border-primary bg-surface shadow-soft"
                        onPointerDown={(e) => start('resize', e)}
                    >
                        <ArrowsOut className="h-3 w-3 rotate-90 text-brand" weight="bold" />
                    </div>
                </>
            )}
        </div>
    );
}
