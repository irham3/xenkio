import { Box, Cross, Dot, Line, Ring, Shape, type Glyph } from './primitives';

export const webSeoGlyphs: Record<string, Glyph> = {
    'meta-tag-generator': (k) => (
        <>
            <Shape d="M6 11Q6 6 11 6H24L43 25L25 43L6 24Z" />
            <Dot x={14} y={14} r={3.4} c={k} />
            <Line d="M19 25L27 33M25 19L33 27" c={k} />
        </>
    ),
    'sitemap-generator': () => (
        <>
            <Line d="M24 17V32M10 32V24H38V32" w={2.6} o={0.55} />
            <Box x={15} y={6} w={18} h={12} rx={3} />
            {[4, 18.5, 33].map((x) => (
                <Box key={x} x={x} y={31} w={11} h={11} rx={2.5} />
            ))}
        </>
    ),
    'robots-txt-generator': (k) => (
        <>
            <Line d="M24 15V8" o={0.6} />
            <Dot x={24} y={7} r={3.4} o={0.6} />
            <Box x={4} y={22} w={5} h={12} rx={2} o={0.6} />
            <Box x={39} y={22} w={5} h={12} rx={2} o={0.6} />
            <Box x={10} y={15} w={28} h={26} rx={7} />
            <Dot x={18} y={25} r={3.6} c={k} />
            <Dot x={30} y={25} r={3.6} c={k} />
            <Line d="M18 34H30" c={k} />
        </>
    ),
    'my-ip-address': (k) => (
        <>
            <path
                d="M11 37C5 39 11 43 24 43S43 39 37 37"
                fill="none"
                stroke="#fff"
                strokeOpacity={0.5}
                strokeWidth={3}
                strokeLinecap="round"
            />
            <Shape d="M24 38C16 29 11 24 11 18A13 13 0 0 1 37 18C37 24 32 29 24 38Z" />
            <Dot x={24} y={18} r={5} c={k} />
        </>
    ),
    'speed-test': () => (
        <>
            <Line d="M7 35A17 17 0 0 1 41 35" w={5} o={0.4} />
            <Line d="M7 35A17 17 0 0 1 24 18" w={5} />
            <Line d="M24 35L35 22" w={3.6} />
            <Dot x={24} y={35} r={5} />
        </>
    ),
    'url-encoder': (k) => (
        <>
            <Box x={6} y={8} w={36} h={12} rx={6} o={0.45} />
            <Box x={6} y={26} w={36} h={16} rx={6} />
            <Cross x={16} y={34} r={3.4} w={3} c={k} />
            <Cross x={32} y={34} r={3.4} w={3} c={k} />
            <Line d="M25.500 30L22.500 38" w={2.6} c={k} />
        </>
    ),
    'schema-generator': (k) => (
        <>
            <Box x={6} y={22} w={36} h={21} rx={4} o={0.4} />
            <Line d="M12 36H36" w={3.4} o={0.7} />
            <Shape d="M24 4L28.500 13.500L39 15L31.500 22L33.500 32.500L24 27.500L14.500 32.500L16.500 22L9 15L19.500 13.500Z" />
            <Dot x={24} y={19.5} r={3} c={k} />
        </>
    ),
    'utm-builder': () => (
        <>
            <Ring x={22} y={26} r={15} w={3.6} o={0.4} />
            <Ring x={22} y={26} r={7} w={3.2} o={0.7} />
            <Dot x={22} y={26} r={3} />
            <Line d="M23 25L40 8M34 7V14H41" w={3.8} />
        </>
    ),
    'link-shortener': () => (
        <>
            <g transform="rotate(-45 24 24)" fill="none" stroke="#fff" strokeWidth={4}>
                <rect x={8} y={18} width={19} height={12} rx={6} />
                <rect x={21} y={18} width={19} height={12} rx={6} />
            </g>
            <Line d="M6 8L14 16M14 9.500V16H7.500M42 40L34 32M34 38.500V32H40.500" w={2.8} o={0.55} />
        </>
    ),
    'http-status-checker': (k) => (
        <>
            <Box x={4} y={11} w={40} h={26} rx={6} />
            <Line d="M10 25H16L20 17L27 32L31 25H38" c={k} />
        </>
    ),
    'dns-lookup': () => (
        <>
            <Ring x={20} y={20} r={14} w={2.8} o={0.5} />
            <Line d="M6 20H34M20 6C11 14 11 26 20 34C29 26 29 14 20 6" w={2.4} o={0.5} />
            <Ring x={29} y={29} r={9} w={4} />
            <Line d="M36 36L42 42" w={5} />
        </>
    ),
    'ipv4-subnet-calculator': () => (
        <>
            {[4, 14.5, 25].map((x) => (
                <Box key={x} x={x} y={10} w={8.5} h={17} rx={2.5} />
            ))}
            <Box x={35.5} y={10} w={8.5} h={17} rx={2.5} o={0.4} />
            <Line d="M6 33V39H31V33M19 39V43" w={3.2} />
        </>
    ),
    'user-agent-checker': (k) => (
        <>
            <Box x={5} y={9} w={30} h={24} rx={3} o={0.4} />
            <Line d="M5 39H18" w={3.6} o={0.55} />
            <Box x={23} y={16} w={20} h={28} rx={4} />
            <Box x={26.5} y={21} w={13} h={17} rx={1.5} c={k} />
            <Line d="M30 27H36M30 32H34" w={2.4} />
        </>
    ),
};
