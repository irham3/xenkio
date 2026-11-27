// These packages ship no typings. This declares only the surface conversion-utils.ts uses.
declare module 'utif' {
    interface IFD {
        width: number;
        height: number;
    }

    const UTIF: {
        decode(buffer: ArrayBuffer): IFD[];
        decodeImage(buffer: ArrayBuffer, ifd: IFD): void;
        toRGBA8(ifd: IFD): Uint8Array;
        encodeImage(rgba: Uint8ClampedArray, width: number, height: number): ArrayBuffer;
    };
    export default UTIF;
}

declare module 'gif.js' {
    interface GIFOptions {
        workers?: number;
        quality?: number;
        workerScript?: string;
        width?: number;
        height?: number;
    }

    export default class GIF {
        constructor(options: GIFOptions);
        addFrame(image: HTMLCanvasElement, options?: { copy?: boolean; delay?: number }): void;
        on(event: 'finished', callback: (blob: Blob) => void): void;
        on(event: 'abort', callback: () => void): void;
        render(): void;
    }
}

declare module 'imagetracerjs' {
    const ImageTracer: {
        imagedataToSVG(imageData: ImageData, options?: Record<string, unknown>): string;
    };
    export default ImageTracer;
}
