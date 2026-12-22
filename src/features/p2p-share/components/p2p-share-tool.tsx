'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { FilePreview } from '@/components/tools/file-preview';
import { ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { useP2PShare } from '../hooks/use-p2p-share';
import { downloadBlob, formatFileSize, MAX_TEXT_LENGTH } from '../lib/peer-utils';
import type { ConnectionStatus, ReceivedItem, Transfer } from '../types';

const STATUS_LABELS: Record<ConnectionStatus, string> = {
    off: 'Off',
    starting: 'Starting...',
    ready: 'Ready',
    incoming: 'Connection request',
    connecting: 'Connecting...',
    awaiting: 'Waiting for approval',
    connected: 'Connected',
    error: 'Error',
};

function ReceivedRow({ item, onCopy }: { item: ReceivedItem; onCopy: (text: string) => void }) {
    return (
        <li className="flex items-start gap-3 py-3">
            {item.kind === 'file' && <FilePreview file={item.blob} name={item.name} />}
            <div className="min-w-0 flex-1">
                {item.kind === 'text' ? (
                    <>
                        <p className="text-[0.9375rem] text-gray-600">
                            Text · {new Date(item.timestamp).toLocaleTimeString()}
                        </p>
                        <p className="break-words whitespace-pre-wrap text-ink">{item.text}</p>
                        <button type="button" onClick={() => onCopy(item.text)} className="link-action">
                            Copy text
                        </button>
                    </>
                ) : (
                    <>
                        <p className="text-[0.9375rem] text-gray-600">
                            File · {new Date(item.timestamp).toLocaleTimeString()} · integrity verified
                            {item.savedToDisk ? ' · saved to your device' : ''}
                        </p>
                        <p className="font-medium break-all text-ink">{item.name}</p>
                        <p className="text-[0.9375rem] text-gray-600">{formatFileSize(item.blob.size)}</p>
                        <button
                            type="button"
                            onClick={() => downloadBlob(item.blob, item.name)}
                            className="link-action"
                        >
                            Download
                        </button>
                    </>
                )}
            </div>
        </li>
    );
}

const STAGE_LABELS: Record<Transfer['stage'], string> = {
    preparing: 'Preparing',
    offered: 'Waiting for acceptance',
    transferring: 'Transferring',
    verifying: 'Verifying',
};

function TransferCard({
    transfer,
    onAccept,
    onCancel,
}: {
    transfer: Transfer;
    onAccept: () => void;
    onCancel: () => void;
}) {
    const isRequest = transfer.direction === 'receive' && transfer.stage === 'offered';
    const percent = transfer.size > 0 ? Math.round((transfer.bytes / transfer.size) * 100) : 0;

    return (
        <div className="space-y-2 border-y border-dashed border-gray-300 py-4" aria-live="polite">
            <h3 className="font-semibold text-ink">
                {isRequest ? 'Incoming file' : transfer.direction === 'send' ? 'Sending file' : 'Receiving file'}
            </h3>
            <p className="break-all text-ink">
                {transfer.name} <span className="text-gray-600">({formatFileSize(transfer.size)})</span>
            </p>
            {!isRequest && (
                <>
                    <progress
                        className="h-2 w-full accent-primary"
                        max={100}
                        value={percent}
                        aria-label="Transfer progress"
                    />
                    <p className="text-[0.9375rem] text-gray-600">
                        {STAGE_LABELS[transfer.stage]} · {percent}%
                    </p>
                </>
            )}
            {isRequest && <p className="text-gray-600">Accept only files you expect from someone you trust.</p>}
            <div className="flex gap-3">
                {isRequest && (
                    <button type="button" onClick={onAccept} className="btn-primary">
                        Accept
                    </button>
                )}
                <button type="button" onClick={onCancel} className="btn-secondary">
                    {isRequest ? 'Decline' : 'Cancel'}
                </button>
            </div>
        </div>
    );
}

export function P2PShareTool() {
    const {
        peerId,
        remoteId,
        status,
        transfer,
        receivedItems,
        sentCount,
        error,
        start,
        stop,
        connect,
        acceptConnection,
        declineConnection,
        disconnect,
        sendText,
        sendFile,
        acceptFile,
        cancelTransfer,
        clearReceived,
    } = useP2PShare();

    const [textInput, setTextInput] = useState('');
    const [remoteInput, setRemoteInput] = useState('');
    const [idCopied, setIdCopied] = useState(false);
    const [peerIdInput, setPeerIdInput] = useState('');

    const isConnected = status === 'connected';
    const isReady = status === 'ready';
    const isOff = status === 'off';
    const isDialling = status === 'connecting' || status === 'awaiting';

    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            return false;
        }
    };

    const handleCopyPeerId = async () => {
        if (!peerId) return;
        const copied = await copyToClipboard(peerId);
        if (!copied) {
            toast.error('Clipboard is not available on this browser/context');
            return;
        }

        setIdCopied(true);
        toast.success('Peer ID copied to clipboard');
        setTimeout(() => setIdCopied(false), 2000);
    };

    const handleConnect = () => {
        if (remoteInput.trim()) connect(remoteInput.trim());
    };

    const handleStart = () => {
        const problem = start(peerIdInput);
        if (problem) toast.error(problem);
    };

    const handleSendText = () => {
        if (!textInput.trim()) return;
        const ok = sendText(textInput.trim());
        if (ok) {
            setTextInput('');
            toast.success('Text sent');
        } else {
            toast.error('Not connected to a peer');
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void sendFile(file);
    };

    const handleCopyText = async (text: string) => {
        const copied = await copyToClipboard(text);
        if (!copied) {
            toast.error('Failed to copy text');
            return;
        }

        toast.success('Copied to clipboard');
    };

    const showInbox = isConnected || receivedItems.length > 0;

    return (
        <Spread>
            <Leaf
                title="This device"
                actions={
                    <span role="status" className="font-semibold text-gray-700">
                        {STATUS_LABELS[status]}
                    </span>
                }
            >
                {isOff || status === 'error' ? (
                    <>
                        <p className="text-pretty text-gray-600">
                            Starting contacts the public PeerJS broker (
                            <strong className="text-ink">0.peerjs.com</strong>) and a Google STUN server (
                            <strong className="text-ink">stun.l.google.com</strong>). Both see your IP address, as does
                            the person you connect to. Data travels encrypted between the two browsers, and both must
                            keep this page open.
                        </p>
                        <div className="space-y-1">
                            <label htmlFor="custom-peer-id" className="block font-medium text-ink">
                                Custom Peer ID (optional)
                            </label>
                            <input
                                id="custom-peer-id"
                                type="text"
                                value={peerIdInput}
                                onChange={(e) => setPeerIdInput(e.target.value)}
                                placeholder="Leave empty for a random ID"
                                maxLength={20}
                                className="field w-full"
                            />
                            <p className="text-[0.9375rem] text-pretty text-gray-600">
                                4 to 20 lowercase letters, numbers and hyphens. A custom ID is easy to guess and anyone
                                can claim it while you are offline.
                            </p>
                        </div>
                        <button type="button" onClick={handleStart} className="btn-primary self-start">
                            Start sharing
                        </button>
                    </>
                ) : (
                    <>
                        <div className="theme-fixed -rotate-1 bg-[#ffe08a] px-4 py-3 text-[#0a1a2a] shadow-md">
                            <p>Your Peer ID</p>
                            <code className="block font-mono text-xl font-bold break-all select-all">
                                {peerId ?? 'Generating…'}
                            </code>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-5">
                            <button type="button" onClick={handleCopyPeerId} disabled={!peerId} className="btn-primary">
                                {idCopied ? 'Copied' : 'Copy'}
                            </button>
                            <button type="button" onClick={stop} className="link-action">
                                Stop sharing
                            </button>
                        </div>
                    </>
                )}

                {error && <ErrorSlip>{error}</ErrorSlip>}

                {status === 'incoming' && (
                    <div role="alert" className="space-y-2 border-y border-dashed border-gray-300 py-4">
                        <h3 className="text-lg font-semibold text-ink">Connection request</h3>
                        <p className="text-gray-700">
                            <code className="font-mono break-all text-ink">{remoteId}</code> wants to connect. Accept
                            only if the person you are sharing with confirms this is their ID.
                        </p>
                        <div className="flex gap-3">
                            <button type="button" onClick={acceptConnection} className="btn-primary">
                                Accept
                            </button>
                            <button type="button" onClick={declineConnection} className="btn-secondary">
                                Decline
                            </button>
                        </div>
                    </div>
                )}

                {(isReady || isDialling) && (
                    <div className="space-y-2">
                        <label htmlFor="remote-id" className="block text-lg font-semibold text-ink">
                            Connect to the other device
                        </label>
                        <input
                            id="remote-id"
                            type="text"
                            value={remoteInput}
                            onChange={(e) => setRemoteInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
                            placeholder="Enter the other device's Peer ID…"
                            autoComplete="off"
                            spellCheck={false}
                            disabled={!isReady}
                            className="field w-full font-mono disabled:opacity-50"
                        />
                        <button
                            type="button"
                            onClick={isDialling ? disconnect : handleConnect}
                            disabled={isReady && !remoteInput.trim()}
                            className="btn-secondary"
                        >
                            {isDialling ? 'Cancel' : 'Connect'}
                        </button>
                        {status === 'awaiting' && (
                            <p className="text-gray-600">
                                Connected. Waiting for the other person to accept your request.
                            </p>
                        )}
                    </div>
                )}
            </Leaf>

            <Leaf title={isConnected || showInbox ? 'Send and receive' : 'How it travels'}>
                {!isConnected && !showInbox && (
                    <div className="flex flex-1 flex-col justify-center gap-4 py-4">
                        <svg viewBox="0 0 360 150" aria-hidden="true" className="h-auto w-full max-w-md">
                            <g fill="none" stroke="var(--color-ink)" strokeWidth="4" strokeLinejoin="round">
                                <rect x="6" y="30" width="96" height="66" rx="6" />
                                <path d="M0 112h108" />
                                <rect x="292" y="30" width="58" height="96" rx="10" />
                            </g>
                            <path
                                d="M112 70C160 14 230 14 282 66"
                                fill="none"
                                stroke="var(--color-gray-500)"
                                strokeWidth="3"
                                strokeDasharray="8 8"
                            />
                            <g transform="rotate(8 196 30)">
                                <rect x="178" y="12" width="36" height="44" fill="#ffe08a" />
                                <path d="M184 26h24M184 34h24M184 42h14" stroke="#0a1a2a" strokeWidth="2" />
                            </g>
                        </svg>
                        <p className="text-pretty text-gray-600">
                            Open this page on both devices, start sharing on each, then type one ID into the other. Text
                            and files go from browser to browser
                        </p>
                    </div>
                )}

                {isConnected && (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-x-3">
                            <p className="min-w-0 break-all text-gray-600">Connected to {remoteId}</p>
                            <button type="button" onClick={disconnect} className="link-action">
                                Disconnect
                            </button>
                        </div>
                        <label htmlFor="p2p-text" className="font-medium text-ink">
                            Send text
                        </label>
                        <textarea
                            id="p2p-text"
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            placeholder="Type your message…"
                            rows={3}
                            maxLength={MAX_TEXT_LENGTH}
                            className="field w-full resize-none"
                        />
                        <button
                            type="button"
                            onClick={handleSendText}
                            disabled={!textInput.trim()}
                            className="btn-primary self-start"
                        >
                            Send text
                        </button>
                        <label className="space-y-1">
                            <span className="block font-medium text-ink">
                                {transfer ? 'Finish the current transfer first' : 'Send a file'}
                            </span>
                            <input
                                type="file"
                                onChange={handleFileChange}
                                disabled={transfer !== null}
                                className="block w-full text-gray-600 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-gray-300 file:bg-surface file:px-4 file:font-semibold file:text-ink"
                            />
                        </label>
                        {sentCount > 0 && (
                            <p className="text-gray-600">
                                {sentCount} item{sentCount !== 1 ? 's' : ''} sent this session
                            </p>
                        )}
                    </>
                )}

                {transfer && (
                    <TransferCard transfer={transfer} onAccept={() => void acceptFile()} onCancel={cancelTransfer} />
                )}

                {showInbox && (
                    <section>
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-ink">
                                Received items{receivedItems.length > 0 && ` (${receivedItems.length})`}
                            </h3>
                            {receivedItems.length > 0 && (
                                <button type="button" onClick={clearReceived} className="link-action">
                                    Clear all
                                </button>
                            )}
                        </div>
                        {receivedItems.length === 0 ? (
                            <p className="text-gray-600">Nothing received yet</p>
                        ) : (
                            <ul className="divide-y divide-dashed divide-gray-300">
                                {receivedItems.map((item) => (
                                    <ReceivedRow key={item.id} item={item} onCopy={handleCopyText} />
                                ))}
                            </ul>
                        )}
                    </section>
                )}
            </Leaf>
        </Spread>
    );
}
