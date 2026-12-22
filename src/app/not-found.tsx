import Link from 'next/link';
import { InfoPage } from '@/components/layout/info-page';
import { TornPage } from '@/components/shared/paper-page';
import { ToolLink } from '@/components/shared/tool-link';
import { toolsBySlug } from '@/lib/tool-slug';

const OFTEN_USED = toolsBySlug(['merge-pdf', 'image-compressor', 'background-remover', 'json-formatter']);

export default function NotFound() {
    return (
        <InfoPage title="This page does not exist" intro="The address may be mistyped, or the tool has moved">
            <div className="grid items-center gap-8 pt-6 md:grid-cols-2">
                <TornPage large className="mx-auto" />
                <div className="flex flex-col gap-5 md:pt-24">
                    <div className="flex flex-wrap gap-3">
                        <Link href="/tools" className="btn-primary">
                            Browse all tools
                        </Link>
                        <Link href="/" className="btn-secondary">
                            Go to the home page
                        </Link>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-ink">Often used</h2>
                    <ul className="-mx-3">
                        {OFTEN_USED.map((tool) => (
                            <li key={tool.slug}>
                                <ToolLink tool={tool} />
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </InfoPage>
    );
}
