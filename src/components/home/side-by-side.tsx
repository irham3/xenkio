import { CloudArrowUp } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { REPO_URL } from '@/data/site';
import { cn } from '@/lib/utils';

type Answer = { mark: Mark; text: string };
type Mark = keyof typeof MARKS;

const MARKS = {
    yes: { label: 'Yes', color: 'fill-[#12692f]', path: 'M9 16.5l5 5 9.5-11' },
    no: { label: 'No', color: 'fill-[#b3261e]', path: 'M10.5 10.5l11 11M21.5 10.5l-11 11' },
    sometimes: { label: 'Sometimes', color: 'fill-[#9a5b00]', path: 'M9.5 16h13' },
};

// Every row is a public claim: change it before the facts change.
const ROWS: { topic: string; xenkio: Answer; usual: Answer }[] = [
    {
        topic: 'Your file stays on your device',
        xenkio: { mark: 'yes', text: 'Yes, with every file tool' },
        usual: { mark: 'no', text: 'No, it is uploaded' },
    },
    {
        topic: 'No daily limit or paid tier',
        xenkio: { mark: 'yes', text: 'Never capped' },
        usual: { mark: 'sometimes', text: 'Often capped until you pay' },
    },
    {
        topic: 'No account',
        xenkio: { mark: 'yes', text: 'None to create' },
        usual: { mark: 'sometimes', text: 'Often needed for full access' },
    },
    {
        topic: 'Works without internet',
        xenkio: { mark: 'yes', text: 'Yes, for tools you saved' },
        usual: { mark: 'no', text: 'Stops working' },
    },
    {
        topic: 'Open source',
        xenkio: { mark: 'yes', text: 'Read it or run your own copy' },
        usual: { mark: 'no', text: 'Usually closed' },
    },
];

function Verdict({ answer: { mark, text } }: { answer: Answer }) {
    const { label, color, path } = MARKS[mark];
    return (
        <span className="flex items-start gap-2.5 sm:items-center sm:gap-3">
            <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7 shrink-0 sm:size-[2.125rem]">
                <path
                    className={color}
                    d="M15.6 1.6c5-.3 9.700 1.700 12.300 5.700 2.900 4.500 3.100 11 .4 15.700-2.600 4.600-7.700 7.500-13 7.300-5.100-.2-9.900-3.300-12.200-7.900C.8 17.700 1.100 11.900 3.900 7.700 6.500 3.900 10.900 1.900 15.600 1.600z"
                />
                <path
                    d={path}
                    fill="none"
                    stroke="#fff"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span className="max-sm:pt-0.5">
                <span className="sr-only">{label}: </span>
                {text}
            </span>
        </span>
    );
}

/** What sets Xenkio apart from sites that process files on a server, as a checklist. */
export function SideBySide() {
    return (
        <section aria-labelledby="compare" className="mx-auto w-full max-w-[74rem] px-4 pt-14 pb-4 sm:px-8">
            <h2 id="compare" className="mb-4 text-2xl font-semibold tracking-tight text-ink">
                Side by side
            </h2>
            {/* The explicit roles keep the table a table where a phone lays it out as blocks. */}
            <table
                role="table"
                aria-labelledby="compare"
                className="w-full table-fixed border-separate border-spacing-0 text-left text-base max-sm:block sm:text-[1.0625rem]"
            >
                <thead role="rowgroup" className="max-sm:block">
                    <tr role="row" className="max-sm:grid max-sm:grid-cols-2 max-sm:gap-2.5">
                        <td className="w-[32%] max-sm:hidden" />
                        <th
                            role="columnheader"
                            scope="col"
                            className="rounded-t-2xl bg-marker px-4 py-3.5 text-lg font-semibold text-[#0a1a2a] max-sm:rounded-2xl sm:w-[34%] sm:px-5 sm:text-xl"
                        >
                            <span className="flex items-center gap-2.5">
                                <XenkioLogo className="size-6 shrink-0" />
                                Xenkio
                            </span>
                        </th>
                        <th
                            role="columnheader"
                            scope="col"
                            className="px-4 py-3.5 text-lg font-semibold text-ink max-sm:rounded-2xl max-sm:bg-washi-deep sm:px-5 sm:text-xl"
                        >
                            <span className="flex items-center gap-2.5">
                                <CloudArrowUp aria-hidden="true" weight="bold" className="size-6 shrink-0" />
                                Upload sites
                            </span>
                        </th>
                    </tr>
                </thead>
                <tbody role="rowgroup" className="max-sm:block">
                    {ROWS.map(({ topic, xenkio, usual }, index) => {
                        const last = index === ROWS.length - 1;
                        const rule = last ? '' : 'sm:border-b sm:border-dashed sm:border-gray-300';
                        return (
                            <tr
                                key={topic}
                                role="row"
                                className={cn(
                                    'max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-2.5 max-sm:py-4',
                                    !last && 'max-sm:border-b max-sm:border-dashed max-sm:border-gray-300',
                                )}
                            >
                                <th
                                    role="rowheader"
                                    scope="row"
                                    className={cn(
                                        'font-semibold text-ink max-sm:col-span-2 max-sm:pb-2.5 max-sm:text-lg sm:py-4 sm:pr-4',
                                        rule,
                                    )}
                                >
                                    {topic}
                                </th>
                                <td
                                    role="cell"
                                    className={cn(
                                        'font-semibold text-ink sm:bg-surface sm:px-5 sm:py-4',
                                        last && 'sm:rounded-b-2xl',
                                        rule,
                                    )}
                                >
                                    <Verdict answer={xenkio} />
                                </td>
                                <td role="cell" className={cn('text-gray-700 sm:px-5 sm:py-4', rule)}>
                                    <Verdict answer={usual} />
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <p className="mt-5 text-gray-600">
                Some tools do need the network.{' '}
                <Link href="/how-it-works" className="font-medium text-ink underline underline-offset-4">
                    See which ones
                </Link>{' '}
                or{' '}
                <a href={REPO_URL} className="font-medium text-ink underline underline-offset-4">
                    read the source
                </a>
            </p>
        </section>
    );
}
