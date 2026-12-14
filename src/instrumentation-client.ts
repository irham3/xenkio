import '@/lib/polyfills';
import { fillInsecureContextGaps } from '@/lib/insecure-context';

// Runs before the app hydrates, so no component meets a missing API.
fillInsecureContextGaps();
