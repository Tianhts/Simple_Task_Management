import { useEffect, useRef, useState } from 'react';
import {
  Bot, CalendarDays, CircleCheck, ListTodo, Send, Sparkles, Square, UserRound, X,
} from 'lucide-react';
import { streamChatAnswer, takeChatWords, type ChatSource } from './chat-stream';

interface AssistantReply {
  id: number;
  sender: 'assistant';
  text: string;
  source: ChatSource | null;
  notice?: string;
}

type ChatMessage = AssistantReply | { id: number; sender: 'user'; text: string };

const prompts = [
  { label: 'Task belum selesai', text: 'Tampilkan semua task yang statusnya belum selesai.', icon: ListTodo },
  { label: 'Jumlah task selesai', text: 'Berapa jumlah task yang sudah selesai?', icon: CircleCheck },
  { label: 'Deadline hari ini', text: 'Tugas apa saja yang deadlinenya hari ini?', icon: CalendarDays },
];

const sourceLabels = { gemini: 'Gemini', local: 'Mode lokal' } as const;

function ReplyBubble({ reply, active }: { reply: AssistantReply; active: boolean }) {
  const visibleText = reply.text.trimEnd();
  const trailingWhitespace = reply.text.slice(visibleText.length);

  return (
    <div className="flex min-w-0 items-start gap-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
        <Bot size={17} aria-hidden="true" />
      </span>
      <div className="min-w-0 max-w-[calc(100%_-_2.5rem)]">
        {reply.source && (
          <span className={`mb-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${reply.source === 'gemini'
            ? 'bg-violet-100 text-violet-800'
            : 'bg-accent-soft text-accent-strong'
          }`}>
            <Sparkles size={11} aria-hidden="true" />
            {sourceLabels[reply.source]}
          </span>
        )}
        {visibleText && (
          <p className="whitespace-pre-wrap wrap-break-word rounded-2xl rounded-tl-md border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink">
            {visibleText}<span className="ml-1 inline-block" aria-hidden="true">✨</span>{trailingWhitespace}
          </p>
        )}
        {active && !visibleText && (
          <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface px-3 py-2.5 text-sm text-muted">
            <span aria-hidden="true" className="motion-safe:animate-pulse">💭</span>
            Menyiapkan jawaban
            <span aria-hidden="true" className="flex items-center gap-0.5">
              <span className="size-1 rounded-full bg-accent motion-safe:animate-bounce" />
              <span className="size-1 rounded-full bg-accent motion-safe:animate-bounce motion-safe:[animation-delay:120ms]" />
              <span className="size-1 rounded-full bg-accent motion-safe:animate-bounce motion-safe:[animation-delay:240ms]" />
            </span>
          </div>
        )}
        {reply.notice && (
          <p className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {reply.notice}
          </p>
        )}
      </div>
    </div>
  );
}

