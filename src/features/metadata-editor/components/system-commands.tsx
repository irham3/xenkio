"use client"

import { useState } from "react"
import { CopyButton } from "@/components/shared"
import { buildCommands, type OriginAction, type System } from "../lib/commands"

const SYSTEMS: [System, string][] = [["mac", "macOS"], ["windows", "Windows"]]
const ORIGINS: [OriginAction, string][] = [["keep", "Keep"], ["remove", "Remove"], ["set", "Change"]]

function Choice<T extends string>({ legend, name, options, value, onChange }: {
    legend: string
    name: string
    options: [T, string][]
    value: T
    onChange: (value: T) => void
}) {
    return (
        <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-ink">{legend}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map(([option, label]) => (
                    <label
                        key={option}
                        className="flex min-h-11 cursor-pointer items-center rounded-full bg-washi-deep px-5 text-sm font-medium text-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2"
                    >
                        <input type="radio" name={name} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
                        {label}
                    </label>
                ))}
            </div>
        </fieldset>
    )
}

export function SystemCommands({ filename, onFilenameChange }: { filename: string; onFilenameChange: (name: string) => void }) {
    const [system, setSystem] = useState<System>("mac")
    const [created, setCreated] = useState("")
    const [modified, setModified] = useState("")
    const [origin, setOrigin] = useState<OriginAction>("keep")
    const [url, setUrl] = useState("")

    const commands = buildCommands({ system, filename, created, modified, origin, url })
    const originLabel = system === "mac" ? "Where from" : "Download source"

    return (
        <section aria-labelledby="system-info" className="panel space-y-4 p-5">
            <div className="space-y-1.5">
                <h2 id="system-info" className="text-lg font-semibold text-ink">File dates and {originLabel.toLowerCase()}</h2>
                <p className="text-sm text-gray-600">
                    Your computer stores these outside the file, so a website cannot change them. Choose the new values, then run the
                    command yourself.
                </p>
            </div>

            <Choice legend="Your computer" name="system" options={SYSTEMS} value={system} onChange={setSystem} />

            <label className="block space-y-1.5 text-sm font-medium text-ink">
                File name
                <input className="field w-full" value={filename} onChange={(e) => onFilenameChange(e.target.value)} placeholder="report.pdf" autoComplete="off" spellCheck={false} />
            </label>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <label className="block min-w-0 space-y-1.5 text-sm font-medium text-ink">
                    Created
                    <input type="datetime-local" step={1} className="field w-full" value={created} onChange={(e) => setCreated(e.target.value)} />
                </label>
                <label className="block min-w-0 space-y-1.5 text-sm font-medium text-ink">
                    Modified
                    <input type="datetime-local" step={1} className="field w-full" value={modified} onChange={(e) => setModified(e.target.value)} />
                </label>
            </div>

            <Choice legend={originLabel} name="origin" options={ORIGINS} value={origin} onChange={setOrigin} />

            {origin === "set" && (
                <label className="block space-y-1.5 text-sm font-medium text-ink">
                    New address
                    <input type="url" className="field w-full" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/report.pdf" autoComplete="off" />
                </label>
            )}

            {commands ? (
                <div className="space-y-3">
                    <pre tabIndex={0} aria-label="Command to run" className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-xs leading-relaxed text-white">
                        <code>{commands}</code>
                    </pre>
                    <CopyButton value={commands} label="Copy command" />
                    <p className="text-sm text-gray-600">
                        {system === "mac"
                            ? "Open Terminal in the folder that holds the file, then paste. Changing the created date needs Apple's Command Line Tools. Removing a Where from that does not exist shows an error you can ignore."
                            : "Open PowerShell in the folder that holds the file, then paste."}
                    </p>
                </div>
            ) : (
                <p className="text-sm text-gray-600">Enter a file name and pick a date or a {originLabel.toLowerCase()} change to get the command.</p>
            )}
        </section>
    )
}
