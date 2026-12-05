import type { ReactNode } from 'react';
import { getTool } from '@/data/tools';

export type ToolSchemaCategory =
    | 'UtilitiesApplication'
    | 'HealthApplication'
    | 'DesignApplication'
    | 'DeveloperApplication'
    | 'MultimediaApplication'
    | 'EducationApplication'
    | 'SecurityApplication'
    | 'BusinessApplication'
    | 'FinanceApplication';

export interface ToolJsonLdProps {
    /** Registry slug. The build fails if no tool in `src/data/tools.ts` has it. */
    slug: string;
    /** Name used in the SoftwareApplication JSON-LD. */
    name: string;
    category: ToolSchemaCategory;
    /** JSON-LD description. Defaults to the registry description for `slug`. */
    description?: string;
    features: string[];
}

export interface ToolPageProps extends ToolJsonLdProps {
    /** The interactive tool, rendered above everything in `children`. */
    tool: ReactNode;
    /** Replaces the whole class list of the tool section. */
    toolClassName?: string;
    /** Server-rendered content below the tool, such as a ToolGuide. */
    children?: ReactNode;
}

const DEFAULT_TOOL_CLASS = 'mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8';

/** `<` is escaped so a value containing "</script>" cannot end the tag early. */
const serialize = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

/** SoftwareApplication structured data for a tool page. */
export function ToolJsonLd({ slug, name, category, description, features }: ToolJsonLdProps) {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name,
        applicationCategory: category,
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: description ?? getTool(slug).description,
        featureList: features,
    };

    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(jsonLd) }} />;
}

/** Shared body of every `/tools/<slug>` page: JSON-LD, the tool, then the content below it. */
export function ToolPage({ tool, toolClassName, children, ...schema }: ToolPageProps) {
    return (
        <div>
            <ToolJsonLd {...schema} />
            <section className={toolClassName ?? DEFAULT_TOOL_CLASS}>{tool}</section>
            {children}
        </div>
    );
}
