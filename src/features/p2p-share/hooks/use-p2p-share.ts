'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DataConnection, Peer as PeerType } from 'peerjs';
import { toast } from 'sonner';
import type { ConnectionStatus, PeerMessage, ReceivedItem, Transfer } from '../types';
import {
    CHUNK_BYTES,
    CUSTOM_PEER_ID_REGEX,
    DISK_RECEIVE_BYTES,
    MAX_TEXT_LENGTH,
    MEMORY_WARNING_BYTES,
    PEER_ID_REGEX,
    generatePeerId,
    parseMessage,
    sha256Hex,
} from '../lib/peer-utils';
import { DiskSink } from '../lib/disk-sink';
import { canSaveToDisk } from '@/features/video-compressor/lib/save-picker';

const BROKER_OPEN_TIMEOUT_MS = 15_000;
const BROKER_UNREACHABLE =
    'Could not reach the PeerJS broker. Peer-to-peer sharing needs an internet connection and cannot work offline.';
const NETWORK_ERRORS = new Set(['network', 'server-error', 'socket-error', 'socket-closed']);

/** STUN only. The TURN hosts in the PeerJS defaults no longer resolve. */
const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];
const CONNECT_TIMEOUT_MS = 20_000;
const REJECT_CLOSE_MS = 1_000;
const MAX_RECONNECTS = 3;
const MAX_ITEMS = 100;
const READ_BLOCK_BYTES = 64 * CHUNK_BYTES;
const BUFFER_HIGH_BYTES = 1024 * 1024;
const BUFFER_LOW_BYTES = 256 * 1024;
const PROGRESS_INTERVAL_MS = 150;

type ActiveTransfer =
    | (Transfer & { direction: 'send'; file: File })
    | (Transfer & { direction: 'receive'; sha256: string; chunks: ArrayBuffer[]; disk?: DiskSink });

/** Lets the data channel empty its send buffer before more is queued. */
function waitForDrain(channel: RTCDataChannel): Promise<void> {
    if (channel.readyState !== 'open' || channel.bufferedAmount <= BUFFER_HIGH_BYTES) return Promise.resolve();
    channel.bufferedAmountLowThreshold = BUFFER_LOW_BYTES;
    return new Promise((resolve) => {
        const done = () => {
            channel.removeEventListener('bufferedamountlow', done);
            channel.removeEventListener('close', done);
            resolve();
        };
        channel.addEventListener('bufferedamountlow', done);
        channel.addEventListener('close', done);
    });
}

/** Tells an unwanted connection why, then closes it. */
function rejectConnection(conn: DataConnection, reason: 'busy' | 'decline'): void {
    const refuse = () => {
        conn.send(JSON.stringify({ t: reason }));
        setTimeout(() => conn.close(), REJECT_CLOSE_MS);
    };
    if (conn.open) refuse();
    else {
        conn.on('open', refuse);
        setTimeout(() => conn.close(), CONNECT_TIMEOUT_MS);
    }
}

