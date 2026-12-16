import { Box, Dot, Line, Ring, Shape, type Glyph } from './primitives';

export const designGlyphs: Record<string, Glyph> = {
    'color-picker': () => (
        <>
            <Shape d="M24 7C31 17 36 23 36 29A12 12 0 0 1 12 29C12 23 17 17 24 7Z" o={0.42} />
            <Shape d="M12.200 29H35.800A12 12 0 0 1 12.200 29Z" />
        </>
    ),
    'gradient-generator': () => (
        <>
            <Box x={8} y={18} w={10} h={22} rx={3} o={0.3} />
            <Box x={19} y={13} w={10} h={27} rx={3} o={0.62} />
            <Box x={30} y={8} w={10} h={32} rx={3} />
        </>
    ),
    'color-palette': (k) => (
        <>
            <g transform="rotate(-8 15 36)">
                <Box x={9} y={7} w={12} h={35} rx={4} o={0.32} />
            </g>
            <g transform="rotate(30 15 36)">
                <Box x={9} y={7} w={12} h={35} rx={4} o={0.62} />
            </g>
            <g transform="rotate(68 15 36)">
                <Box x={9} y={7} w={12} h={35} rx={4} />
            </g>
            <Dot x={15} y={36} r={3} c={k} />
        </>
    ),
    'keyframe-animation-generator': () => (
        <>
            <Dot x={9} y={24} r={3.5} o={0.32} />
            <Dot x={18} y={14} r={5} o={0.58} />
            <Dot x={33} y={15} r={9} />
            <Line d="M7 37H41" w={2.4} o={0.55} />
            <Shape d="M12 31L18 37L12 43L6 37Z" />
            <Shape d="M36 31L42 37L36 43L30 37Z" />
        </>
    ),
    'glassmorphism-generator': () => (
        <>
            <Dot x={17} y={17} r={12} />
            <Box x={16} y={18} w={26} h={24} rx={5} o={0.45} />
            <path
                d="M21 18H37Q42 18 42 23V37Q42 42 37 42H21Q16 42 16 37V23Q16 18 21 18Z"
                fill="none"
                stroke="#fff"
                strokeWidth={2.4}
            />
            <Line d="M22 34L31 25" w={2.4} />
        </>
    ),
    'contrast-checker': (k) => (
        <>
            <Shape d="M24 7A17 17 0 0 0 24 41Z" o={0.35} />
            <Shape d="M24 7A17 17 0 0 1 24 41Z" />
            <Shape d="M24 15A9 9 0 0 0 24 33Z" />
            <Shape d="M24 15A9 9 0 0 1 24 33Z" c={k} />
        </>
    ),
    'box-shadow': () => (
        <>
            <Box x={17} y={17} w={26} h={26} rx={6} o={0.22} />
            <Box x={13} y={13} w={26} h={26} rx={5} o={0.35} />
            <Box x={6} y={6} w={26} h={26} rx={4} />
        </>
    ),
    'border-radius': (k) => (
        <>
            <Line d="M8 18V8H18" o={0.5} />
            <Shape d="M9 41V29Q9 9 29 9H41V41Z" />
            <Dot x={16} y={16} r={4} />
            <Dot x={16.5} y={29.5} r={3} c={k} />
            <Dot x={29.5} y={16.5} r={3} c={k} />
        </>
    ),
    'css-triangle': () => (
        <>
            <Box x={7} y={6} w={34} h={19} rx={5} o={0.4} />
            <Line d="M14 15.500H34" o={0.7} />
            <Shape d="M10 28H38L24 44Z" />
        </>
    ),
    'font-subsetter': (k) => (
        <>
            <Shape d="M6 6H42V42H6Z" />
            <Line d="M15 33L22.500 14H25.500L33 33M19 26H29" c={k} w={3.2} />
        </>
    ),
    'font-pairing': () => (
        <>
            <Line d="M8 31L17 8H19L28 31M12.500 23H23.500" w={3.6} />
            <Line d="M5 31H12M24 31H31" w={2.4} />
            <Line d="M35 14H42M35 21H42M35 28H42M8 38H42M8 43H28" o={0.5} />
        </>
    ),
    'color-blindness': (k) => (
        <>
            <Shape d="M4 24Q13 10 24 10T44 24Q35 38 24 38T4 24Z" />
            <Ring x={24} y={24} r={8} w={2.4} c={k} />
            <Shape d="M24 16A8 8 0 0 1 24 32Z" c={k} />
        </>
    ),
    'flexbox-generator': () => (
        <>
            <Box x={5} y={7} w={38} h={26} rx={4} o={0.28} />
            <Box x={9} y={11} w={7} h={18} rx={2} />
            <Box x={19} y={11} w={15} h={10} rx={2} />
            <Box x={37} y={11} w={3} h={14} rx={1.5} />
            <Line d="M8 40H40M12 36L8 40L12 44M36 36L40 40L36 44" w={2.8} o={0.7} />
        </>
    ),
    'screen-ruler': (k) => (
        <g transform="rotate(-45 24 24)">
            <Box x={1} y={16} w={46} h={16} rx={3} />
            <Line d="M9 17V24M16.500 17V21M24 17V24M31.500 17V21M39 17V24" w={2.4} c={k} />
        </g>
    ),
};
