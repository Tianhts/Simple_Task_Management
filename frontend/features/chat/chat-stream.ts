import { apiBaseUrl } from '@/lib/api';

export type ChatSource = 'gemini' | 'local';

type ChatEvent =
  | { type: 'source'; source: ChatSource }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

function parseChatEvent(line: string): ChatEvent {
  const value: unknown = JSON.parse(line);
  if (value && typeof value === 'object' && 'type' in value) {
    if (value.type === 'done') return { type: 'done' };
    if (value.type === 'source' && 'source' in value && (value.source === 'gemini' || value.source === 'local')) {
      return { type: 'source', source: value.source };
    }
    if (value.type === 'delta' && 'text' in value && typeof value.text === 'string') {
      return { type: 'delta', text: value.text };
    }
    if (value.type === 'error' && 'message' in value && typeof value.message === 'string') {
      return { type: 'error', message: value.message };
    }
  }
  throw new Error('Aliran jawaban berisi format yang tidak dikenal.');
}

export async function* readChatEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let pending = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      pending += decoder.decode(value, { stream: true });
      let newline = pending.indexOf('\n');
      while (newline !== -1) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        if (line) yield parseChatEvent(line);
        newline = pending.indexOf('\n');
      }
    }

    pending += decoder.decode();
    if (pending.trim()) yield parseChatEvent(pending.trim());
  } finally {
    // Cancel any unread data if the consumer returns at a terminal event.
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function* streamChatAnswer(message: string, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  const response = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/chatbot/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify({ message }),
    signal,
  });
  if (!response.ok || !response.body || !response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
    throw new Error('Asisten gagal membuka aliran jawaban.');
  }

  yield* readChatEvents(response.body);
}

export function takeChatWords(text: string, final: boolean) {
  // Deltas can split words. Wait for whitespace or the terminal event before showing the last word.
  const remainder = final ? '' : text.match(/\S+$/u)?.[0] ?? '';
  const complete = text.slice(0, text.length - remainder.length);
  const words = complete.match(/\s*\S+\s*|\s+/gu) ?? [];
  return { words, remainder };
}
