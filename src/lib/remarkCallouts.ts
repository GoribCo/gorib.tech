import type { Blockquote, Root } from 'mdast'
import { visit } from 'unist-util-visit'

export const CALLOUTS = ['note', 'tip', 'important', 'warning', 'caution'] as const
export type CalloutType = (typeof CALLOUTS)[number]

const MARKER = new RegExp(`^\\[!(${CALLOUTS.join('|')})\\][ \\t]*(\\n|$)`, 'i')

/** GitHub callouts: a quote that starts with `[!NOTE]` becomes <aside data-callout="note">. */
export default function remarkCallouts() {
  return (tree: Root) => visit(tree, 'blockquote', (quote: Blockquote) => {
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
