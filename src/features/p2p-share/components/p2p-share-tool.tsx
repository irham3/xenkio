'use client';

import { useState } from 'react';
import { WarningCircle, Check, Copy, DownloadSimple, FileText, CircleNotch, ChatCircle, PaperPlaneTilt, Trash, UploadSimple, WifiHigh, WifiSlash, X, Play } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { useP2PShare } from '../hooks/use-p2p-share';
import { downloadBlob, formatFileSize, MAX_FILE_BYTES, MAX_TEXT_LENGTH } from '../lib/peer-utils';
import type { ConnectionStatus, ReceivedItem, Transfer } from '../types';

function StatusBadge({ status }: { status: ConnectionStatus }) {
    const map: Record<
        ConnectionStatus,
        { label: string; className: string }
    > = {
        off: { label: 'Off', className: 'bg-gray-100 text-gray-500' },
        starting: {
            label: 'Starting...',
            className: 'bg-yellow-50 text-yellow-600',
        },
        ready: { label: 'Ready', className: 'bg-blue-50 text-blue-600' },
        incoming: {
            label: 'Connection request',
            className: 'bg-yellow-50 text-yellow-600',
        },
        connecting: {
            label: 'Connecting...',
            className: 'bg-yellow-50 text-yellow-600',
        },
        awaiting: {
            label: 'Waiting for approval',
            className: 'bg-yellow-50 text-yellow-600',
        },
        connected: {
            label: 'Connected',
            className: 'bg-green-50 text-green-600',
        },
        error: { label: 'Error', className: 'bg-red-50 text-red-600' },
    };

    const { label, className } = map[status];
    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${className}`}
        >
            {status === 'starting' || status === 'connecting' || status === 'awaiting' ? (
                <CircleNotch size={10} className="animate-spin"  weight="duotone"/>
            ) : status === 'connected' ? (
                <WifiHigh size={10}  weight="duotone"/>
            ) : status === 'error' ? (
                <WifiSlash size={10}  weight="duotone"/>
            ) : null}
            {label}
        </span>
    );
}

function ReceivedItemCard({ item, onCopy }: {
    item: ReceivedItem;
    onCopy: (text: string) => void;
}) {
    const isText = item.kind === 'text';
    return (
        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="w-8 h-8 bg-white border border-gray-200 rounded-lg flex items-center justify-center shrink-0">
                {isText
                    ? <ChatCircle size={15} className="text-gray-500"  weight="duotone"/>
                    : <FileText size={15} className="text-gray-500"  weight="duotone"/>
                }
            </div>
            <div className="flex-1 min-w-0">
                {item.kind === 'text' ? (
                    <>
                        <p className="text-xs text-gray-400 mb-1">
                            Text · {new Date(item.timestamp).toLocaleTimeString()}
                        </p>
                        <p className="text-sm text-gray-800 whitespace-pre-wrap break-words">
                            {item.text}
                        </p>
                        <button
                            onClick={() => onCopy(item.text)}
                            className="mt-2 flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition-colors"
                        >
                            <Copy size={12}  weight="duotone"/>
                            Copy text
                        </button>
                    </>
                ) : (
                    <>
                        <p className="text-xs text-gray-400 mb-1">
                            File · {new Date(item.timestamp).toLocaleTimeString()} · integrity verified
                        </p>
                        <p className="text-sm font-medium text-gray-800 break-all">
                            {item.name}
                        </p>
                        <p className="text-xs text-gray-400">
                            {formatFileSize(item.blob.size)}
                        </p>
                        <button
                            onClick={() => downloadBlob(item.blob, item.name)}
                            className="mt-2 flex items-center gap-1.5 text-xs text-blue-500 hover:text-blue-700 transition-colors font-medium"
                        >
                            <DownloadSimple size={12}  weight="duotone"/>
                            Download
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

const STAGE_LABELS: Record<Transfer['stage'], string> = {
    preparing: 'Preparing',
    offered: 'Waiting for acceptance',
    transferring: 'Transferring',
    verifying: 'Verifying',
};

function TransferCard({ transfer, onAccept, onCancel }: {
    transfer: Transfer;
    onAccept: () => void;
    onCancel: () => void;
}) {
    const isRequest = transfer.direction === 'receive' && transfer.stage === 'offered';
    const percent = transfer.size > 0 ? Math.round((transfer.bytes / transfer.size) * 100) : 0;

    return (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3" aria-live="polite">
            <h2 className="font-semibold text-gray-900">
                {isRequest ? 'Incoming file' : transfer.direction === 'send' ? 'Sending file' : 'Receiving file'}
            </h2>
            <p className="text-sm text-gray-800 break-all">
                {transfer.name} <span className="text-gray-400">({formatFileSize(transfer.size)})</span>
            </p>
            {!isRequest && (
                <>
                    <progress
                        className="w-full h-2 accent-gray-900"
                        max={100}
                        value={percent}
                        aria-label="Transfer progress"
                    />
                    <p className="text-xs text-gray-500">
                        {STAGE_LABELS[transfer.stage]} · {percent}%
                    </p>
                </>
            )}
            {isRequest && (
                <p className="text-xs text-gray-500">Accept only files you expect from someone you trust.</p>
            )}
            <div className="flex gap-2">
                {isRequest && (
                    <button
                        onClick={onAccept}
                        className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm hover:bg-gray-700 transition-all"
                    >
                        Accept
                    </button>
                )}
                <button
                    onClick={onCancel}
                    className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm hover:bg-gray-50 transition-all"
                >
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

    return (
        <div className="max-w-3xl mx-auto space-y-5">
            {/* Start / identity */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="font-semibold text-gray-900">Your Peer ID</h2>
                    <StatusBadge status={status} />
                </div>

                {isOff || status === 'error' ? (
                    <div className="space-y-4">
                        <p className="text-sm text-gray-600 leading-relaxed">
                            Starting contacts the public PeerJS broker (<strong>0.peerjs.com</strong>) to register your ID
                            and a Google STUN server (<strong>stun.l.google.com</strong>) to find a route. Both see your IP
                            address, and so does the person you connect to. Text and files travel encrypted, directly
                            between the two browsers. Both devices must keep this page open.
                        </p>
                        <div className="space-y-2">
                            <label htmlFor="custom-peer-id" className="block text-xs font-medium text-gray-600">
                                Custom Peer ID (optional)
                            </label>
                            <input
                                id="custom-peer-id"
                                type="text"
                                value={peerIdInput}
                                onChange={(e) => setPeerIdInput(e.target.value)}
                                placeholder="Leave empty for a random ID"
                                maxLength={20}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                            />
                            <p className="text-[11px] text-gray-400">
                                4 to 20 lowercase letters, numbers and hyphens. A custom ID is easy to guess and anyone
                                can claim it while you are offline, so the random one is safer.
                            </p>
                        </div>
                        <button
                            onClick={handleStart}
                            className="flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-700 transition-all text-sm"
                        >
                            <Play size={16}  weight="duotone"/>
                            Start Sharing
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center gap-3">
                            <code className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono text-gray-800 truncate select-all">
                                {peerId ?? 'Generating…'}
                            </code>
                            <button
                                onClick={handleCopyPeerId}
                                disabled={!peerId}
                                className="flex items-center gap-2 px-4 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-700 disabled:opacity-40 transition-all shrink-0"
                            >
                                {idCopied
                                    ? <Check size={16}  weight="duotone"/>
                                    : <Copy size={16}  weight="duotone"/>
                                }
                                <span className="text-sm">{idCopied ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                        <p className="mt-2 text-xs text-gray-400">
                            Share this ID with the other person so they can connect to you.
                        </p>
                        <button
                            onClick={stop}
                            className="mt-3 px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm hover:bg-gray-50 transition-all"
                        >
                            Stop Sharing
                        </button>
                    </>
                )}
            </div>

            {/* Error banner */}
            {error && (
                <div role="alert" className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700">
                    <WarningCircle size={16} className="shrink-0"  weight="duotone"/>
                    <span className="text-sm break-words min-w-0">{error}</span>
                </div>
            )}

            {/* Incoming connection request */}
            {status === 'incoming' && (
                <div role="alert" className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
                    <h2 className="font-semibold text-gray-900">Connection request</h2>
                    <p className="text-sm text-gray-600">
                        <code className="font-mono text-gray-900 break-all">{remoteId}</code> wants to connect. Accept
                        only if the person you are sharing with confirms this is their ID.
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={acceptConnection}
                            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm hover:bg-gray-700 transition-all"
                        >
                            Accept
                        </button>
                        <button
                            onClick={declineConnection}
                            className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm hover:bg-gray-50 transition-all"
                        >
                            Decline
                        </button>
                    </div>
                </div>
            )}

            {/* Connect panel */}
            {(isReady || isDialling) && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <h2 className="font-semibold text-gray-900 mb-4">Connect to Peer</h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <input
                            type="text"
                            value={remoteInput}
                            onChange={(e) => setRemoteInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
                            placeholder="Enter the other device's Peer ID…"
                            aria-label="Other device's Peer ID"
                            autoComplete="off"
                            spellCheck={false}
                            disabled={!isReady}
                            className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 disabled:opacity-50"
                        />
                        <button
                            onClick={isDialling ? disconnect : handleConnect}
                            disabled={isReady && !remoteInput.trim()}
                            className="flex items-center justify-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-700 disabled:opacity-40 transition-all whitespace-nowrap text-sm"
                        >
                            {isDialling
                                ? <CircleNotch size={16} className="animate-spin"  weight="duotone"/>
                                : <WifiHigh size={16}  weight="duotone"/>
                            }
                            {isDialling ? 'Cancel' : 'Connect'}
                        </button>
                    </div>
                    {status === 'awaiting' && (
                        <p className="mt-2 text-xs text-gray-500">
                            Connected. Waiting for the other person to accept your request.
                        </p>
                    )}
                </div>
            )}

            {/* Send panel */}
            {isConnected && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="font-semibold text-gray-900">Send Data</h2>
                            <p className="text-xs text-gray-500 break-all">Connected to {remoteId}</p>
                        </div>
                        <button
                            onClick={disconnect}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors shrink-0"
                        >
                            <X size={14}  weight="duotone"/>
                            Disconnect
                        </button>
                    </div>

                    {/* Text */}
                    <div>
                        <label htmlFor="p2p-text" className="block text-sm font-medium text-gray-700 mb-2">
                            Send Text
                        </label>
                        <textarea
                            id="p2p-text"
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            placeholder="Type your message…"
                            rows={3}
                            maxLength={MAX_TEXT_LENGTH}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                        />
                        <button
                            onClick={handleSendText}
                            disabled={!textInput.trim()}
                            className="mt-2 flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-700 disabled:opacity-40 transition-all text-sm"
                        >
                            <PaperPlaneTilt size={14}  weight="duotone"/>
                            Send Text
                        </button>
                    </div>

                    <hr className="border-gray-100" />

                    {/* File */}
                    <div>
                        <p className="block text-sm font-medium text-gray-700 mb-2">
                            Send File (up to {formatFileSize(MAX_FILE_BYTES)})
                        </p>
                        <label className={`flex items-center gap-3 px-4 py-4 border-2 border-dashed border-gray-200 rounded-xl transition-colors focus-within:ring-2 focus-within:ring-gray-900 ${transfer ? 'opacity-50' : 'cursor-pointer hover:border-gray-400'}`}>
                            <UploadSimple size={18} className="text-gray-400"  weight="duotone"/>
                            <span className="text-sm text-gray-500">
                                {transfer ? 'Finish the current transfer first' : 'Click to select a file to send'}
                            </span>
                            <input
                                type="file"
                                className="sr-only"
                                onChange={handleFileChange}
                                disabled={transfer !== null}
                            />
                        </label>
                    </div>

                    {sentCount > 0 && (
                        <p className="text-xs text-gray-400">
                            {sentCount} item{sentCount !== 1 ? 's' : ''} sent this session
                        </p>
                    )}
                </div>
            )}

            {transfer && <TransferCard transfer={transfer} onAccept={acceptFile} onCancel={cancelTransfer} />}

            {/* Received items */}
            {(isConnected || receivedItems.length > 0) && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                            Received Items
                            {receivedItems.length > 0 && (
                                <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                                    {receivedItems.length}
                                </span>
                            )}
                        </h2>
                        {receivedItems.length > 0 && (
                            <button
                                onClick={clearReceived}
                                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <Trash size={14}  weight="duotone"/>
                                Clear all
                            </button>
                        )}
                    </div>

                    {receivedItems.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-400">Nothing received yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {receivedItems.map((item) => (
                                <ReceivedItemCard key={item.id} item={item} onCopy={handleCopyText} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
