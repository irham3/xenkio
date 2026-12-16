/** The part of fastboot.js this site uses; the package ships no types. */
declare module 'android-fastboot' {
    export class FastbootDevice {
        /** The connected USB device, or null before `connect`. */
        device: USBDevice | null;
        connect(): Promise<void>;
        runCommand(command: string): Promise<{ text: string }>;
        getVariable(name: string): Promise<string | null>;
        flashBlob(partition: string, blob: Blob, onProgress?: (progress: number) => void): Promise<void>;
        reboot(target?: string): Promise<void>;
    }
}
