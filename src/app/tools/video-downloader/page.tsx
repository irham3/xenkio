import { Metadata } from "next"
import { ToolGuide } from "@/components/tools/tool-guide"
import { VideoDownloaderClient } from "./client"

const description =
    "Paste a YouTube, Instagram or TikTok link and get the yt-dlp command that saves it as video or MP3 on your own computer."

export const metadata: Metadata = {
    title: "Video Downloader Command Builder",
    description,
}

export default function VideoDownloaderPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Video Downloader Command Builder",
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        description,
        featureList: [
            "yt-dlp commands for YouTube, Instagram and TikTok links",
            "Video up to 1080p or MP3 audio",
            "macOS, Linux and Windows",
        ],
    }

    return (
        <>
            <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
                <VideoDownloaderClient />
            </div>
            <ToolGuide
                title="How does the video downloader work?"
                summary="Video Downloader builds a command for yt-dlp, a free program that saves videos from YouTube, Instagram and TikTok. Your links never leave this page, and the download runs on your own computer."
                questions={[
                    {
                        question: "Why does it give me a command instead of a file?",
                        answer: "These sites do not let a web page fetch their videos, and Xenkio has no server. A program on your own computer can, so the tool writes the command for it.",
                    },
                    {
                        question: "What do I need to install?",
                        answer: "yt-dlp downloads the video and ffmpeg joins the picture and sound or converts to MP3. The page shows the install command for your system.",
                    },
                    {
                        question: "Why does Instagram say login required?",
                        answer: "Many Instagram posts only load for a signed-in user. Tick the login option and yt-dlp reads the session from the browser you pick. Keep that browser signed in to Instagram.",
                    },
                    {
                        question: "Is it allowed?",
                        answer: "Only download videos you made or have permission to keep. The terms of YouTube, Instagram and TikTok restrict downloads, and the video's owner holds the copyright.",
                    },
                ]}
            />
        </>
    )
}
