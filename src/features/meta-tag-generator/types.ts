export interface MetaTagConfig {
    title: string;
    description: string;
    keywords: string;
    author: string;
    robots: string;
    canonical: string;
    viewport: string;
    themeColor: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    ogImageAlt: string;
    ogImageWidth: string;
    ogImageHeight: string;
    ogUrl: string;
    ogType: string;
    ogSiteName: string;
    ogLocale: string;
    twitterCard: string;
    twitterSite: string;
    twitterCreator: string;
    twitterTitle: string;
    twitterDescription: string;
    twitterImage: string;
    twitterImageAlt: string;
    playerUrl: string;
    playerWidth: string;
    playerHeight: string;
    appNameIphone: string;
    appIdIphone: string;
    appNameIpad: string;
    appIdIpad: string;
    appNameGooglePlay: string;
    appIdGooglePlay: string;
}

export interface MetaTagPreset {
    label: string;
    description: string;
    config: Partial<MetaTagConfig>;
}
