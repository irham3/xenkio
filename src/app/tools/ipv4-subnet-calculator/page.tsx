import { Metadata } from 'next';
import Ipv4SubnetCalculatorClient from './client';
import { GuideSection } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'IPv4 Subnet Calculator for CIDR and Netmasks',
    description:
        'Calculate IPv4 subnets instantly. Convert CIDR to subnet mask, wildcard mask, network address, broadcast address, usable host range, and binary values.',
    keywords: [
        'ipv4 subnet calculator',
        'subnet calculator',
        'cidr calculator',
        'network address calculator',
        'broadcast address calculator',
        'subnet mask calculator',
        'wildcard mask calculator',
        'ip calculator',
        'host range calculator',
        'ipv4 cidr',
    ],
};

export default function Ipv4SubnetCalculatorPage() {
    return (
        <ToolPage
            slug="ipv4-subnet-calculator"
            name="IPv4 Subnet Calculator"
            category="DeveloperApplication"
            features={[
                'Convert CIDR prefix to subnet mask',
                'Calculate network and broadcast addresses',
                'Find first and last usable host addresses',
                'Calculate total and usable host counts',
                'Show wildcard masks for network rules',
                'Display binary IPv4 breakdowns',
            ]}
            tool={<Ipv4SubnetCalculatorClient />}
        >
            <GuideSection title="How IPv4 subnetting works">
                <p>
                    The CIDR prefix says how many of the 32 bits identify the network. A /24 prefix equals the mask
                    255.255.255.0 and leaves 8 host bits. In most subnets the first and last addresses are the network
                    and broadcast addresses, while /31 links and /32 host routes are special cases.
                </p>
            </GuideSection>
        </ToolPage>
    );
}
