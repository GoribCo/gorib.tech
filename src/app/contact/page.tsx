import { notFound } from 'next/navigation'
import { markdownPage } from '@/components/MarkdownPage'
import ContactInfo, { hasContact } from '@/components/ContactInfo'

export const dynamic = 'force-static'
const { Page, generateMetadata } = markdownPage('contact', ContactInfo)
export { generateMetadata }
export default function ContactPage() {
  if (!hasContact) notFound()
  return <Page />
}
