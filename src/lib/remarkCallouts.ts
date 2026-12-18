import type { Blockquote, Root } from 'mdast'
import { visit } from 'unist-util-visit'

export const CALLOUTS = ['note', 'tip', 'important', 'warning', 'caution'] as const
export type CalloutType = (typeof CALLOUTS)[number]

const MARKER = new RegExp(`^\\[!(${CALLOUTS.join('|')})\\][ \\t]*(\\n|$)`, 'i')

const QUESTION = /^\[!QUESTION\][ \t]+/i

/** `> [!QUESTION] The question?`, then the answer in the paragraphs below: <details>, with the question as its <summary>. */
function question(quote: Blockquote) {
  const first = quote.children[0]
  const text = first?.type === 'paragraph' ? first.children[0] : undefined
  if (first?.type !== 'paragraph' || text?.type !== 'text' || !QUESTION.test(text.value) || quote.children.length < 2) return false
  text.value = text.value.replace(QUESTION, '')
  first.data = { hName: 'summary' }
  quote.data = { hName: 'details' }
  return true
}

/** GitHub callouts: a quote that starts with `[!NOTE]` becomes <aside data-callout="note">. */
export default function remarkCallouts() {
  return (tree: Root) => visit(tree, 'blockquote', (quote: Blockquote) => {
    if (question(quote)) return
    const first = quote.children[0]
    if (first?.type !== 'paragraph') return
    const text = first.children[0]
    const match = text?.type === 'text' ? text.value.match(MARKER) : null
    if (!match || text.type !== 'text') return
    text.value = text.value.slice(match[0].length)
    if (!text.value) first.children.shift()
    if (first.children[0]?.type === 'break') first.children.shift()
    if (!first.children.length) quote.children.shift()
    quote.data = { hName: 'aside', hProperties: { dataCallout: match[1].toLowerCase() } }
  })
}
