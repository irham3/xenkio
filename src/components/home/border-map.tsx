'use client';

import { useGSAP } from '@gsap/react';
import { ArrowCounterClockwise, CheckCircle, XCircle } from '@phosphor-icons/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { getTool } from '@/data/tools';
import { SectionHead } from '@/components/shared/section-head';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const INK = '#0a1a2a';
const MERGE = getTool('merge-pdf');
const STAY = '#12692f';
const LEAVE = '#b3261e';

function Contract({ x }: { x: number }) {
    return (
        <g transform={`translate(${x} 78)`}>
            <path d="M4 6h84v110H4z" fill={INK} opacity=".18" />
            <path d="M0 0h66l18 18v92H0z" fill="#fff" />
            <path d="M66 0v18h18z" fill="#c2d0db" />
            <text x="8" y="40" fontSize="17" fontWeight="600" fill={INK}>
                Contract
            </text>
            <path d="M9 56h64M9 68h64M9 80h42" stroke="#a9b8c4" strokeWidth="4.5" />
            <path d="M9 97h30" stroke="#0f4c74" strokeWidth="7" />
        </g>
    );
}

function Laptop() {
    return (
        <g transform="translate(35 62)">
            <path d="M14 0h202v134H14z" fill={INK} />
            <path d="M23 9h184v116H23z" fill="#eaf4fb" />
            <path d="M0 134h230l-14 15H14z" fill="#26394b" />
        </g>
    );
}

function Server({ idle }: { idle: boolean }) {
    return (
        <g transform="translate(415 48)" opacity={idle ? 0.5 : 1}>
            <path d="M0 0h150v163H0z" fill={INK} />
            {[10, 48, 86, 124].map((y) => (
                <g key={y}>
                    <path d={`M10 ${y}h130v29H10z`} fill="#26394b" />
                    <circle cx="24" cy={y + 14.5} r="4.5" fill={idle ? '#7d8f9d' : '#ffe08a'} />
                </g>
            ))}
        </g>
    );
}

function BorderMap({ leaves }: { leaves: boolean }) {
    return (
        <svg
            viewBox="0 0 640 262"
            role="img"
            aria-label={
                leaves
                    ? 'The contract crosses the border from your device to their server'
                    : 'The contract and the tool are both on your device. Nothing reaches a server'
            }
            className="block h-auto w-full rounded-2xl [font-family:inherit]"
        >
            <path d="M0 0h300v262H0z" fill="#bfe3f7" />
            <path d="M340 0h300v262H340z" fill={leaves ? '#f3cfc2' : '#e3e8ec'} />
            <path d="M300 0h40v262h-40z" fill="#fff" />
            <path
                d="M320 0v262"
                stroke={leaves ? LEAVE : STAY}
                strokeWidth={leaves ? 5 : 12}
                strokeDasharray={leaves ? '12 11' : undefined}
            />
            <text x="150" y="38" textAnchor="middle" fontSize="25" fontWeight="600" fill={INK}>
                Your device
            </text>
            <text
                x="490"
                y="38"
                textAnchor="middle"
                fontSize="25"
                fontWeight="600"
                fill={leaves ? '#7a1a12' : '#4b5762'}
            >
                Their server
            </text>
            <Laptop />
            <Server idle={!leaves} />
            {leaves ? (
                <>
                    <g opacity=".45">
                        <Contract x={108} />
                    </g>
                    <g data-arrow="">
                        <path d="M212 226h206" stroke={LEAVE} strokeWidth="9" strokeLinecap="round" />
                        <path d="M410 208l26 18-26 18z" fill={LEAVE} />
                    </g>
                    <g data-moving="">
                        <Contract x={448} />
                    </g>
                </>
            ) : (
                <>
                    <Contract x={76} />
                    <g data-pop="0.9">
                        <foreignObject x="168" y="104" width="62" height="62">
                            <ToolIcon slug="merge-pdf" categoryId={MERGE.categoryId} size={62} />
                        </foreignObject>
                    </g>
                    <g data-pop="2">
                        <circle cx="250" cy="186" r="21" fill={STAY} />
                        <path
                            d="M241 187l6 6 13-14"
                            fill="none"
                            stroke="#fff"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </g>
                    <path
                        d="M448 78h84v110h-84z"
                        fill="#e3e8ec"
                        stroke="#4b5762"
                        strokeWidth="4"
                        strokeDasharray="9 8"
                    />
                    <text x="490" y="140" textAnchor="middle" fontSize="19" fontWeight="600" fill={INK}>
                        nothing
                    </text>
                </>
            )}
        </svg>
    );
}

