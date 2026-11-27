export type ConnectionStatus =
    | 'off'
    | 'starting'
    | 'ready'
    | 'incoming'
    | 'connecting'
    | 'awaiting'
    | 'connected'
    | 'error';

/** Control messages, sent as JSON strings. File bytes travel as separate binary messages. */
export type PeerMessage =
    | { t: 'welcome' | 'decline' | 'busy' }
    | { t: 'text'; text: string }
    | { t: 'offer'; id: string; name: string; size: number; sha256: string }
    | { t: 'accept' | 'cancel'; id: string }
    | { t: 'result'; id: string; ok: boolean };

export type TransferStage = 'preparing' | 'offered' | 'transferring' | 'verifying';

export interface Transfer {
    direction: 'send' | 'receive';
    id: string;
    name: string;
    size: number;
    bytes: number;
    stage: TransferStage;
}

export type ReceivedItem =
    | { id: string; timestamp: number; kind: 'text'; text: string }
    | { id: string; timestamp: number; kind: 'file'; name: string; blob: Blob };