export function ChatWidget() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [activeReplyId, setActiveReplyId] = useState<number | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const nextMessageId = useRef(0);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollToLatest = useRef(true);
  const restoreLauncherFocus = useRef(false);
  const isBusy = activeReplyId !== null;
  const latestMessage = messages.at(-1);
  const announcement = isBusy
    ? 'Asisten sedang menyiapkan jawaban.'
    : latestMessage?.sender === 'assistant'
      ? [latestMessage.source && sourceLabels[latestMessage.source], latestMessage.text, latestMessage.notice].filter(Boolean).join(' ')
      : '';

  useEffect(() => {
    if (isChatOpen) {
      panelRef.current?.focus({ preventScroll: true });
    } else if (restoreLauncherFocus.current) {
      restoreLauncherFocus.current = false;
      launcherRef.current?.focus({ preventScroll: true });
    }
  }, [isChatOpen]);

  useEffect(() => {
    const scroll = scrollRef.current;
    if (scroll && scrollToLatest.current) scroll.scrollTop = scroll.scrollHeight;
  }, [isChatOpen, messages]);

  useEffect(() => () => {
    const controller = activeRequest.current;
    activeRequest.current = null;
    controller?.abort();
  }, []);

  function closeChat() {
    restoreLauncherFocus.current = true;
    setIsChatOpen(false);
  }

  function updateReply(id: number, update: (reply: AssistantReply) => AssistantReply) {
    setMessages((current) => current.map((entry) => (
      entry.sender === 'assistant' && entry.id === id ? update(entry) : entry
    )));
  }

  async function sendChat(prompt?: string) {
    const message = (prompt ?? chatInput).trim();
    if (!message || activeRequest.current) return;

    const controller = new AbortController();
    const userId = nextMessageId.current++;
    const replyId = nextMessageId.current++;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    activeRequest.current = controller;
    scrollToLatest.current = true;
    setActiveReplyId(replyId);
    setMessages((current) => [
      ...current,
      { id: userId, sender: 'user', text: message },
      { id: replyId, sender: 'assistant', text: '', source: null },
    ]);
    if (prompt === undefined) setChatInput('');

    let buffered = '';
    let replyHasText = false;
    let source: ChatSource | null = null;
    let terminal = false;
    let notice = '';

    function append(text: string) {
      if (controller.signal.aborted) return;
      if (text.trim()) replyHasText = true;
      updateReply(replyId, (reply) => ({ ...reply, text: reply.text + text }));
    }

    async function reveal(final: boolean) {
      const { words, remainder } = takeChatWords(buffered, final);
      buffered = remainder;
      if (reduceMotion) {
        if (words.length) append(words.join(''));
        return;
      }
      for (const word of words) {
        if (controller.signal.aborted) return;
        append(word);
        if (word.trim()) await new Promise<void>((resolve) => window.setTimeout(resolve, 24));
      }
    }

    try {
      for await (const event of streamChatAnswer(message, controller.signal)) {
        if (controller.signal.aborted) break;
        if (event.type === 'source') {
          if (source) throw new Error('Sumber respons dikirim lebih dari sekali.');
          source = event.source;
          updateReply(replyId, (reply) => ({ ...reply, source: event.source }));
        } else if (event.type === 'delta') {
          if (!source) throw new Error('Sumber respons belum tersedia.');
          buffered += event.text;
          await reveal(false);
        } else {
          terminal = true;
          if (event.type === 'error') notice = event.message || 'Asisten gagal menyelesaikan jawaban.';
          break;
        }
      }
      if (!terminal) notice = 'Respons terputus. Silakan coba lagi.';
    } catch {
      notice = 'Koneksi ke asisten terputus. Silakan coba lagi.';
    }

    await reveal(true);
    if (activeRequest.current !== controller) return;
    if (controller.signal.aborted) {
      notice = 'Jawaban dihentikan.';
    } else if (!notice && !replyHasText) {
      notice = 'Asisten belum mengirim jawaban. Silakan coba lagi.';
    }
    if (notice) updateReply(replyId, (reply) => ({ ...reply, notice }));
    activeRequest.current = null;
    setActiveReplyId(null);
  }

  return (
    <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 sm:right-6 sm:bottom-6">
      {!isChatOpen ? (
        <button
          ref={launcherRef}
          type="button"
          aria-expanded={false}
          onClick={() => {
            scrollToLatest.current = true;
            setIsChatOpen(true);
          }}
          className="flex min-h-12 items-center gap-2.5 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_#115e59] hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:transition-colors max-[400px]:size-12 max-[400px]:justify-center max-[400px]:p-0"
        >
          <Bot size={19} aria-hidden="true" />
          <span className="max-[400px]:sr-only">Tanya AI Task</span>
          <Sparkles size={15} aria-hidden="true" className="text-emerald-200 max-[400px]:hidden" />
        </button>
      ) : (
        <section
          ref={panelRef}
          aria-labelledby="task-chat-heading"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeChat();
          }}
          className="flex h-[min(580px,calc(100dvh_-_2rem))] w-[min(410px,calc(100vw_-_2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-[0_24px_64px_-24px_#17223066] outline-none"
        >
          <header className="flex shrink-0 items-center gap-3 border-b border-line bg-surface px-4 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
              <Bot size={21} aria-hidden="true" />
            </span>
            <h2 id="task-chat-heading" className="flex-1 text-base font-bold">AI Task Assistant</h2>
            <button
              type="button"
              aria-label="Tutup AI Task Assistant"
              onClick={closeChat}
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </header>

          <div
            ref={scrollRef}
            onScroll={(event) => {
              const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
              scrollToLatest.current = scrollHeight - clientHeight - scrollTop < 24;
            }}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-canvas px-3.5 py-4 sm:px-4"
          >
            <div className="mb-5">
              <p className="mb-3 text-sm leading-relaxed text-muted">
                Tanyakan status, deadline, atau siapa yang mengerjakan tugas di dashboard.
              </p>
              <div role="group" aria-label="Contoh pertanyaan" className="grid grid-cols-2 gap-1.5">
                {prompts.map(({ label, text, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => void sendChat(text)}
                    disabled={isBusy}
                    className="flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-left text-xs font-semibold text-ink hover:border-accent hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                  >
                    <Icon size={14} className="shrink-0 text-accent" aria-hidden="true" />
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setChatInput('Siapa assignee dari task ');
                    inputRef.current?.focus();
                  }}
                  className="flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-left text-xs font-semibold text-ink hover:border-accent hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                >
                  <UserRound size={14} className="shrink-0 text-accent" aria-hidden="true" />
                  Siapa assignee?
                </button>
              </div>
            </div>

            <div role="log" aria-live="off" aria-label="Percakapan" className="space-y-3">
              {messages.map((message) => (
                message.sender === 'user' ? (
                  <div key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-2xl rounded-tr-md bg-accent-strong px-3 py-2.5 text-sm leading-relaxed text-white">
                      {message.text}
                    </p>
                  </div>
                ) : (
                  <ReplyBubble key={message.id} reply={message} active={message.id === activeReplyId} />
                )
              ))}
            </div>
          </div>
          <p role="status" className="sr-only">{announcement}</p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendChat();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-line bg-surface px-3.5 py-3"
          >
            <input
              ref={inputRef}
              type="text"
              aria-label="Pertanyaan seputar task"
              maxLength={2000}
              placeholder="Ketik pertanyaan seputar task..."
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-2 focus:outline-accent"
            />
            {isBusy ? (
              <button
                type="button"
                aria-label="Hentikan jawaban"
                title="Hentikan jawaban"
                onClick={() => activeRequest.current?.abort()}
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-accent-soft text-accent-strong hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Square size={14} fill="currentColor" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                disabled={!chatInput.trim()}
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-white hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
              >
                <Send size={17} aria-hidden="true" />
              </button>
            )}
          </form>
        </section>
      )}
    </div>
  );
}
