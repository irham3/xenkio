import { Metadata } from 'next';
import { TOOLS } from '@/data/tools';
import { notFound } from 'next/navigation';
import P2PShareClient from './client';
import { ToolGuide } from '@/components/tools/tool-guide';

const slug = 'p2p-share';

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
    const tool = TOOLS.find((t) => t.slug === slug);

    if (!tool) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'P2P Local Data Transfer',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        description: tool.description,
        featureList: [
            'Peer-to-peer file transfer via WebRTC',
            'Send text messages between devices',
            'Files up to 256 MB with progress and integrity check',
            'No server uploads; connections need approval on the receiving device',
            'Works in any modern browser',
            'Simple Peer ID sharing flow',
        ],
    };

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />

                <P2PShareClient />
            </div>
            <ToolGuide
                title={'How does P2P Local Data Transfer work?'}
                summary={'P2P Local Data Transfer sends text messages and files from one browser to another over an encrypted WebRTC connection, using a short Peer ID to pair them. File contents travel between the two devices. The public PeerJS broker and a Google STUN server only help set up the connection.'}
                steps={[
                    'Open this page on both devices and press Start Sharing.',
                    "Enter the other device's Peer ID under Connect to Peer.",
                    'Press Accept on the receiving device to approve the connection.',
                    'Type under Send Text or pick a file to send, and accept the file on the other side.',
                ]}
                questions={[
                    {
                        question: 'What is the largest file I can send?',
                        answer: 'Each file can be up to 256 MB, and one file transfers at a time. The receiving tab keeps at most 512 MB of received files until you clear the list. Text messages are limited to 10,000 characters. Both pages must stay open during the transfer.',
                    },
                    {
                        question: 'Who can see my IP address?',
                        answer: 'The PeerJS broker at 0.peerjs.com, the Google STUN server and the person you connect to can all see your IP address. Start sharing only when that is acceptable, share your ID with people you trust, and decline connection requests you do not expect.',
                    },
                    {
                        question: 'Why can the two devices fail to connect?',
                        answer: 'The tool uses STUN but no TURN relay, so it needs a direct route between the devices. Strict corporate networks, firewalls and some mobile carriers block that route. The attempt times out after 20 seconds; trying both devices on the same Wi-Fi often helps.',
                    },
                ]}
            />
        </>
    );
}