const ROWS = [
    {
        name: 'Upload sites',
        leaves: true,
        verdict: 'Yes, it leaves',
        text: 'Your contract is copied to a computer you do not control',
    },
    {
        name: 'Xenkio',
        leaves: false,
        verdict: 'No, it stays',
        text: 'The tool runs on your device, right next to the contract',
    },
];

/** One contract, one border: on an upload site it crosses, here it does not. */
export function FileBorder() {
    const scope = useRef<HTMLElement>(null);
    const story = useRef<gsap.core.Timeline>(null);

    useGSAP(
        () => {
            const media = gsap.matchMedia();
            media.add('(prefers-reduced-motion: no-preference)', () => {
                const timeline = gsap.timeline({ paused: true });
                timeline
                    .from('[data-arrow]', { autoAlpha: 0, duration: 0.4 }, 0.4)
                    .from('[data-moving]', { x: -340, duration: 1.5, ease: 'power2.inOut' }, 0.5);
                gsap.utils.toArray<SVGGElement>('[data-pop]', scope.current).forEach((item) => {
                    timeline.from(
                        item,
                        {
                            autoAlpha: 0,
                            scale: 0.3,
                            transformOrigin: '50% 50%',
                            duration: 0.4,
                            ease: 'back.out(1.8)',
                        },
                        Number(item.dataset.pop),
                    );
                });
                ScrollTrigger.create({
                    trigger: '[data-maps]',
                    start: 'top 72%',
                    once: true,
                    onEnter: () => timeline.play(),
                });
                story.current = timeline;
                return () => {
                    story.current = null;
                };
            });
        },
        { scope },
    );

    return (
        <section
            ref={scope}
            aria-labelledby="leaves"
            className="mx-auto w-full max-w-[74rem] px-4 pt-20 sm:px-8 sm:pt-24"
        >
            <SectionHead id="leaves" title="Does your file leave your device?">
                <button
                    type="button"
                    onClick={() => story.current?.restart()}
                    className="btn-secondary min-h-11 motion-reduce:hidden"
                >
                    <ArrowCounterClockwise aria-hidden="true" weight="bold" className="size-4" />
                    Play again
                </button>
            </SectionHead>
            <p className="mt-2 text-lg text-gray-600">Say you want to merge a contract</p>
            <div data-maps="" className="mt-7 grid gap-8 md:gap-6">
                {ROWS.map(({ name, leaves, verdict, text }) => (
                    <article
                        key={name}
                        className="grid max-w-[66rem] items-center gap-4 md:grid-cols-[18.75rem_1fr] md:gap-9"
                    >
                        <div>
                            <h3 className="text-lg font-medium text-gray-600">{name}</h3>
                            <p className="mt-1.5 mb-2 flex items-center gap-3 text-2xl font-semibold text-ink sm:text-[1.6875rem]">
                                {leaves ? (
                                    <XCircle
                                        aria-hidden="true"
                                        weight="fill"
                                        className="size-10 shrink-0 text-error-600"
                                    />
                                ) : (
                                    <CheckCircle
                                        aria-hidden="true"
                                        weight="fill"
                                        className="size-10 shrink-0 text-affirm"
                                    />
                                )}
                                {verdict}
                            </p>
                            <p className="text-[1.0625rem] text-gray-700">{text}</p>
                        </div>
                        <BorderMap leaves={leaves} />
                    </article>
                ))}
            </div>
        </section>
    );
}
