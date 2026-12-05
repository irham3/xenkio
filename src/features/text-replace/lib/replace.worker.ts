import { performReplace, type ReplaceRequest } from './replace';

self.onmessage = (event: MessageEvent<ReplaceRequest>) => {
    self.postMessage(performReplace(event.data));
};