export function useP2PShare() {
    const peerRef = useRef<PeerType | null>(null);
    const connRef = useRef<DataConnection | null>(null);
    /** True once both people agreed to the connection. Nothing else is processed before that. */
    const approvedRef = useRef(false);
    const transferRef = useRef<ActiveTransfer | null>(null);
    const connectTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const lastProgressRef = useRef(0);
    const retainedRef = useRef(0);
    const pickingRef = useRef(false);

    /** Null while sharing is off. A new object restarts the peer. */
    const [session, setSession] = useState<{ customId: string | null } | null>(null);
    const [peerId, setPeerId] = useState<string | null>(null);
    const [remoteId, setRemoteId] = useState<string | null>(null);
    const [status, setStatus] = useState<ConnectionStatus>('off');
    const [transfer, setTransfer] = useState<Transfer | null>(null);
    const [receivedItems, setReceivedItems] = useState<ReceivedItem[]>([]);
    const [sentCount, setSentCount] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const publishTransfer = useCallback(() => {
        const active = transferRef.current;
        setTransfer(
            active && {
                direction: active.direction,
                id: active.id,
                name: active.name,
                size: active.size,
                bytes: active.bytes,
                stage: active.stage,
            },
        );
    }, []);

    const publishProgress = useCallback(() => {
        const now = performance.now();
        if (now - lastProgressRef.current < PROGRESS_INTERVAL_MS) return;
        lastProgressRef.current = now;
        publishTransfer();
    }, [publishTransfer]);

    const setActiveTransfer = useCallback(
        (next: ActiveTransfer | null) => {
            const previous = transferRef.current;
            if (previous?.direction === 'receive' && previous !== next) void previous.disk?.abort();
            transferRef.current = next;
            publishTransfer();
        },
        [publishTransfer],
    );

    const sendMessage = useCallback((message: PeerMessage): boolean => {
        const conn = connRef.current;
        if (!conn?.open || !approvedRef.current) return false;
        conn.send(JSON.stringify(message));
        return true;
    }, []);

    /** Forgets the current connection and everything in flight on it. */
    const dropConnection = useCallback(
        (reason: string | null) => {
            clearTimeout(connectTimerRef.current);
            const conn = connRef.current;
            connRef.current = null;
            approvedRef.current = false;
            conn?.close();
            setActiveTransfer(null);
            setRemoteId(null);
            setStatus(peerRef.current ? 'ready' : 'off');
            setError(reason);
        },
        [setActiveTransfer],
    );

    const addItem = useCallback((item: ReceivedItem) => {
        setReceivedItems((prev) => {
            const next = [item, ...prev].slice(0, MAX_ITEMS);
            // Count only what is still held in memory, so items pushed off the list stop counting.
            retainedRef.current = next.reduce(
                (total, entry) => total + (entry.kind === 'file' && !entry.savedToDisk ? entry.blob.size : 0),
                0,
            );
            return next;
        });
    }, []);

    const finishReceive = useCallback(
        async (active: Extract<ActiveTransfer, { direction: 'receive' }>) => {
            active.stage = 'verifying';
            publishTransfer();
            const { disk } = active;
            let blob: Blob;
            try {
                // Always saved as opaque bytes, whatever type the sender claims.
                blob = disk ? await disk.finish() : new Blob(active.chunks, { type: 'application/octet-stream' });
            } catch {
                if (transferRef.current !== active) return;
                sendMessage({ t: 'result', id: active.id, ok: false });
                setError(`"${active.name}" could not be written to disk.`);
                setActiveTransfer(null);
                return;
            }
            if (disk) active.disk = undefined;
            active.chunks = [];
            const ok = await sha256Hex(blob).then(
                (hash) => hash === active.sha256,
                () => false,
            );
            if (transferRef.current !== active) return;

            sendMessage({ t: 'result', id: active.id, ok });
            if (ok) {
                addItem({
                    id: crypto.randomUUID(),
                    timestamp: Date.now(),
                    kind: 'file',
                    name: active.name,
                    blob,
                    savedToDisk: Boolean(disk),
                });
            } else {
                setError(
                    disk
                        ? `"${active.name}" failed the integrity check. Delete the saved file and ask for it again.`
                        : `"${active.name}" failed the integrity check and was discarded.`,
                );
            }
            setActiveTransfer(null);
        },
        [addItem, publishTransfer, sendMessage, setActiveTransfer],
    );

    const receiveChunk = useCallback(
        (chunk: ArrayBuffer) => {
            const active = transferRef.current;
            // Chunks still in flight after a cancel are ignored.
            if (active?.direction !== 'receive' || active.stage !== 'transferring') return;

            // Fixed chunk sizes also stop a flood of tiny chunks from exhausting memory.
            if (chunk.byteLength !== Math.min(CHUNK_BYTES, active.size - active.bytes)) {
                sendMessage({ t: 'cancel', id: active.id });
                setActiveTransfer(null);
                setError('The sender’s data did not match the announced file. It was discarded.');
                return;
            }
            if (active.disk) active.disk.push(chunk);
            else active.chunks.push(chunk);
            active.bytes += chunk.byteLength;
            if (active.bytes === active.size) void finishReceive(active);
            else publishProgress();
        },
        [finishReceive, publishProgress, sendMessage, setActiveTransfer],
    );

    const pumpFile = useCallback(
        async (active: Extract<ActiveTransfer, { direction: 'send' }>) => {
            const conn = connRef.current;
            if (!conn) return;
            const isCurrent = () => transferRef.current === active && connRef.current === conn && conn.open;
            active.stage = 'transferring';
            publishTransfer();

            try {
                for (let start = 0; start < active.size; start += READ_BLOCK_BYTES) {
                    const block = await active.file.slice(start, start + READ_BLOCK_BYTES).arrayBuffer();
                    for (let offset = 0; offset < block.byteLength; offset += CHUNK_BYTES) {
                        await waitForDrain(conn.dataChannel);
                        if (!isCurrent()) return;
                        const chunk = block.slice(offset, offset + CHUNK_BYTES);
                        conn.send(chunk);
                        active.bytes += chunk.byteLength;
                        publishProgress();
                    }
                }
            } catch {
                if (!isCurrent()) return;
                sendMessage({ t: 'cancel', id: active.id });
                setActiveTransfer(null);
                setError(`Could not read "${active.name}". The transfer was cancelled.`);
                return;
            }
            active.stage = 'verifying';
            publishTransfer();
        },
        [publishProgress, publishTransfer, sendMessage, setActiveTransfer],
    );

    const handleMessage = useCallback(
        (message: PeerMessage) => {
            const active = transferRef.current;
            switch (message.t) {
                case 'text':
                    addItem({ id: crypto.randomUUID(), timestamp: Date.now(), kind: 'text', text: message.text });
                    break;
                case 'offer':
                    if (active) {
                        sendMessage({ t: 'cancel', id: message.id });
                    } else {
                        setActiveTransfer({
                            direction: 'receive',
                            id: message.id,
                            name: message.name,
                            size: message.size,
                            sha256: message.sha256,
                            bytes: 0,
                            chunks: [],
                            stage: 'offered',
                        });
                    }
                    break;
                case 'accept':
                    if (active?.direction === 'send' && active.id === message.id && active.stage === 'offered') {
                        void pumpFile(active);
                    }
                    break;
                case 'result':
                    if (active?.direction !== 'send' || active.id !== message.id) break;
                    if (message.ok) {
                        setSentCount((n) => n + 1);
                        toast.success(`"${active.name}" delivered and verified`);
                    } else {
                        setError(`"${active.name}" arrived damaged. Send it again.`);
                    }
                    setActiveTransfer(null);
                    break;
                case 'cancel':
                    if (active?.id !== message.id) break;
                    setActiveTransfer(null);
                    setError(`The transfer of "${active.name}" was declined or cancelled by the other side.`);
                    break;
            }
        },
        [addItem, pumpFile, sendMessage, setActiveTransfer],
    );

    /** `dialled` is true when this device started the connection. */
    const bindConnection = useCallback(
        (conn: DataConnection, dialled: boolean) => {
            connRef.current = conn;
            approvedRef.current = false;
            setRemoteId(conn.peer);
            setError(null);

            conn.on('data', (data) => {
                if (connRef.current !== conn) return;
                if (data instanceof ArrayBuffer) {
                    if (approvedRef.current) receiveChunk(data);
                    return;
                }
                const message = typeof data === 'string' ? parseMessage(data) : null;
                if (!message) return;
                if (message.t === 'decline') dropConnection('The other device declined the connection.');
                else if (message.t === 'busy') dropConnection('The other device is busy with another connection.');
                else if (approvedRef.current) handleMessage(message);
                // Only the dialling side may be approved remotely; the other side needs a click.
                else if (message.t === 'welcome' && dialled) {
                    approvedRef.current = true;
                    setStatus('connected');
                }
            });
            conn.on('close', () => {
                if (connRef.current === conn) dropConnection('The connection was closed.');
            });
            conn.on('error', (err) => {
                if (connRef.current === conn) dropConnection(`Connection error: ${err.message}`);
            });
        },
        [dropConnection, handleMessage, receiveChunk],
    );

    useEffect(() => {
        if (!session) return;
        let disposed = false;
        let opened = false;
        let reconnects = 0;
        let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

        const fail = (message: string) => {
            setError(message);
            setStatus('error');
        };
        // The PeerJS broker needs the internet; without it the socket can stay half-open.
        const openTimer = setTimeout(() => {
            if (!opened && !disposed) fail(BROKER_UNREACHABLE);
        }, BROKER_OPEN_TIMEOUT_MS);

        import('peerjs')
            .then(({ default: Peer }) => {
                if (disposed) return;
                const peer = new Peer(session.customId ?? generatePeerId(), {
                    config: { iceServers: ICE_SERVERS },
                });
                peerRef.current = peer;

                peer.on('open', (id) => {
                    reconnects = 0;
                    clearTimeout(openTimer);
                    setPeerId(id);
                    if (!opened) setStatus('ready');
                    else setError(null);
                    opened = true;
                });

                peer.on('connection', (conn) => {
                    // Other serializations reassemble data inside PeerJS without limits.
                    if (conn.serialization !== 'raw' || !conn.reliable) {
                        conn.close();
                        return;
                    }
                    // One partner at a time, so a stranger cannot take over a session.
                    if (connRef.current) {
                        rejectConnection(conn, 'busy');
                        return;
                    }
                    bindConnection(conn, false);
                    setStatus('incoming');
                });

                peer.on('error', (err) => {
                    if (err.type === 'peer-unavailable' && !approvedRef.current) {
                        dropConnection('No device with that ID is online. Check the ID and try again.');
                    } else if (err.type === 'unavailable-id' && !opened) {
                        if (session.customId) {
                            toast.error(`"${session.customId}" is already in use. Switched to a random ID.`);
                        }
                        setSession({ customId: null });
                    } else if (!opened) {
                        fail(
                            NETWORK_ERRORS.has(err.type)
                                ? BROKER_UNREACHABLE
                                : `Could not start sharing: ${err.message}`,
                        );
                    } else {
                        setError(err.message);
                    }
                });

                // Only the broker link dropped; an open data connection keeps working.
                peer.on('disconnected', () => {
                    if (!opened || peer.destroyed) return;
                    if (reconnects >= MAX_RECONNECTS) {
                        setError(
                            'Lost contact with the PeerJS broker. Stop sharing and start again to accept new connections.',
                        );
                        return;
                    }
                    reconnects += 1;
                    reconnectTimer = setTimeout(() => {
                        if (!peer.destroyed && peer.disconnected) peer.reconnect();
                    }, 2000 * reconnects);
                });
            })
            .catch(() => {
                if (!disposed) fail('Could not load the sharing library. Reload the page and try again.');
            });

        return () => {
            disposed = true;
            clearTimeout(openTimer);
            clearTimeout(reconnectTimer);
            clearTimeout(connectTimerRef.current);
            connRef.current = null;
            approvedRef.current = false;
            const inFlight = transferRef.current;
            if (inFlight?.direction === 'receive') void inFlight.disk?.abort();
            transferRef.current = null;
            peerRef.current?.destroy();
            peerRef.current = null;
        };
    }, [session, bindConnection, dropConnection]);

    const resetView = useCallback((nextStatus: ConnectionStatus) => {
        setPeerId(null);
        setRemoteId(null);
        setTransfer(null);
        setError(null);
        setStatus(nextStatus);
    }, []);

    /** Starts (or restarts) sharing. Returns an error message for an unusable custom ID. */
    const start = useCallback(
        (requestedId: string): string | null => {
            const customId = requestedId.trim().toLowerCase();
            if (customId && !CUSTOM_PEER_ID_REGEX.test(customId)) {
                return 'Custom ID must be 4 to 20 characters: a-z, 0-9 and single hyphens between them.';
            }
            resetView('starting');
            setSession({ customId: customId || null });
            return null;
        },
        [resetView],
    );

    const stop = useCallback(() => {
        resetView('off');
        setSession(null);
    }, [resetView]);

    const connect = useCallback(
        (targetId: string) => {
            const peer = peerRef.current;
            if (!peer || connRef.current) return;
            if (peer.disconnected) {
                setError('Not connected to the broker yet. Wait a moment or restart sharing.');
                return;
            }
            if (!PEER_ID_REGEX.test(targetId) || targetId === peer.id) {
                setError('Enter the other device’s ID, not your own.');
                return;
            }

            const conn = peer.connect(targetId, { reliable: true, serialization: 'raw' });
            bindConnection(conn, true);
            setStatus('connecting');
            conn.on('open', () => {
                if (connRef.current !== conn) return;
                clearTimeout(connectTimerRef.current);
                if (!approvedRef.current) setStatus('awaiting');
            });
            connectTimerRef.current = setTimeout(() => {
                if (connRef.current === conn && !conn.open) {
                    dropConnection(
                        'Could not reach that device. Strict networks or firewalls can block direct connections.',
                    );
                }
            }, CONNECT_TIMEOUT_MS);
        },
        [bindConnection, dropConnection],
    );

    const acceptConnection = useCallback(() => {
        const conn = connRef.current;
        if (!conn) return;
        const welcome = () => {
            if (connRef.current !== conn) return;
            approvedRef.current = true;
            sendMessage({ t: 'welcome' });
            setStatus('connected');
        };
        if (conn.open) welcome();
        else conn.on('open', welcome);
    }, [sendMessage]);

    const declineConnection = useCallback(() => {
        const conn = connRef.current;
        if (!conn) return;
        connRef.current = null;
        rejectConnection(conn, 'decline');
        dropConnection(null);
    }, [dropConnection]);

    const disconnect = useCallback(() => dropConnection(null), [dropConnection]);

    const sendText = useCallback(
        (text: string): boolean => {
            if (text.length > MAX_TEXT_LENGTH || !sendMessage({ t: 'text', text })) return false;
            setSentCount((n) => n + 1);
            return true;
        },
        [sendMessage],
    );

    /** Offers a file; its bytes are sent only after the receiver accepts. */
    const sendFile = useCallback(
        async (file: File) => {
            if (!approvedRef.current || transferRef.current) return;
            setError(null);
            const active: ActiveTransfer = {
                direction: 'send',
                id: crypto.randomUUID(),
                name: file.name,
                size: file.size,
                bytes: 0,
                stage: 'preparing',
                file,
            };
            setActiveTransfer(active);
            // False once the transfer was cancelled or the connection dropped.
            const isCurrent = () => transferRef.current === active;

            try {
                const sha256 = await sha256Hex(file);
                if (!isCurrent()) return;
                active.stage = 'offered';
                publishTransfer();
                sendMessage({ t: 'offer', id: active.id, name: file.name, size: file.size, sha256 });
            } catch {
                if (!isCurrent()) return;
                setActiveTransfer(null);
                setError(`Could not read "${file.name}".`);
            }
        },
        [publishTransfer, sendMessage, setActiveTransfer],
    );

    const acceptFile = useCallback(async () => {
        const active = transferRef.current;
        if (active?.direction !== 'receive' || active.stage !== 'offered' || pickingRef.current) return;

        if (active.size >= DISK_RECEIVE_BYTES && canSaveToDisk()) {
            pickingRef.current = true;
            try {
                const handle = await window.showSaveFilePicker?.({ suggestedName: active.name });
                if (handle) active.disk = await DiskSink.open(handle);
            } catch (error) {
                pickingRef.current = false;
                // Closing the dialog leaves the offer open, so the user can choose again or cancel.
                if (error instanceof DOMException && error.name === 'AbortError') return;
                toast.warning('Could not save to disk. The file will be kept in memory.');
            }
            pickingRef.current = false;
            if (transferRef.current !== active || active.stage !== 'offered') {
                void active.disk?.abort();
                return;
            }
        }
        if (!active.disk && retainedRef.current + active.size > MEMORY_WARNING_BYTES) {
            toast.warning('This file is large and will be kept in memory. Download it, then clear received items.');
        }

        active.stage = 'transferring';
        publishTransfer();
        sendMessage({ t: 'accept', id: active.id });
        if (active.size === 0) void finishReceive(active);
    }, [finishReceive, publishTransfer, sendMessage]);

    const cancelTransfer = useCallback(() => {
        const active = transferRef.current;
        if (!active) return;
        sendMessage({ t: 'cancel', id: active.id });
        setActiveTransfer(null);
    }, [sendMessage, setActiveTransfer]);

    const clearReceived = useCallback(() => {
        retainedRef.current = 0;
        setReceivedItems([]);
    }, []);

    return {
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
    };
}
