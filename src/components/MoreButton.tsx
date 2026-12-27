'use client'

import { useI18n } from './I18n'

/** Below a list: "Show more", or what happens while the other posts load, or "Try again". */
export default function MoreButton({ waiting, failed, onMore, onRetry }: { waiting: boolean; failed: boolean; onMore: () => void; onRetry: () => void }) {
  const { t } = useI18n()
  return <>
    {waiting && failed && <p role="status" className="mt-6">{t('feed.failed')}</p>}
    <button type="button" disabled={waiting && !failed} onClick={waiting ? onRetry : onMore}
      className="mt-6 min-h-10 w-full rounded-md border border-line px-3 py-1.5 font-bold transition-colors hover:border-link">
      {t(!waiting ? 'feed.more' : failed ? 'feed.retry' : 'feed.loading')}
    </button>
  </>
}
