import { FileImport, useFileImport } from './file-import';

// Paste box with file upload
export function TableInput({
    value,
    onChange,
    placeholder,
    label,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    label: string;
}) {
    const fileImport = useFileImport(onChange);
    return (
        <div className="flex flex-1 flex-col gap-2">
            <textarea
                aria-label={label}
                className="ruled"
                placeholder={placeholder}
                value={value}
                spellCheck={false}
                onChange={(e) => onChange(e.target.value)}
            />
            <FileImport controller={fileImport} />
        </div>
    );
}
