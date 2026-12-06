import { Metadata } from 'next';
import { P2PShareTool } from '@/features/p2p-share/components/p2p-share-tool';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'P2P Local Data Transfer',
    description:
        'Send text and files between two browsers with peer-to-peer WebRTC. No uploads or accounts; a public broker and STUN server only set up the connection.',
    keywords: [
        'p2p file transfer',
        'peer to peer share',
        'webrtc file sharing',
        'local data transfer',
        'browser file sharing',
        'no upload file share',
        'direct transfer',
        'peerjs tool',
    ],
};

export default function P2PSharePage() {
    return (
        <ToolPage
            slug="p2p-share"
            name="P2P Local Data Transfer"
            category="UtilitiesApplication"
            features={[
                'Peer-to-peer file transfer via WebRTC',
                'Send text messages between devices',
                'Files of any size with progress and integrity check',
                'No server uploads; connections need approval on the receiving device',
                'Works in any modern browser',
                'Simple Peer ID sharing flow',
            ]}
            tool={<P2PShareTool />}
        >
            <ToolGuide
                title={'How does P2P Local Data Transfer work?'}
                summary={
                    'P2P Local Data Transfer sends text and files between two browsers over encrypted WebRTC, paired by a Peer ID. A public PeerJS broker and Google STUN server only help connect.'
                }
                questions={[
                    {
                        question: 'What are the limits?',
                        answer: 'One file at a time and 10,000 characters per message. Large files are saved straight to disk where the browser allows it, otherwise they stay in memory until you clear them. Without a TURN relay, strict firewalls and some mobile carriers block connections.',
                    },
                    {
                        question: 'Who can see my IP address?',
                        answer: 'The PeerJS broker at 0.peerjs.com, the Google STUN server and your peer can see it. Share your ID with trusted people and decline unexpected requests.',
                    },
                ]}
            />
        </ToolPage>
    );
}
