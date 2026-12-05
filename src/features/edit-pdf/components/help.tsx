const SHORTCUTS: [string, string][] = [
    ['Ctrl/Cmd + Z, Shift + Z', 'Undo, redo'],
    ['Ctrl/Cmd + C, X, V', 'Copy, cut, paste (a picture on the clipboard works too)'],
    ['Ctrl/Cmd + D', 'Duplicate'],
    ['Ctrl/Cmd + F', 'Find text in the whole PDF'],
    ['Ctrl/Cmd + A', 'Select everything on the page'],
    ['Shift-click or drag a box', 'Select several'],
    ['Delete', 'Remove the selection'],
    ['Arrow keys', 'Nudge (hold Shift for bigger steps)'],
    ['Double-click text, or Enter', 'Edit it in place'],
    ['Double-click the page', 'Add text there'],
    ['Right-click', 'More actions'],
    ['PageUp, PageDown, Home, End', 'Change page'],
    ['Ctrl/Cmd + + , - , 0', 'Zoom'],
];

export function Help() {
    return (
        <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                {SHORTCUTS.map(([keys, what]) => (
                    <div key={keys} className="contents">
                        <dt className="font-mono text-xs text-gray-600">{keys}</dt>
                        <dd>{what}</dd>
                    </div>
                ))}
            </dl>
            <p>
                <strong className="font-medium text-ink">Changing existing text</strong> draws your new line over the
                old one. The old text stays in the file unless you turn on Erase the original, which saves those pages
                as pictures.
            </p>
            <p>
                <strong className="font-medium text-ink">Form fields</strong> in the PDF can be filled in on the page.
                Text in a picture or a scan is not found by search.
            </p>
            <p>
                <strong className="font-medium text-ink">Redact</strong> removes what is under the box from the saved
                file. The pages with redactions are saved as pictures, so their text cannot be selected or searched.
                Anything you added under a redaction is removed from the file too.
            </p>
            <p>
                <strong className="font-medium text-ink">Crop</strong> hides the rest of the page. It stays in the file,
                so redact it if it must be gone.
            </p>
            <p>
                <strong className="font-medium text-ink">Signature</strong> is placed as a picture. It is not a digital
                signature that can be verified. <strong className="font-medium text-ink">Password</strong> makes the
                saved file ask for it to open; a lost password cannot be recovered.
            </p>
            <p>
                <strong className="font-medium text-ink">Boxes</strong> hide what is under them on screen only, unless
                Erase the original is on.
            </p>
        </>
    );
}
