import { runJob, type Job, type JobEvent } from './job';

export type WorkerMessage = JobEvent | { type: 'end' } | { type: 'crashed' };

const post = (message: WorkerMessage) => self.postMessage(message);

self.onmessage = (event: MessageEvent<Job>) => {
    runJob(event.data, post).then(
        () => post({ type: 'end' }),
        // Nothing is logged: the job holds the passphrase or secret key.
        () => post({ type: 'crashed' }),
    );
};
