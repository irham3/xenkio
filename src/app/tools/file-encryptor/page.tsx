import type { Metadata } from 'next';
import FileEncryptorTool from '@/features/file-encryptor/components/file-encryptor-tool';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';

export const metadata: Metadata = {
    title: 'File Encryptor - Encrypt and Decrypt .age Files',
    description:
        'Lock files with a passphrase or public keys in the open age format, then open them here or with the age command line tool. Runs in your browser; no upload.',
    keywords: [
        'encrypt file online',
        'decrypt file online',
        'age encryption',
        'open age file',
        'password protect file',
        'enkripsi file',
        'kunci file dengan password',
    ],
};

export default function FileEncryptorPage() {
    return (
        <ToolPage
            slug="file-encryptor"
            name="File Encryptor"
            category="SecurityApplication"
            features={[
                'Encrypts any file in the open age format (age-encryption.org/v1)',
                'Passphrase or public key mode, with several recipients',
                'Creates X25519 key pairs and saves them in the age-keygen layout',
                'Generates six-word passphrases and rates the strength of yours',
                'Takes files and whole folders, as one encrypted ZIP or one .age per file',
                'Decrypts many files at once and retries the ones that failed',
                'No file size or file count limit; large files are processed in pieces',
                'Works offline after the app is saved for offline use',
                'Refuses damaged or changed files',
                'Runs in your browser; files and keys are not uploaded',
            ]}
            tool={<FileEncryptorTool />}
        >
            <ToolGuide
                title="How do you open a .age file?"
                summary="Choose Decrypt, add the .age file and type its passphrase or load the secret key. The same file also opens with the free age or rage command line tools on Windows, macOS and Linux, so you do not depend on this website."
                questions={[
                    {
                        question: 'What is the age format?',
                        answer: 'age is an open file encryption format designed by Filippo Valsorda. Its specification is public and several independent programs read it. This page uses the author’s own TypeScript library and adds no cryptography of its own.',
                    },
                    {
                        question: 'How do I decrypt the file without this page?',
                        answer: 'Install age and run age -d -o report.pdf report.pdf.age, then type the passphrase. For a key file, add -i age-secret-key.txt.',
                    },
                    {
                        question: 'Passphrase or public key?',
                        answer: 'Use a passphrase for your own backups or when you can tell the other person the phrase in a separate channel. Use public keys to send files to people who already have a key pair; you never need to share a secret.',
                    },
                    {
                        question: 'What if I lose the passphrase or secret key?',
                        answer: 'The file cannot be opened. There is no reset and no copy is kept anywhere.',
                    },
                    {
                        question: 'How large can a file be?',
                        answer: 'There is no size or file count limit. Chrome and Edge write the result to disk while it is processed. If another browser runs out of memory, the page says so and what to do.',
                    },
                    {
                        question: 'Is the file name hidden?',
                        answer: 'Not by age itself. A single report.pdf becomes report.pdf.age. Put several files into one encrypted ZIP to hide their names, or rename the .age file. Anyone can still see roughly how large it is.',
                    },
                ]}
            />
        </ToolPage>
    );
}
