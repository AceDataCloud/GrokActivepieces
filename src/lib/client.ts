import { isIP } from 'node:net';
import { httpClient } from './secure-http';

const endpoint = 'https://api.acedata.cloud/grok';
const model = 'grok-imagine-video-1.5-fast:reverse';
const resolution = '720p';
export const ratios = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'];
const pending = new Set([
  'pending',
  'queued',
  'processing',
  'running',
  'in_progress',
  'submitted',
  'accepted',
  'waiting'
]);
const failed = new Set(['failed', 'failure', 'error', 'cancelled', 'canceled', 'rejected']);
const completed = new Set(['succeeded', 'success', 'complete', 'completed', 'finished']);

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function responseObject(value: unknown) {
  if (typeof value !== 'string') return object(value);
  try {
    return object(JSON.parse(value));
  } catch {
    return undefined;
  }
}

function text(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && !url.username && !url.password;
}

function isPublicReference(value: string) {
  if (value.length > 2048 || !isHttpsUrl(value)) return false;
  const url = new URL(value);
  const host = url.hostname.replace(/\.$/, '');
  return (
    !url.port &&
    host.includes('.') &&
    !isIP(host) &&
    !/\.(?:localhost|local|internal|localdomain|test|invalid|onion)$/i.test(host)
  );
}

async function post(path: 'videos' | 'tasks', body: Record<string, unknown>, apiKey: string) {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!key || /^Bearer\s/i.test(key))
    throw new Error('Enter the application API key without the Bearer prefix.');
  const response = await httpClient.sendRequest<unknown>({
    method: 'POST',
    url: `${endpoint}/${path}`,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body
  });
  return object(response.body);
}

export async function submitVideo(input: Record<string, unknown>, apiKey: string) {
  const prompt = text(input.prompt).trim();
  const duration = input.duration ?? 6;
  const ratio = input.ratio ?? '16:9';
  const reference = text(input.referenceImageUrl).trim();
  if (!prompt || prompt.length > 10000)
    throw new Error('Enter a video prompt of up to 10000 characters.');
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < 6 ||
    duration > 30
  ) {
    throw new Error('Enter a whole duration from 6 to 30 seconds.');
  }
  if (typeof ratio !== 'string' || !ratios.includes(ratio))
    throw new Error('Choose a supported aspect ratio.');
  if (
    (input.referenceImageUrl != null && typeof input.referenceImageUrl !== 'string') ||
    (reference && !isPublicReference(reference))
  ) {
    throw new Error('Enter one public HTTPS reference image URL.');
  }
  if (
    (input.model !== undefined && input.model !== model) ||
    (input.resolution !== undefined && input.resolution !== resolution)
  ) {
    throw new Error('This action uses Grok Imagine 1.5 Fast at 720p.');
  }
  if (input.confirmed !== true)
    throw new Error('Confirm the billable generation before submitting a Grok task.');
  const body = await post(
    'videos',
    {
      model,
      resolution,
      prompt,
      duration,
      aspect_ratio: ratio,
      async: true,
      ...(reference ? { image_url: reference } : {})
    },
    apiKey
  );
  const taskId = text(body?.task_id);
  if (
    !taskId ||
    taskId.trim() !== taskId ||
    taskId.length > 128 ||
    body?.success === false ||
    body?.error
  ) {
    throw new Error(
      'Grok did not return a usable original task ID. Check application history before trying again.'
    );
  }
  return { taskId, traceId: text(body?.trace_id) };
}

export async function retrieveTask(taskIdValue: unknown, apiKey: string) {
  const taskId = text(taskIdValue).trim();
  if (!taskId || taskId.length > 128) throw new Error('Enter the original Grok task ID.');
  const task = await post('tasks', { action: 'retrieve', id: taskId }, apiKey);
  if (!task || (text(task.id) || text(task.task_id)) !== taskId)
    throw new Error('Grok did not return the requested original task ID.');
  const response = 'response' in task ? responseObject(task.response) : task;
  const responseId = text(response?.task_id);
  if (responseId && responseId !== taskId) throw new Error('Grok returned a different task ID.');
  const outerState = (text(task.status) || text(task.state)).toLowerCase();
  const innerState = (text(response?.status) || text(response?.state)).toLowerCase();
  const output = {
    taskId,
    traceId: text(task.trace_id) || text(response?.trace_id),
    videoUrl: null as string | null
  };
  if (pending.has(outerState)) return { ...output, status: 'pending' };
  if (
    failed.has(outerState) ||
    failed.has(innerState) ||
    task.success === false ||
    response?.success === false ||
    task.error ||
    response?.error
  ) {
    return { ...output, status: 'failed' };
  }
  if (task.finished_at === null || pending.has(innerState)) return { ...output, status: 'pending' };
  const finished =
    typeof task.finished_at === 'number' &&
    Number.isFinite(task.finished_at) &&
    task.finished_at > 0;
  if (!finished && !completed.has(outerState) && !completed.has(innerState))
    return { ...output, status: 'pending' };
  const data = response?.data;
  const candidates = [response?.video_url, object(data)?.video_url];
  if (Array.isArray(data)) {
    for (const item of data) {
      const video = object(item);
      candidates.push(video?.video_url, video?.url);
    }
  }
  const videoUrl = candidates.find(isHttpsUrl);
  if (!videoUrl) throw new Error('The completed Grok task has no playable HTTPS video.');
  return { ...output, status: 'succeeded', videoUrl };
}
