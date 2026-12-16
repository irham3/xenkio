import { Metadata } from 'next';
import { PythonRunner } from '@/features/python-runner/components/python-runner';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'Python Runner and Notebook Viewer | Run .ipynb Online',
    description:
        'Run Python and open Jupyter .ipynb notebooks in your browser with Pyodide. No kernel server or account; your files are not uploaded.',
    keywords: ['run python online', 'ipynb viewer', 'open ipynb file', 'jupyter notebook viewer'],
    alternates: { canonical: '/tools/python-runner' },
};

export default function PythonRunnerPage() {
    return (
        <ToolPage
            slug="python-runner"
            name="Python Runner"
            category="DeveloperApplication"
            description="Run Python code and open Jupyter notebooks in the browser."
            features={['Open and save .ipynb files', 'Stop a running cell', 'numpy, pandas and matplotlib on import']}
            tool={<PythonRunner />}
        >
            <section className="border-t border-gray-200">
                <div className="mx-auto w-full max-w-[74rem] space-y-3 px-4 py-12 text-sm leading-relaxed text-gray-600 sm:px-8">
                    <h2 className="text-xl font-semibold text-ink">How notebooks are handled</h2>
                    <p className="max-w-[65ch]">
                        Opening a notebook runs nothing. Its saved outputs are shown with scripts, styles and remote
                        pictures removed, so interactive widgets and some table styling do not appear.
                    </p>
                    <p className="max-w-[65ch]">
                        Cells run with Pyodide, a build of Python for the browser. It has no access to your disk, cannot
                        start other programs, and only installs the libraries that ship with it.
                    </p>
                </div>
            </section>
        </ToolPage>
    );
}
