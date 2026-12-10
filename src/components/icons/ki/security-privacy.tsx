import { Box, Cross, Dot, Hills, Line, Ring, Shape, Sheet, type Glyph } from './primitives';

export const securityGlyphs: Record<string, Glyph> = {
    'metadata-editor': (k) => (
        <>
            <Sheet x={8} y={5} w={26} h={36} o={0.42} />
            <Line d="M14 15H27M14 22H23" w={3.4} />
            <Line d="M24 40L27 31L39 19L44 24L32 36Z" w={3.4} />
            <Dot x={14} y={31} r={2.6} c={k} />
        </>
    ),
    'password-generator': (k) => (
        <>
            <Line d="M9 15H9.100M19 15H19.100M29 15H29.100M39 15H39.100" w={5.5} o={0.6} />
            <Dot x={16} y={31} r={8} />
            <Dot x={16} y={31} r={3} c={k} />
            <Line d="M23 31H39M34 31V37M39 31V35" w={3.6} />
        </>
    ),
    'text-encryptor': (k) => (
        <>
            <Line d="M16 21V16C16 6 32 6 32 16V21" w={3.6} o={0.6} />
            <Box x={11} y={20} w={26} h={21} rx={5} />
            <Cross x={24} y={30.5} r={4} c={k} />
        </>
    ),
    'file-encryptor': (k) => (
        <>
            <Sheet x={8} y={5} w={26} h={36} o={0.42} />
            <Line d="M25 31V27C25 20 37 20 37 27V31" w={3.4} />
            <Box x={21} y={30} w={20} h={14} rx={4} />
            <Dot x={31} y={37} r={2.6} c={k} />
        </>
    ),
    'hash-generator': () => (
        <>
            <Line d="M8 8H34M8 15H20" w={3.4} o={0.48} />
            <Line d="M23 20L19 43M35 20L31 43M15 27H40M13 36H38" w={4} />
        </>
    ),
    'uuid-generator': () => (
        <>
            <Box x={6} y={9} w={22} h={8} rx={3} />
            <Box x={32} y={9} w={10} h={8} rx={3} o={0.5} />
            <Box x={6} y={20} w={10} h={8} rx={3} o={0.5} />
            <Box x={20} y={20} w={10} h={8} rx={3} />
            <Box x={34} y={20} w={8} h={8} rx={3} o={0.5} />
            <Box x={6} y={31} w={36} h={8} rx={3} />
        </>
    ),
    'base64-encoder': () => (
        <>
            {[8, 19.5, 31].map((x) => (
                <Box key={x} x={x} y={6} w={9} h={9} rx={2} o={0.48} />
            ))}
            <Cross x={24} y={24} r={4} w={3} />
            {[6, 15.2, 24.4, 33.6].map((x) => (
                <Box key={x} x={x} y={33} w={8} h={10} rx={2} />
            ))}
        </>
    ),
    'binary-converter': () => (
        <>
            <Line d="M10 12L16 8V23" w={4} />
            <Line d="M31.500 8C23 8 23 23 31.500 23S40 8 31.500 8Z" w={4} />
            <Line d="M16.500 28C8 28 8 42 16.500 42S25 28 16.500 28ZM28 31L34 28V42" w={3.4} o={0.5} />
        </>
    ),
    'jwt-debugger': () => (
        <>
            <Shape d="M24 5L40 14L24 23L8 14Z" o={0.42} />
            <Shape d="M7 17L22.500 25.500V43L7 34.500Z" o={0.68} />
            <Shape d="M41 17L25.500 25.500V43L41 34.500Z" />
        </>
    ),
    'totp-authenticator': () => (
        <>
            <Ring x={24} y={24} r={17} w={4} o={0.35} />
            <Line d="M24 7A17 17 0 1 1 7 24" w={4} />
            {[17, 24, 31].flatMap((x) => [20, 29].map((y) => <Dot key={`${x}-${y}`} x={x} y={y} r={2.8} />))}
        </>
    ),
    'checksum-checker': (k) => (
        <>
            <Sheet x={7} y={5} w={22} h={29} o={0.45} />
            <Shape d="M30 18L42 22V31C42 37 37 41 30 44C23 41 18 37 18 31V22Z" />
            <Line d="M24 30L28.500 34.500L36 26" w={3.2} c={k} />
        </>
    ),
    'password-strength': () => (
        <>
            <Line d="M12 8H12.100M20 8H20.100M28 8H28.100M36 8H36.100" w={5} o={0.55} />
            <g transform="rotate(-35 24 29)">
                <Box x={4} y={23} w={5} h={12} rx={2} o={0.6} />
                <Box x={39} y={23} w={5} h={12} rx={2} o={0.6} />
                <Box x={10} y={19} w={7} h={20} rx={3} />
                <Box x={31} y={19} w={7} h={20} rx={3} />
                <Box x={16} y={26.5} w={16} h={5} rx={0} />
            </g>
        </>
    ),
    'hmac-generator': (k) => (
        <>
            <Shape d="M16 24L9 41L16 39L20 44L24 28Z" o={0.5} />
            <Shape d="M32 24L39 41L32 39L28 44L24 28Z" o={0.5} />
            <Dot x={24} y={19} r={14} />
            <Cross x={24} y={19} r={5} c={k} />
        </>
    ),
    'image-steganography': (k) => (
        <>
            <Line d="M10 7H38M14 14H29" w={3.4} o={0.48} />
            <Box x={7} y={20} w={34} h={23} rx={4} />
            <Hills x={11} y={28} w={17} h={11} c={k} />
            <Cross x={33} y={28} r={3} w={2.8} c={k} />
        </>
    ),
    'uuid-collision-calculator': (k) => (
        <>
            <Dot x={17} y={24} r={13} o={0.42} />
            <Dot x={31} y={24} r={13} o={0.42} />
            <Shape d="M24 13A13 13 0 0 1 24 35A13 13 0 0 1 24 13Z" />
            <Line d="M24 19V25M24 30V30.100" w={3.2} c={k} />
        </>
    ),
};
