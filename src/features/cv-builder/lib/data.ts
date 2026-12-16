export interface Entry {
    /** Job title or degree. */
    heading: string;
    /** Employer or school, and place. */
    place: string;
    dates: string;
    /** One point per line. */
    details: string;
}

export interface Section {
    heading: string;
    text: string;
}

export interface Cv {
    name: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    links: string;
    summary: string;
    experience: Entry[];
    education: Entry[];
    /** One group per line, such as "Languages: Indonesian, English". */
    skills: string;
    sections: Section[];
}

export const emptyEntry = (): Entry => ({ heading: '', place: '', dates: '', details: '' });

export const emptyCv = (): Cv => ({
    name: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    links: '',
    summary: '',
    experience: [emptyEntry()],
    education: [emptyEntry()],
    skills: '',
    sections: [],
});

/** A made-up person, so that the layouts can be seen before anything is typed. */
export const sampleCv = (): Cv => ({
    name: 'Ratna Wulandari',
    headline: 'Procurement officer',
    email: 'ratna@example.com',
    phone: '+62 812 0000 1234',
    location: 'Semarang',
    links: 'example.com/ratna',
    summary:
        'Six years buying packaging and raw materials for food manufacturers. I compare suppliers on delivered cost, keep contracts current and report shortages early enough to act on them.',
    experience: [
        {
            heading: 'Procurement officer',
            place: 'A food manufacturer, Semarang',
            dates: '2021 to now',
            details:
                'Manage 40 suppliers of cartons, film and labels\nMoved three items to local suppliers, cutting lead time from five weeks to two\nPrepare the monthly stock and price report for the plant manager',
        },
        {
            heading: 'Purchasing assistant',
            place: 'A packaging distributor, Surabaya',
            dates: '2018 to 2021',
            details:
                'Raised purchase orders and checked them against delivery notes\nKept the supplier price list up to date',
        },
    ],
    education: [
        {
            heading: 'Bachelor of Industrial Engineering',
            place: 'A university in Central Java',
            dates: '2014 to 2018',
            details: '',
        },
    ],
    skills: 'Buying: tendering, contract renewal, supplier scoring\nTools: spreadsheets, SAP purchasing\nLanguages: Indonesian, English',
    sections: [],
});

const LIMIT = 5_000;
const MOST = 40;

const text = (value: unknown): string => (typeof value === 'string' ? value.slice(0, LIMIT) : '');

const record = (value: unknown): Record<string, unknown> =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

const list = <T>(value: unknown, read: (item: Record<string, unknown>) => T): T[] =>
    Array.isArray(value) ? value.slice(0, MOST).map((item) => read(record(item))) : [];

const entry = (item: Record<string, unknown>): Entry => ({
    heading: text(item.heading),
    place: text(item.place),
    dates: text(item.dates),
    details: text(item.details),
});

/** A CV from a saved file. Anything that is not the expected kind of value is left empty. */
export function parseCv(json: string): Cv {
    const data = record(JSON.parse(json));
    if (!('name' in data) || !('experience' in data)) throw new Error('This is not a CV saved by this tool.');
    return {
        name: text(data.name),
        headline: text(data.headline),
        email: text(data.email),
        phone: text(data.phone),
        location: text(data.location),
        links: text(data.links),
        summary: text(data.summary),
        experience: list(data.experience, entry),
        education: list(data.education, entry),
        skills: text(data.skills),
        sections: list(data.sections, (item) => ({ heading: text(item.heading), text: text(item.text) })),
    };
}
