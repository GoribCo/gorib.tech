import { Children, isValidElement } from 'react'
import Link from 'next/link'
import type { Element, Root, RootContent } from 'hast'
import { visit } from 'unist-util-visit'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import { linkExists, uiText } from '@/lib/content'
import { asset, mediaPath } from '@/lib/url'
import remarkCallouts, { type CalloutType } from '@/lib/remarkCallouts'
import Callout from './Callout'
import CodeBlock from './CodeBlock'
import Mermaid from './Mermaid'
import Ad from './Ad'
import Quiz, { type Question } from './Quiz'
import { adSpacesOn } from '@/lib/ads'
import type { Sponsor } from '@/lib/sponsors'

export interface Heading { id: string; text: string; level: 2 | 3 }

const textOf = (n: RootContent): string => ('value' in n ? n.value : 'children' in n ? n.children.map(textOf).join('') : '')
const hasLink = (n: Element): boolean => n.children.some(c => c.type === 'element' && (c.tagName === 'a' || hasLink(c)))

type El = React.ReactElement<{ children?: React.ReactNode; 'data-right'?: string }>
const elements = (children: React.ReactNode) => Children.toArray(children).filter(c => isValidElement(c)) as El[]

/** <quiz-set> from lib/remarkCallouts.ts → Quiz. In each question: the question, the options, then the reason. */
function QuizSet({ children, lang }: { children?: React.ReactNode; lang: string }) {
  const questions = elements(children).map((q): Question => {
    const [question, options, ...why] = elements(q.props.children)
    return { question: question.props.children, options: elements(options.props.children).map(o => ({ right: 'data-right' in o.props, text: o.props.children })), why }
  })
  const label = (k: string) => uiText(lang, `quiz.${k}`)
  return <Quiz lang={lang} questions={questions} labels={{ right: label('right'), wrong: label('wrong'), rightAnswer: label('rightAnswer'), yourAnswer: label('yourAnswer'), question: label('question'), score: label('score'), next: label('next'), again: label('again') }} />
}

const components = (lang: string, sponsor?: Sponsor | null, dir = ''): Components => ({
  // Not HTML tags, so the Components type does not know them
  ...{ 'quiz-set': ({ children }: { children?: React.ReactNode }) => <QuizSet lang={lang}>{children}</QuizSet> },
  // links and images inside the site get the base path; a bare file name is a picture beside the text
  a: ({ node: _, href = '', children, ...rest }) =>
    // A post or roadmap that is not published yet: only its name, which becomes a link when the post appears
    !linkExists(href) ? <>{children}</> : href.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href} {...rest}>{children}</a>,
  img: ({ node: _, src, alt = '', ...rest }) => <img src={asset(mediaPath(dir, String(src ?? '')))} alt={alt} loading="lazy" {...rest} />,
  table: ({ children }) => <div className="wide overflow-x-auto" tabIndex={0}><table>{children}</table></div>,
  aside: ({ node, children }) => node?.properties.dataAd !== undefined
    ? <Ad sponsor={sponsor} lang={lang} className="my-8" />
    : <Callout type={node?.properties.dataCallout as CalloutType} lang={lang}>{children}</Callout>,
  // > [!QUESTION] without options: the answer opens on a tap
  details: ({ children }) => <details className="question accordion group">{children}</details>,
  summary: ({ children }) => (
    <summary>
      <span className="flex-1">{children}</span>
      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="mt-1 shrink-0 text-dim transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
    </summary>
  ),
  pre: ({ node }) => {
    const code = node?.children[0] as Element
    const source = textOf(code).replace(/\n$/, '')
    const name = [code.properties.className].flat().map(String).find(c => c.startsWith('language-'))?.slice(9) ?? ''
    // ```js title="app.js"
    const title = (code.data as { meta?: string } | undefined)?.meta?.match(/title="([^"]+)"/)?.[1]
    return name === 'mermaid' ? <Mermaid source={source} title={title} /> : <CodeBlock code={source} lang={name.toLowerCase()} title={title} />
  },
})

const render = (text: string, lang: string, rehypePlugins: React.ComponentProps<typeof ReactMarkdown>['rehypePlugins'] = [], sponsor?: Sponsor | null, dir?: string) =>
  // Called as a function (it has no hooks), so that the plugins have run when it returns
  ReactMarkdown({
    children: text,
    remarkPlugins: [remarkGfm, remarkCallouts],
    remarkRehypeOptions: { footnoteLabel: uiText(lang, 'post.footnotes'), footnoteBackLabel: uiText(lang, 'post.footnoteBack') },
    rehypePlugins,
    components: components(lang, sponsor, dir),
  })

/** Markdown of a text page. Wrap it in `.prose`. */
export default function Markdown({ children, lang }: { children: string; lang: string }) {
  return render(children, lang)
}

/** Markdown of a post: headings get ids and link to themselves, and come back as a list for the table of contents.
    `sponsor`: the site's own ad for the space after the introduction, if there is one.
    `dir`: the post's folder in contents/, where its pictures are. */
export function renderPost(text: string, lang: string, sponsor: Sponsor | null, dir: string): { body: React.ReactNode; headings: Heading[] } {
  const headings: Heading[] = []
  const collect = () => (tree: Root) => visit(tree, 'element', el => {
    const id = String(el.properties.id ?? '')
    if (!/^h[23]$/.test(el.tagName) || !id || id === 'footnote-label') return
    headings.push({ id, text: textOf(el), level: Number(el.tagName[1]) as 2 | 3 })
    if (!hasLink(el)) el.children = [{ type: 'element', tagName: 'a', properties: { href: `#${id}`, className: ['anchor'] }, children: el.children }]
  })
  // An ad space between the introduction and the first section, when there is an introduction (and an ad to show)
  const adAfterIntro = () => (tree: Root) => {
    const first = tree.children.findIndex(n => n.type === 'element' && n.tagName === 'h2')
    if (first > 0) tree.children.splice(first, 0, { type: 'element', tagName: 'aside', properties: { dataAd: '' }, children: [] })
  }
  return { body: render(text, lang, [rehypeSlug, collect, ...(sponsor || adSpacesOn ? [adAfterIntro] : [])], sponsor, dir), headings }
}
