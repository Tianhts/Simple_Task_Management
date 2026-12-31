import Image from 'next/image';
import { UserRound } from 'lucide-react';

interface GuideAvatarProps {
  size: number;
  alt?: string;
  className?: string;
}

export function GuideAvatar({ size, alt = '', className = 'rounded-xl bg-accent-soft p-0.5' }: GuideAvatarProps) {
  return (
    <Image
      src="/mascot/hola_mascot.gif"
      alt={alt}
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

interface ChatGuideProps {
  isSignedIn: boolean;
  exampleTaskTitle?: string;
}

export function ChatGuide({ isSignedIn, exampleTaskTitle }: ChatGuideProps) {
  return (
    <div className="mb-3 rounded-2xl border border-line bg-surface px-3 pt-3 pb-2.5 shadow-xs">
      <div className="flex items-start gap-3">
        <GuideAvatar size={52} alt="Hola, maskot Moonlay TaskFlow" className="rounded-2xl bg-accent-soft p-1" />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">Halo, saya Hola</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">Tanyakan status, tenggat, atau assignee task di dashboard.</p>
        </div>
      </div>
      <div className="mt-2.5 space-y-2 border-t border-line pt-2.5 text-xs leading-relaxed text-muted">
        <p>
          {isSignedIn
            ? 'Temukan task dengan pencarian dan filter status di dashboard.'
            : 'Anda bisa bertanya sebagai tamu. Masuk dengan akun demo untuk mengelola task.'}
        </p>
        {exampleTaskTitle && (
          <p className="flex items-start gap-2 rounded-xl bg-canvas px-2.5 py-2">
            <UserRound size={14} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block">Contoh judul untuk assignee</span>
              <strong title={exampleTaskTitle} className="line-clamp-2 font-medium wrap-break-word text-ink">{exampleTaskTitle}</strong>
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
