import { Box, Dot, Line, Ring, Shape, type Glyph } from './primitives';

export const calculatorGlyphs: Record<string, Glyph> = {
    'scientific-calculator': (k) => (
        <>
            <Box x={10} y={5} w={28} h={38} rx={5} />
            <Box x={14} y={10} w={20} h={10} rx={2} c={k} />
            {[17, 24, 31].flatMap((x) => [27, 36].map((y) => <Dot key={`${x}-${y}`} x={x} y={y} r={2.6} c={k} />))}
        </>
    ),
    'unit-converter': () => (
        <>
            <Line d="M8 15H38M31 8L39 15L31 22" w={4.4} />
            <Line d="M40 33H10M17 26L9 33L17 40" w={4.4} o={0.5} />
        </>
    ),
    'loan-calculator': (k) => (
        <>
            <Shape d="M24 7L43 21V41H5V21Z" />
            <Line d="M18 34L30 22" c={k} />
            <Dot x={18.5} y={23} r={3} c={k} />
            <Dot x={29.5} y={33} r={3} c={k} />
        </>
    ),
    'discount-calculator': (k) => (
        <>
            <Shape d="M5 11H43V19A5 5 0 0 0 43 29V37H5V29A5 5 0 0 0 5 19Z" />
            <Line d="M29 17L19 31" c={k} />
            <Dot x={18} y={19} r={3.2} c={k} />
            <Dot x={30} y={29} r={3.2} c={k} />
        </>
    ),
    'roman-numeral-converter': (k) => (
        <>
            <Shape d="M7 8H41V40H7Z" />
            <Line d="M14 16L19.500 32L25 16M31 16V32M37 16V32" c={k} w={3.6} />
        </>
    ),
    'percentage-calculator': () => (
        <>
            <Ring x={14} y={14} r={6} w={4.4} />
            <Ring x={34} y={34} r={6} w={4.4} o={0.55} />
            <Line d="M38 9L10 39" w={4.4} />
        </>
    ),
    'aspect-ratio-calculator': (k) => (
        <>
            <Box x={12} y={5} w={24} h={38} rx={4} o={0.38} />
            <Box x={4} y={13} w={40} h={22} rx={4} />
            <Line d="M24 20V20.100M24 28V28.100" w={4.4} c={k} />
            <Line d="M10 20V28M38 20V28" c={k} />
        </>
    ),
    'age-calculator': (k) => (
        <>
            <Line d="M24 15V21" w={3.6} o={0.6} />
            <Shape d="M24 4C28 9 28 13 24 13S20 9 24 4Z" />
            <Box x={9} y={21} w={30} h={21} rx={4} />
            <Line d="M10 29Q13.500 35 17 29Q20.500 35 24 29Q27.500 35 31 29Q34.500 35 38 29" w={2.8} c={k} />
        </>
    ),
    'date-calculator': (k) => (
        <>
            <Line d="M15 5V12M33 5V12" w={4} o={0.55} />
            <Box x={6} y={10} w={36} h={33} rx={5} />
            <Line d="M7 19H41" w={2.4} c={k} />
            <Line d="M14 28H24" w={2.4} c={k} />
            <Dot x={13} y={28} r={3.4} c={k} />
            <Dot x={26} y={28} r={3.4} c={k} />
            <Dot x={35} y={36} r={3.4} c={k} />
        </>
    ),
    'time-calculator': (k) => (
        <>
            <Dot x={16} y={16} r={12} o={0.42} />
            <Line d="M16 10V16H11" o={0.7} />
            <Dot x={30} y={30} r={13} />
            <Line d="M30 22V30L36 33" w={3.2} c={k} />
        </>
    ),
    'event-timekeeper': (k) => (
        <>
            <Line d="M19 5H29M24 6V12M36 12L39 15" w={3.8} o={0.6} />
            <Dot x={24} y={28} r={15.5} />
            <Shape d="M19.500 20.500L33 28L19.500 35.500Z" c={k} />
        </>
    ),
    'matrix-calculator': () => (
        <>
            <Line d="M13 7H6V41H13M35 7H42V41H35" w={3.6} />
            <Box x={13} y={13} w={10} h={10} rx={2} />
            <Box x={25} y={13} w={10} h={10} rx={2} o={0.5} />
            <Box x={13} y={25} w={10} h={10} rx={2} o={0.5} />
            <Box x={25} y={25} w={10} h={10} rx={2} />
        </>
    ),
    'bmi-calculator': (k) => (
        <>
            <Box x={6} y={6} w={36} h={36} rx={9} />
            <Shape d="M12 24A12 12 0 0 1 36 24Z" c={k} />
            <Line d="M24 23L29 16" w={2.6} />
            <Line d="M16 33H18M30 33H32" w={4} c={k} />
        </>
    ),
    'split-bill': (k) => (
        <>
            <Shape d="M13 4H35V29L31.500 26L28 29L24 26L20 29L16.500 26L13 29Z" />
            <Line d="M18 11H30M18 17H26" w={2.4} c={k} />
            {[10, 24, 38].map((x) => (
                <Dot key={x} x={x} y={38} r={5.5} o={0.55} />
            ))}
        </>
    ),
    'hypothesis-test': () => (
        <>
            <Shape d="M4 38C15 38 15 8 24 8C29 8 31 17 32 22V38Z" o={0.42} />
            <Shape d="M32 22C34 31 36 38 44 38H32Z" />
            <Line d="M32 13V38" w={2.6} />
            <Line d="M4 42H44" o={0.6} />
        </>
    ),
};
