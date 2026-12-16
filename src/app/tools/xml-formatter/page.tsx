import { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { XmlFormatterTool } from '@/features/xml-formatter/components/xml-formatter-tool';

export const metadata: Metadata = {
    title: 'XML Formatter and Validator',
    description:
        'Format or minify XML in your browser and see the line and column where it is malformed. Nothing is uploaded.',
    keywords: ['xml formatter', 'xml validator', 'xml beautifier', 'xml minifier', 'format xml online'],
};

export default function XmlFormatterPage() {
    return (
        <ToolPage
            slug="xml-formatter"
            name="XML Formatter"
            category="DeveloperApplication"
            features={[
                'Indent with 2 or 4 spaces or tabs',
                'Minify XML',
                'Parse errors with line and column',
                'Copy or download the result',
            ]}
            tool={<XmlFormatterTool />}
        >
            <ToolGuide
                title="How does the XML formatter work?"
                summary="It checks your XML with the browser's own parser, then indents or minifies the text you pasted. Comments, CDATA, entities and attribute quoting stay as written."
                questions={[
                    {
                        question: 'Does it validate against a DTD or XSD schema?',
                        answer: 'No. It checks that the XML is well formed: tags match and nest, attributes are quoted and characters are escaped.',
                    },
                    {
                        question: 'Why was part of my document not re-indented?',
                        answer: 'Elements that mix text and tags, or set xml:space="preserve", are copied as written, because adding line breaks there would change their content.',
                    },
                ]}
            />
        </ToolPage>
    );
}
