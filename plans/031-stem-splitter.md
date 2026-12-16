# 031 Vocal remover and stem splitter (issue #442)

## Plan

A second page on the Music Remover's worker: four stems (vocals, drums, bass, other), plus the
song without the voice, each as WAV and all in one ZIP.

## Models

| Model                            | Licence | Download | Notes                                                      |
| -------------------------------- | ------- | -------- | ---------------------------------------------------------- |
| Open-Unmix UMX-HQ, four networks | MIT     | 142 MB   | Each network's share of the estimated energy masks the mix |
| HTDemucs, `smank/htdemucs-onnx`  | MIT     | 304 MB   | STFT built from convolutions, so it loads in the browser   |

Left out: UMX-L (CC BY-NC-SA), and `StemSplitio/htdemucs-onnx` (166 MB), whose inverse STFT uses an
operator the browser runtime has no kernel for.

## Measured

15 s mix of four CC0 Freesound recordings, levelled to the same loudness, on a 15-core Mac in the
built site. SDR in dB against each recording; the untouched mix scores about -4.8 for each.

| Stem   | Open-Unmix | HTDemucs |
| ------ | ---------- | -------- |
| Vocals | -0.17      | 1.82     |
| Drums  | 3.33       | 6.55     |
| Bass   | 5.15       | 12.34    |
| Other  | 0.06       | 1.36     |

| Time for the 15 s | WebGPU | Processor |
| ----------------- | ------ | --------- |
| Open-Unmix        | 3.4 s  | 2.6 s     |
| HTDemucs          | 5.5 s  | 28.2 s    |

Sources: vocals [672582](https://freesound.org/people/Teaganbear/sounds/672582), drums
[275301](https://freesound.org/people/slivkro/sounds/275301), bass
[734950](https://freesound.org/people/Sadiquecat/sounds/734950), other
[629150](https://freesound.org/people/holizna/sounds/629150). The MP3 previews were used.

Four loops stacked are not a produced song, and the stems were not judged by ear. These numbers
compare the two models on this clip only, and no other tool was run on it.
