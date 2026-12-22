import type { Metadata } from 'next';
import { CreditList } from '@/components/credits/credit-list';
import { InfoPage } from '@/components/layout/info-page';
import { Sheet } from '@/components/shared/sheet';
import { ARTWORK_NOTE, CREDIT_GROUPS, TRADEMARK_NOTE } from '@/data/credits';
import { REPO_URL } from '@/data/site';

export const metadata: Metadata = {
    title: 'Credits and licences',
    description: 'The models, engines, libraries and fonts Xenkio is built with, each with its licence and source.',
    alternates: { canonical: '/credits' },
};

export default function CreditsPage() {
    return (
        <InfoPage
            title="Credits and licences"
            intro={
                <>
                    Xenkio is open source under{' '}
                    <a className="underline underline-offset-4" href={`${REPO_URL}/blob/master/LICENSE`}>
                        AGPL-3.0
                    </a>
                    . It uses the work listed here, each under its own licence
                </>
            }
        >
            <Sheet>
                <CreditList groups={CREDIT_GROUPS} />
            </Sheet>
            <p className="max-w-prose text-gray-700">
                {ARTWORK_NOTE} {TRADEMARK_NOTE}
            </p>
        </InfoPage>
    );
}
