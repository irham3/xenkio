import type { ReactNode } from 'react';
import { JsonLd } from '@/components/shared/json-ld';
import { RelatedTools } from '@/components/tools/related-tools';
import { ToolSurface } from '@/components/tools/tool-surface';
import { getTool } from '@/data/tools';
import { FeedbackDialog } from '@/features/feedback/components/feedback-dialog';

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
    /** Added to the sheet around the tool, such as a narrower width. */
    toolClassName?: string;
    /** Server-rendered content below the tool, such as a ToolGuide. */
    children?: ReactNode;
}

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

    return <JsonLd data={jsonLd} />;
}

/** Shared body of every `/tools/<slug>` page: JSON-LD, the tool on its sheet, related tools, then the guide. */
export function ToolPage({ tool, toolClassName, children, ...schema }: ToolPageProps) {
    return (
        <div className="pb-16">
            <ToolJsonLd {...schema} />
            <ToolSurface className={toolClassName}>{tool}</ToolSurface>
            <RelatedTools slug={schema.slug} />
            {children}
            <p className="mx-auto flex w-full max-w-[74rem] flex-wrap items-center gap-x-2 px-4 pt-10 text-gray-700 sm:px-8 print:hidden">
                Something off on this page?
                <FeedbackDialog className="link-action [&>svg]:hidden" />
            </p>
        </div>
    );
}
