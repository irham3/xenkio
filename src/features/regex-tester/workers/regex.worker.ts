import { executeRegex } from '../lib/regex-utils';
import type { RegexOptions } from '../types';

self.onmessage = (e: MessageEvent<RegexOptions>) => {
    self.postMessage(executeRegex(e.data));
};
