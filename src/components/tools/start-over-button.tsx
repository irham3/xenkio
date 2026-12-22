import { ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';

/** Clears the tool back to how it opened. The page frame offers an undo. */
export function StartOverButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} className="btn-secondary pop-in px-4 whitespace-nowrap">
            <ArrowCounterClockwise aria-hidden="true" weight="bold" className="size-4 max-sm:hidden" />
            Start over
        </button>
    );
}
