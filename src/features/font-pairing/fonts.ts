// Self-hosted at build time by next/font, so previews work offline once the page is cached.
import {
    Playfair_Display,
    Source_Sans_3,
    Inter,
    Poppins,
    Open_Sans,
    Cormorant_Garamond,
    Montserrat,
    Space_Grotesk,
    DM_Sans,
    Lora,
    Nunito_Sans,
    Sora,
    Merriweather,
    Roboto,
    JetBrains_Mono,
    Outfit,
    Work_Sans,
    Libre_Baskerville,
    Plus_Jakarta_Sans,
    DM_Serif_Display,
    Manrope,
    EB_Garamond,
    Lato,
    Fira_Code,
    Archivo_Black,
} from 'next/font/google';

const f0 = Playfair_Display({ subsets: ['latin'], display: 'swap', preload: false });
const f1 = Source_Sans_3({ subsets: ['latin'], display: 'swap', preload: false });
const f2 = Inter({ subsets: ['latin'], display: 'swap', preload: false });
const f3 = Poppins({ subsets: ['latin'], display: 'swap', preload: false, weight: ['400', '500', '600', '700'] });
const f4 = Open_Sans({ subsets: ['latin'], display: 'swap', preload: false });
const f5 = Cormorant_Garamond({ subsets: ['latin'], display: 'swap', preload: false });
const f6 = Montserrat({ subsets: ['latin'], display: 'swap', preload: false });
const f7 = Space_Grotesk({ subsets: ['latin'], display: 'swap', preload: false });
const f8 = DM_Sans({ subsets: ['latin'], display: 'swap', preload: false });
const f9 = Lora({ subsets: ['latin'], display: 'swap', preload: false });
const f10 = Nunito_Sans({ subsets: ['latin'], display: 'swap', preload: false });
const f11 = Sora({ subsets: ['latin'], display: 'swap', preload: false });
const f12 = Merriweather({ subsets: ['latin'], display: 'swap', preload: false });
const f13 = Roboto({ subsets: ['latin'], display: 'swap', preload: false });
const f14 = JetBrains_Mono({ subsets: ['latin'], display: 'swap', preload: false });
const f15 = Outfit({ subsets: ['latin'], display: 'swap', preload: false });
const f16 = Work_Sans({ subsets: ['latin'], display: 'swap', preload: false });
const f17 = Libre_Baskerville({ subsets: ['latin'], display: 'swap', preload: false });
const f18 = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', preload: false });
const f19 = DM_Serif_Display({ subsets: ['latin'], display: 'swap', preload: false, weight: '400' });
const f20 = Manrope({ subsets: ['latin'], display: 'swap', preload: false });
const f21 = EB_Garamond({ subsets: ['latin'], display: 'swap', preload: false });
const f22 = Lato({ subsets: ['latin'], display: 'swap', preload: false, weight: ['400', '700'] });
const f23 = Fira_Code({ subsets: ['latin'], display: 'swap', preload: false });
const f24 = Archivo_Black({ subsets: ['latin'], display: 'swap', preload: false, weight: '400' });

const FAMILIES: Record<string, string> = {
    'Playfair Display': f0.style.fontFamily,
    'Source Sans 3': f1.style.fontFamily,
    Inter: f2.style.fontFamily,
    Poppins: f3.style.fontFamily,
    'Open Sans': f4.style.fontFamily,
    'Cormorant Garamond': f5.style.fontFamily,
    Montserrat: f6.style.fontFamily,
    'Space Grotesk': f7.style.fontFamily,
    'DM Sans': f8.style.fontFamily,
    Lora: f9.style.fontFamily,
    'Nunito Sans': f10.style.fontFamily,
    Sora: f11.style.fontFamily,
    Merriweather: f12.style.fontFamily,
    Roboto: f13.style.fontFamily,
    'JetBrains Mono': f14.style.fontFamily,
    Outfit: f15.style.fontFamily,
    'Work Sans': f16.style.fontFamily,
    'Libre Baskerville': f17.style.fontFamily,
    'Plus Jakarta Sans': f18.style.fontFamily,
    'DM Serif Display': f19.style.fontFamily,
    Manrope: f20.style.fontFamily,
    'EB Garamond': f21.style.fontFamily,
    Lato: f22.style.fontFamily,
    'Fira Code': f23.style.fontFamily,
    'Archivo Black': f24.style.fontFamily,
};

/** The self-hosted family for a Google Fonts name; unknown names fall back to the plain name. */
export const previewFamily = (font: string) => FAMILIES[font] ?? `'${font}'`;
