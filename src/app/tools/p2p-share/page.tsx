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
                summary={'P2P Local Data Transfer sends text and files between two browsers over encrypted WebRTC, paired by a Peer ID. A public PeerJS broker and Google STUN server only help connect.'}
                questions={[
                    {
                        question: 'What are the limits?',
                        answer: '256 MB per file, one at a time; 512 MB of received files until cleared; 10,000 characters per message. Without a TURN relay, strict firewalls and some mobile carriers block connections.',
                    },
                    {
                        question: 'Who can see my IP address?',
                        answer: 'The PeerJS broker at 0.peerjs.com, the Google STUN server and your peer can see it. Share your ID with trusted people and decline unexpected requests.',
                    },
                ]}
            />
        </>
    );
}
