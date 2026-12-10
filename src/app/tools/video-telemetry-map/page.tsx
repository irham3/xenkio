import type { Metadata } from 'next';
import { ToolGuide } from '@/components/tools/tool-guide';
import { ToolPage } from '@/components/tools/tool-page';
import { VideoTelemetryMapClient } from './client';

const DESCRIPTION =
    'Play a DJI or GoPro video beside its GPS route. Reads telemetry from MP4, MOV, SRT and GPX in your browser; the video is never uploaded.';

export const metadata: Metadata = {
    title: 'Video Telemetry Map: DJI & GoPro GPS',
    description: DESCRIPTION,
};

export default function VideoTelemetryMapPage() {
    return (
        <ToolPage
            slug="video-telemetry-map"
            name="Video Telemetry Map"
            category="MultimediaApplication"
            description={DESCRIPTION}
            features={[
                'DJI subtitle, GoPro GPMF and NMEA telemetry',
                'SRT and GPX files',
                'Map synced to video playback',
                'Altitude and speed profile',
                'Route coloured by speed or time',
                'Camera footprint on the ground',
            ]}
            tool={<VideoTelemetryMapClient />}
        >
            <ToolGuide
                title="How does the Video Telemetry Map work?"
                summary="It reads the GPS track that DJI drones, GoPro cameras and many dashcams store inside their videos, then moves a marker along the route as the video plays. You can also load an .SRT or .GPX file on its own."
                questions={[
                    {
                        question: 'Is my video uploaded?',
                        answer: 'No. The browser reads it from your disk in small pieces. Only the map tiles come from the internet, so the tile provider can tell which area you are looking at.',
                    },
                    {
                        question: 'Why does my video show no route?',
                        answer: 'The camera did not record GPS. On a GoPro, GPS must be on; on a DJI drone, turn on video captions. Re-encoding or trimming a video in an editor usually removes the telemetry, so use the original file or its .SRT or .GPX.',
                    },
                    {
                        question: 'How accurate is the camera footprint?',
                        answer: 'It is an estimate. It assumes flat ground and the tilt you set with the slider, and uses a default lens angle when the file does not record one.',
                    },
                ]}
            />
        </ToolPage>
    );
}
