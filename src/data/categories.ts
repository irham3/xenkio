import { TOOLS } from './tools';

export interface CategoryData {
    id: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    toolCount: number;
}

const CATEGORY_LIST: Omit<CategoryData, 'toolCount'>[] = [
    {
        id: 'documents',
        name: 'PDF & Documents',
        description: 'Merge, split, compress, and convert PDFs, processed on your device',
        icon: 'FileText',
        color: '#E4E4E7',
    },
    {
        id: 'media-images',
        name: 'Media & Images',
        description: 'Compress, resize, and convert images in your browser',
        icon: 'FileImage',
        color: '#E4E4E7',
    },
    {
        id: 'security-privacy',
        name: 'Security & Privacy',
        description: 'Password generation, hashing, encryption, and JWT tools',
        icon: 'Lock',
        color: '#E4E4E7',
    },
    {
        id: 'developer-tools',
        name: 'Developer Tools',
        description: 'JSON formatter, regex tester, diff checker, and code utilities',
        icon: 'CodeSimple',
        color: '#E4E4E7',
    },
    {
        id: 'design-tools',
        name: 'Design Tools',
        description: 'Color picker, palette generator, gradients, font pairing, and contrast checker',
        icon: 'Palette',
        color: '#E4E4E7',
    },
    {
        id: 'text-utilities',
        name: 'Text Utilities',
        description: 'Word counter, case converter, slug generator, and text formatting',
        icon: 'TextT',
        color: '#E4E4E7',
    },
    {
        id: 'web-seo',
        name: 'Web & SEO',
        description: 'Meta tags, sitemap, robots.txt, and URL tools',
        icon: 'Globe',
        color: '#E4E4E7',
    },
    {
        id: 'calculators',
        name: 'Calculators',
        description: 'Unit converter, percentage, age and BMI calculators',
        icon: 'Calculator',
        color: '#E4E4E7',
    },
];

export const CATEGORIES: CategoryData[] = CATEGORY_LIST.map((category) => ({
    ...category,
    toolCount: TOOLS.filter((tool) => tool.categoryId === category.id).length,
}));

export function getCategoryById(id: string): CategoryData | undefined {
    return CATEGORIES.find((cat) => cat.id === id);
}

export function getCategoryByToolId(toolCategoryId: string): CategoryData | undefined {
    return CATEGORIES.find((cat) => cat.id === toolCategoryId);
}
