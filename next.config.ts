import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import path from 'path';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import packageJson from './package.json';

/** The hashes behind src/lib/engine-path.ts. predev and prebuild have written public/vendor by now. */
function engineVersions(): Record<string, string> {
    const versions: Record<string, string> = {};
    for (const folder of existsSync('public/vendor') ? readdirSync('public/vendor') : []) {
        // The only directory in there is the hash; licence texts sit beside it.
        const entries = readdirSync(`public/vendor/${folder}`, { withFileTypes: true });
        versions[`/vendor/${folder}`] = entries.find((entry) => entry.isDirectory())?.name ?? '';
    }
    for (const folder of readdirSync('public/scripts')) {
        for (const file of readdirSync(`public/scripts/${folder}`)) {
            const hash = createHash('sha256').update(readFileSync(`public/scripts/${folder}/${file}`));
            versions[`/scripts/${folder}/${file}`] = hash.digest('hex').slice(0, 8);
        }
    }
    return versions;
}

const nextConfig = (phase: string): NextConfig => {
    const isExport = phase === PHASE_PRODUCTION_BUILD;

    const config: NextConfig = {
        // Static export for Cloudflare Pages deployment (only during build)
        output: isExport ? 'export' : undefined,

        env: {
            NEXT_PUBLIC_ENGINE_VERSIONS: JSON.stringify(engineVersions()),
            NEXT_PUBLIC_APP_VERSION: packageJson.version,
        },

        // Disable image optimization (required for static export)
        images: {
            unoptimized: true,
        },

        transpilePackages: ['@tensorflow-models/hand-pose-detection', '@mediapipe/hands'],

        // Fix for Windows: Alias node:crypto to crypto for Turbopack
        turbopack: {
            resolveAlias: {
                'node:crypto': 'crypto',
                '@mediapipe/hands': './src/lib/mediapipe-hands-shim.ts',
                // Its separate source files import each other in a circle, which Turbopack runs twice
                // ("Mediabunny was loaded twice"). The prebuilt module is one file.
                mediabunny: './node_modules/mediabunny/dist/bundles/mediabunny.mjs',
                // The default build of this runtime copies its 29 MB WebAssembly file into the site,
                // over Cloudflare Pages' 25 MiB limit. This one only loads it from jsDelivr.
                'onnxruntime-web-next/webgpu': './node_modules/onnxruntime-web-next/dist/ort.webgpu.min.mjs',
            },
        },

        webpack: (config, { isServer }) => {
            // Fix for Windows: Alias node:crypto to crypto to avoid invalid filenames with colons
            config.resolve.alias = {
                ...config.resolve.alias,
                'node:crypto': 'crypto',
                '@mediapipe/hands': path.resolve(process.cwd(), 'src/lib/mediapipe-hands-shim.ts'),
            };

            // Handle @ffmpeg/ffmpeg worker creation (uses import.meta.url)
            if (!isServer) {
                config.resolve.fallback = {
                    ...config.resolve.fallback,
                    fs: false,
                    path: false,
                };
            }

            return config;
        },
        compiler: {
            removeConsole: process.env.NODE_ENV === 'production',
        },
    };

    if (!isExport) {
        config.headers = async () => {
            return [
                {
                    source: '/(.*)',
                    headers: [
                        {
                            key: 'Cross-Origin-Embedder-Policy',
                            value: 'require-corp',
                        },
                        {
                            key: 'Cross-Origin-Opener-Policy',
                            value: 'same-origin',
                        },
                    ],
                },
            ];
        };
    }

    return config;
};

export default nextConfig;
