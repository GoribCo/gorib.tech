import type { Metadata } from 'next'
import SearchClient from './SearchClient'
import { markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'

export const metadata: Metadata = markdownPage('search').generateMetadata()

export default function SearchPage() {
  return <SearchClient />
}
