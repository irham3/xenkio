import { useEffect, useRef, useState } from 'react';
import type { SourceInfo } from '../types';
import { inputFor } from '../lib/inputs';
import { probeVideo } from '../lib/probe';

/** Duration and size of each queued video, read once per file. A file that cannot be read is left out. */
export function useSourceInfo(files: File[]): ReadonlyMap<File, SourceInfo> {
    const [infos, setInfos] = useState<ReadonlyMap<File, SourceInfo>>(new Map());
    const asked = useRef(new WeakSet<File>());

    useEffect(() => {
        for (const file of files) {
            if (asked.current.has(file)) continue;
            asked.current.add(file);
            probeVideo(inputFor(file))
                .then((info) => setInfos((current) => new Map(current).set(file, info)))
                .catch(() => undefined);
        }
    }, [files]);

    return infos;
}
