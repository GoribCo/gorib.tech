import { uiText } from '@/lib/content'
import type { CalloutType } from '@/lib/remarkCallouts'

const LOOK: Record<CalloutType, { color: string; icon: string }> = {
  note: { color: 'text-link', icon: 'M12 11v6M12 7.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z' },
  tip: { color: 'text-leaf', icon: 'M9 18h6M10 21h4M8.5 15a6.5 6.5 0 1 1 7 0' },
  important: { color: 'text-plum', icon: 'M4 4h16v13h-9l-4 4v-4H4ZM12 7.5v4M12 14v.01' },
  warning: { color: 'text-gold', icon: 'M12 4 2.5 20h19ZM12 10v4.5M12 17v.01' },
  caution: { color: 'text-thread', icon: 'M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3ZM12 7.5v5M12 16v.01' },
}

/** > [!NOTE] and friends. The label is in the language of the text, like the text itself. */
export default function Callout({ type, lang, children }: { type: CalloutType; lang: string; children: React.ReactNode }) {
  const { color, icon } = LOOK[type]
  return (
    <aside className="callout">
      <p className={`flex items-center gap-2 font-bold ${color}`}>
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={icon} /></svg>
        {uiText(lang, `callout.${type}`)}
      </p>
      {children}
    </aside>
  )
}
