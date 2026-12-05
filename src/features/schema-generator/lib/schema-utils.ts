import { SchemaGeneratorConfig, SchemaPreset, SchemaType } from '../types';

interface SchemaTypeOption {
    value: SchemaType;
    label: string;
    description: string;
}

export const SCHEMA_TYPES: SchemaTypeOption[] = [
    {
        value: 'organization',
        label: 'Organization',
        description: 'Company, agency or other group',
    },
    {
        value: 'website',
        label: 'Website',
        description: 'Site name, URL and search action',
    },
    {
        value: 'article',
        label: 'Article',
        description: 'Blog post or news story',
    },
    {
        value: 'faq',
        label: 'FAQ',
        description: 'Questions with answers',
    },
];

export const PRESETS: SchemaPreset[] = [
    {
        label: 'Business profile',
        description: 'Organization, for a homepage',
        schemaType: 'organization',
    },
    {
        label: 'Blog article',
        description: 'Article with author and dates',
        schemaType: 'article',
    },
    {
        label: 'Help center FAQ',
        description: 'FAQ, for support pages',
        schemaType: 'faq',
    },
];

function generateFaqId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `faq-${crypto.randomUUID()}`;
    }

    return `faq-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function createFaqItem(question = '', answer = '') {
    return {
        id: generateFaqId(),
        question,
        answer,
    };
}

export function getDefaultConfig(): SchemaGeneratorConfig {
    return {
        schemaType: 'organization',
        name: '',
        description: '',
        url: '',
        image: '',
        searchUrl: '',
        headline: '',
        authorName: '',
        authorUrl: '',
        publisherName: '',
        datePublished: '',
        dateModified: '',
        faqs: [createFaqItem()],
    };
}

const SEARCH_PLACEHOLDER = '{search_term_string}';

function toAbsoluteUrl(value: string): string {
    const trimmed = value.trim();
    if (!/^https?:\/\/[^\s/]\S*$/i.test(trimmed)) return '';
    try {
        new URL(trimmed);
        return trimmed;
    } catch {
        return '';
    }
}

// JSON.stringify drops undefined values, so empty fields never reach the output.
const text = (value: string) => value.trim() || undefined;
const link = (value: string) => toAbsoluteUrl(value) || undefined;

function completeFaqs(config: SchemaGeneratorConfig) {
    return config.faqs
        .map((item) => ({ question: item.question.trim(), answer: item.answer.trim() }))
        .filter((item) => item.question && item.answer);
}

export function configToSchema(config: SchemaGeneratorConfig): Record<string, unknown> {
    const context = 'https://schema.org';

    if (config.schemaType === 'organization') {
        return {
            '@context': context,
            '@type': 'Organization',
            name: text(config.name),
            description: text(config.description),
            url: link(config.url),
            logo: link(config.image),
        };
    }

    if (config.schemaType === 'website') {
        const searchUrl = toAbsoluteUrl(config.searchUrl);
        return {
            '@context': context,
            '@type': 'WebSite',
            name: text(config.name),
            description: text(config.description),
            url: link(config.url),
            potentialAction: searchUrl.includes(SEARCH_PLACEHOLDER)
                ? {
                      '@type': 'SearchAction',
                      target: { '@type': 'EntryPoint', urlTemplate: searchUrl },
                      'query-input': 'required name=search_term_string',
                  }
                : undefined,
        };
    }

    if (config.schemaType === 'article') {
        const image = toAbsoluteUrl(config.image);
        const authorName = text(config.authorName);
        const publisherName = text(config.publisherName);
        return {
            '@context': context,
            '@type': 'Article',
            headline: text(config.headline),
            description: text(config.description),
            mainEntityOfPage: link(config.url),
            image: image ? [image] : undefined,
            author: authorName ? { '@type': 'Person', name: authorName, url: link(config.authorUrl) } : undefined,
            publisher: publisherName ? { '@type': 'Organization', name: publisherName } : undefined,
            datePublished: text(config.datePublished),
            dateModified: text(config.dateModified),
        };
    }

    const mainEntity = completeFaqs(config).map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
    }));

    return {
        '@context': context,
        '@type': 'FAQPage',
        mainEntity: mainEntity.length > 0 ? mainEntity : undefined,
    };
}

export function configToScriptTag(config: SchemaGeneratorConfig): string {
    // Escaping "<" stops a "</script>" typed into any field from closing the block early.
    const json = JSON.stringify(configToSchema(config), null, 2).replaceAll('<', '\\u003c');
    return `<script type="application/ld+json">\n${json}\n</script>`;
}

export function getWarnings(config: SchemaGeneratorConfig): string[] {
    const type = config.schemaType;
    const warnings: string[] = [];
    const missing = (fields: Array<[string, string]>) => {
        const labels = fields.filter(([, value]) => !value.trim()).map(([label]) => label);
        if (labels.length > 0) warnings.push(`Add these recommended fields: ${labels.join(', ')}.`);
    };
    const checkUrls = (fields: Array<[string, string]>) => {
        for (const [label, value] of fields) {
            if (value.trim() && !toAbsoluteUrl(value)) {
                warnings.push(`${label} must be an absolute http(s) URL. It is left out of the output.`);
            }
        }
    };

    if (type === 'organization') {
        missing([
            ['name', config.name],
            ['URL', config.url],
            ['logo URL', config.image],
        ]);
        checkUrls([
            ['URL', config.url],
            ['Logo URL', config.image],
        ]);
    }

    if (type === 'website') {
        missing([
            ['name', config.name],
            ['URL', config.url],
        ]);
        checkUrls([
            ['URL', config.url],
            ['Search URL template', config.searchUrl],
        ]);
        if (config.searchUrl.trim() && !config.searchUrl.includes(SEARCH_PLACEHOLDER)) {
            warnings.push(`Search URL template must contain ${SEARCH_PLACEHOLDER}. The search action is left out.`);
        }
    }

    if (type === 'article') {
        missing([
            ['headline', config.headline],
            ['image URL', config.image],
            ['author name', config.authorName],
            ['date published', config.datePublished],
        ]);
        checkUrls([
            ['URL', config.url],
            ['Image URL', config.image],
            ['Author URL', config.authorUrl],
        ]);
        // Both come from date inputs (YYYY-MM-DD), so string order is date order.
        if (config.datePublished && config.dateModified && config.dateModified < config.datePublished) {
            warnings.push('Date modified is earlier than date published.');
        }
    }

    if (type === 'faq') {
        const complete = completeFaqs(config).length;
        const partial = config.faqs.filter((item) => item.question.trim() || item.answer.trim()).length - complete;
        if (complete === 0) warnings.push('FAQPage needs at least one item with both a question and an answer.');
        if (partial > 0) warnings.push(`${partial} item(s) without both a question and an answer are left out.`);
    }

    return warnings;
}

export const GOOGLE_NOTES: Record<SchemaType, string> = {
    organization:
        'Google has no required properties here. Use your official name, homepage URL and a logo of at least 112×112px.',
    website:
        'Google uses name and URL for the site name in results. It retired the sitelinks search box in November 2024, so the search action no longer changes how Google shows your site.',
    article: 'Google has no required properties for Article. Headline, image, author and dates are recommended.',
    faq: 'Google stopped showing FAQ rich results on May 7, 2026. The markup is still valid schema.org, but expect no visual change in Google Search.',
};
