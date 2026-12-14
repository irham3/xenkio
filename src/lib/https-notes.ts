/** What a tool cannot do over plain HTTP, keyed by tool slug. */
export const HTTPS_NOTES: Record<string, string> = {
    'file-encryptor': 'Key pairs need HTTPS. Locking with a password works here.',
    'jwt-debugger': 'Checking and creating signatures needs HTTPS. Decoding works here.',
    'meeting-notes': 'Recording needs HTTPS. You can still open an audio or video file.',
    'pdf-reader': 'Hand gestures need the camera, which needs HTTPS.',
    'pomodoro-timer': 'Desktop notifications need HTTPS. The timer and its sound work here.',
    'qr-code-reader': 'Scanning with the camera needs HTTPS. Reading a picture works here.',
    'screen-recorder': 'Screen recording needs HTTPS.',
    'screen-ruler': 'Capturing the screen needs HTTPS. Measuring a picture you open works here.',
    'sound-recorder': 'Recording from the microphone needs HTTPS.',
    'speech-to-text': 'Recording needs HTTPS. You can still open an audio file.',
    'text-encryptor': 'Public and private keys need HTTPS.',
};
