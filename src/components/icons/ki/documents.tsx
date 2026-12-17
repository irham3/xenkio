import { Box, Cross, Dot, Hills, Line, Ring, Shape, Sheet, type Glyph } from './primitives';

export const documentGlyphs: Record<string, Glyph> = {
    'merge-pdf': (k) => (
        <>
            <Sheet x={9} y={9} w={17} h={22} o={0.38} />
            <Sheet x={15} y={13} w={17} h={22} o={0.62} />
            <Sheet x={21} y={18} w={18} h={22} />
            <Line d="M26 29H34M26 34H31" w={2.4} c={k} />
        </>
    ),
    'pdf-compressor': (k) => (
        <>
            <Sheet x={14} y={16} w={20} h={16} />
            <Line d="M12 9H36M12 39H36" w={3.4} o={0.55} />
            <Line d="M20 22H28M20 27H25" w={2.4} c={k} />
        </>
    ),
    'organize-pdf': (k) => (
        <>
            <Sheet x={7} y={5} w={15} h={19} o={0.4} />
            <Sheet x={26} y={5} w={15} h={19} o={0.4} />
            <Sheet x={7} y={27} w={15} h={17} o={0.4} />
            <Sheet x={24} y={24} w={18} h={21} />
            <Line d="M29 32H37M29 37H34" w={2.4} c={k} />
        </>
    ),
    'split-pdf': () => (
        <>
            <Shape d="M11 10H23V38H11Z" />
            <Shape d="M27 12H35L40 17V40H27Z" o={0.55} />
            <Line d="M25 7V43" w={1.8} o={0.9} />
        </>
    ),
    'sign-pdf': () => (
        <>
            <Sheet x={11} y={8} w={24} h={31} o={0.4} />
            <Line d="M14 31C19 22 24 19 22 25S19 35 26 29S30 27 30 31S35 31 39 25" w={3.2} />
        </>
    ),
    'pdf-to-excel': (k) => (
        <>
            <Sheet x={8} y={6} w={32} h={36} o={0.35} />
            <Line d="M14 19H34M14 27H34M14 35H34M23 19V35" w={3} c={k} />
        </>
    ),
    'pdf-to-word': (k) => (
        <>
            <Sheet x={8} y={9} w={19} h={25} o={0.4} />
            <Sheet x={19} y={15} w={21} h={25} />
            <Line d="M24 23H35M29.5 23V34" c={k} />
        </>
    ),
    'cv-builder': (k) => (
        <>
            <Sheet x={10} y={6} w={28} h={36} />
            <Box x={15} y={12} w={8} h={8} rx={4} c={k} />
            <Line d="M27 14H33M27 19H33M15 27H33M15 32H33M15 37H26" w={2.4} o={0.4} c={k} />
        </>
    ),
    translator: (k) => (
        <>
            <Sheet x={6} y={8} w={22} h={28} o={0.35} />
            <Sheet x={20} y={14} w={22} h={28} />
            <Line d="M25 23H37M25 29H37M25 35H32" w={2.4} c={k} />
        </>
    ),
    'chat-with-pdf': (k) => (
        <>
            <Sheet x={8} y={6} w={24} h={32} />
            <Line d="M13 14H26M13 20H26M13 26H19" w={2.4} o={0.4} c={k} />
            <Box x={22} y={24} w={20} h={14} rx={4} c={k} />
            <Line d="M28 38V43L33 38" w={2.4} c={k} />
        </>
    ),
    'office-to-pdf': (k) => (
        <>
            <Sheet x={6} y={8} w={20} h={26} o={0.35} />
            <Sheet x={12} y={12} w={20} h={26} />
            <Box x={24} y={24} w={20} h={16} rx={4} c={k} />
            <Line d="M29 32H38M35 29L38 32L35 35" w={2.4} />
        </>
    ),
    'doc-to-md': (k) => (
        <>
            <Sheet x={12} y={8} w={25} h={32} />
            <Line d="M20 18L18 32M29 18L27 32M16.5 22H31M15.5 28H30" w={2.6} c={k} />
        </>
    ),
    'document-scanner': (k) => (
        <>
            <Sheet x={13} y={11} w={22} h={27} />
            <Line d="M5 14V5H14M34 5H43V14M43 34V43H34M14 43H5V34" w={3} c={k} />
        </>
    ),
    'id-document-reader': (k) => (
        <>
            <Box x={5} y={10} w={38} h={28} rx={4} o={0.45} />
            <Dot x={15} y={19} r={4} />
            <Line d="M9 31Q15 24 21 31" w={3} />
            <Line d="M26 17H38M26 23H35" w={2.8} />
            <Line d="M9 35H13M16 35H20M23 35H27M30 35H34M37 35H39" w={2.6} c={k} />
        </>
    ),
    'image-to-pdf': (k) => (
        <>
            <Box x={6} y={8} w={24} h={21} rx={4} o={0.45} />
            <Hills x={8} y={14} w={18} h={11} o={0.65} />
            <Sheet x={21} y={17} w={20} h={25} />
            <Line d="M26 27H36M26 32H36M26 37H31" w={2.4} c={k} />
        </>
    ),
    'pdf-to-image': (k) => (
        <>
            <Sheet x={8} y={6} w={21} h={28} o={0.45} />
            <Line d="M13 13H22M13 18H22" w={2.4} o={0.6} />
            <Box x={17} y={20} w={25} h={21} rx={4} />
            <Hills x={20} y={27} w={19} h={11} c={k} />
            <Dot x={35} y={26} r={2.4} c={k} />
        </>
    ),
    'protect-unlock-pdf': (k) => (
        <>
            <Sheet x={8} y={6} w={23} h={32} o={0.42} />
            <Line d="M26 27V21C26 14 36 14 36 21" w={3.4} />
            <Box x={22} y={26} w={20} h={17} rx={4} />
            <Cross x={32} y={34.5} r={3.4} w={3} c={k} />
        </>
    ),
    'invoice-generator': (k) => (
        <>
            <Shape d="M12 7H36V42L32 38.5L28 42L24 38.5L20 42L16 38.5L12 42Z" />
            <Line d="M17 14H27M17 20H31" w={2.4} c={k} />
            <Box x={17} y={26} w={14} h={7} c={k} />
        </>
    ),
    'crop-pdf': (k) => (
        <>
            <Sheet x={9} y={6} w={30} h={36} o={0.35} />
            <Box x={16} y={16} w={16} h={16} rx={1} />
            <Line d="M20 22H28M20 27H25" w={2.4} c={k} />
            <Line d="M11 18V11H18M30 11H37V18M37 30V37H30M18 37H11V30" w={3.2} />
        </>
    ),
    'searchable-pdf': (k) => (
        <>
            <Sheet x={10} y={6} w={28} h={36} />
            <Line d="M15 15H29M15 21H25" w={2.4} o={0.4} c={k} />
            <Ring x={25} y={31} r={6} w={3.2} c={k} />
            <Line d="M29.500 35.500L34 40" w={3.6} c={k} />
        </>
    ),
    'redact-pdf': (k) => (
        <>
            <Sheet x={10} y={6} w={28} h={36} />
            <Line d="M15 15H29M15 31H23M15 37H31" w={2.4} o={0.4} c={k} />
            <Box x={15} y={20} w={18} h={6} rx={1} c={k} />
            <Box x={26} y={28} w={8} h={6} rx={1} c={k} />
        </>
    ),
    'pii-scrubber': (k) => (
        <>
            <Sheet x={8} y={6} w={32} h={36} o={0.35} />
            <Line d="M14 15H34M14 33H26" w={2.4} o={0.4} c={k} />
            <Box x={14} y={21} w={20} h={6} rx={1} c={k} />
        </>
    ),
    'word-to-pdf': (k) => (
        <>
            <Sheet x={13} y={5} w={22} h={17} o={0.45} />
            <Line d="M18 11H29M18 16H26" w={2.4} o={0.7} />
            <Box x={6} y={22} w={36} h={6} rx={3} o={0.65} />
            <Box x={13} y={28} w={22} h={15} rx={2} />
            <Box x={17} y={32} w={14} h={6} c={k} />
        </>
    ),
    'compare-pdf': (k) => (
        <>
            <Sheet x={6} y={6} w={17} h={25} o={0.45} />
            <Line d="M11 14H18M11 20H16" w={2.4} o={0.7} />
            <Sheet x={25} y={6} w={17} h={25} />
            <Line d="M30 14H37M30 20H35" w={2.4} c={k} />
            <Dot x={24} y={33} r={10} />
            <Line d="M19 30.500H29M19 35.500H29M27 27L21 39" w={2.4} c={k} />
        </>
    ),
    'edit-pdf': (k) => (
        <>
            <Sheet x={11} y={7} w={24} h={32} o={0.4} />
            <Line d="M16 16H28M16 22H25" c={k} />
            <Shape d="M26 38L40 24L44 28L30 42L25 43Z" />
        </>
    ),
    'stamp-pdf': () => (
        <>
            <Dot x={24} y={12} r={7} />
            <Shape d="M20 16H28L30 26H18Z" />
            <Box x={10} y={24} w={28} h={10} rx={3} />
            <Line d="M10 41H38" w={4} o={0.45} />
        </>
    ),
    'pdf-page-numbers': (k) => (
        <>
            <Sheet x={8} y={5} w={20} h={27} o={0.4} />
            <Sheet x={17} y={12} w={23} h={31} />
            <Line d="M22 20H34M22 25H31" w={2.4} c={k} o={0.45} />
            <Line d="M27.5 34.5L30 32.5V39.5" w={2.6} c={k} />
        </>
    ),
    'watermark-pdf': (k) => (
        <>
            <Sheet x={10} y={6} w={28} h={36} />
            <Line d="M15 14H27M15 19H31M15 34H24" w={2.4} c={k} o={0.4} />
            <Line d="M15 32L33 14" w={5} c={k} o={0.75} />
        </>
    ),
    'pdf-reader': (k) => (
        <>
            <Shape d="M6 18Q14 14 23 19V42Q14 37 6 41Z" o={0.45} />
            <Shape d="M25 19Q34 14 42 18V41Q34 37 25 42Z" />
            <Line d="M29 24Q33 22 38 23M29 30Q33 28 38 29" w={2.4} c={k} />
            <Line d="M13 11Q24 3 35 10M35 10L28.500 10.500M35 10L33.500 4" />
        </>
    ),
    'zip-extractor': (k) => (
        <>
            <Box x={10} y={6} w={28} h={36} rx={5} o={0.38} />
            {[9, 15, 21].map((y) => (
                <g key={y}>
                    <Box x={18} y={y} w={6} h={3.5} rx={1} />
                    <Box x={24} y={y + 3} w={6} h={3.5} rx={1} />
                </g>
            ))}
            <Box x={18} y={28} w={12} h={12} rx={4} />
            <Box x={22} y={31} w={4} h={6} rx={2} c={k} />
        </>
    ),
    'archive-extractor': (k) => (
        <>
            <Box x={7} y={20} w={34} h={22} rx={5} o={0.38} />
            <Box x={5} y={12} w={38} h={9} rx={3} />
            <Line d="M24 27V37M19 32.500L24 37.500L29 32.500" w={3.6} c={k} />
        </>
    ),
    'normalize-pdf': (k) => (
        <>
            <Sheet x={6} y={17} w={16} h={21} o={0.35} />
            <Sheet x={27} y={7} w={15} h={31} o={0.35} />
            <Sheet x={13} y={10} w={22} h={31} />
            <Line d="M18 26H30M18 26L21 23M18 26L21 29M30 26L27 23M30 26L27 29" w={2.2} c={k} />
        </>
    ),
};
