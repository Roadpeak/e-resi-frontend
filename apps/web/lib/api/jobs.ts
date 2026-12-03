import { apiClient, ApiError } from './client';

/** Long work on the server, such as shrinking a model. Started by one request, followed here. */
export interface Job<T = unknown> {
  id: string;
  status: 'waiting' | 'running' | 'done' | 'failed';
  step: string;
  percent: number | null;
  error?: string;
  result?: T;
}

/** Waits for a job, saying how it is going. A dropped connection only delays the next look. */
export async function followJob<T>(id: string, onStep: (job: Job<T>) => void, signal?: AbortSignal): Promise<T> {
  let misses = 0;
  for (;;) {
    if (signal?.aborted) throw new DOMException('left', 'AbortError');
    try {
      const job = await apiClient.get<Job<T>>(`/media/jobs/${id}`);
      misses = 0;
      onStep(job);
      if (job.status === 'done') return job.result as T;
      if (job.status === 'failed') throw Object.assign(new Error(job.error || 'It did not work. Please try again.'), { final: true });
    } catch (err) {
      if ((err as { final?: boolean }).final) throw err;
      if (err instanceof ApiError && err.status === 404) throw new Error('The server restarted before this finished. Please start it again.');
      misses += 1;
      if (misses > 20) throw new Error('The connection was lost. The work may still have finished: reload the page to see.');
    }
    await new Promise((r) => setTimeout(r, misses ? 4000 : 1200));
  }
}
