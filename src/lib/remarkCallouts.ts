import type { Blockquote, Root, RootContent } from 'mdast'
import { visit } from 'unist-util-visit'

export const CALLOUTS = ['note', 'tip', 'important', 'warning', 'caution'] as const
export type CalloutType = (typeof CALLOUTS)[number]

const MARKER = new RegExp(`^\\[!(${CALLOUTS.join('|')})\\][ \\t]*(\\n|$)`, 'i')

const QUESTION = /^\[!QUESTION\][ \t]+/i

/**
 * `> [!QUESTION] The question?`, then
 * - a task list and a reason: multiple choice, <quiz-question>, with `data-right` on the option marked [x];
 * - only text: <details>, with the question as its <summary>.
 */
function question(quote: Blockquote) {
  const [first, list] = quote.children
  const text = first?.type === 'paragraph' ? first.children[0] : undefined
  if (first?.type !== 'paragraph' || text?.type !== 'text' || !QUESTION.test(text.value) || !list) return false
  text.value = text.value.replace(QUESTION, '')
  if (list.type === 'list' && list.children.every(o => typeof o.checked === 'boolean')) {
    for (const option of list.children) {
      if (option.checked) option.data = { hProperties: { dataRight: '' } }
      option.checked = null // no checkbox
    }
    quote.data = { hName: 'quiz-question' }
  } else {
    first.data = { hName: 'summary' }
    quote.data = { hName: 'details' }
  }
  return true
}

/** Multiple-choice questions that follow each other become one <quiz-set>, which counts the right answers. */
function groupQuestions(tree: Root) {
  const out: RootContent[] = []
  let set: RootContent[] | null = null
  for (const node of tree.children) {
    if (node.data && 'hName' in node.data && node.data.hName === 'quiz-question') {
      if (!set) out.push({ type: 'blockquote', data: { hName: 'quiz-set' }, children: (set = []) } as RootContent)
      set.push(node)
    } else { set = null; out.push(node) }
  }
  tree.children = out
}

/** GitHub callouts: a quote that starts with `[!NOTE]` becomes <aside data-callout="note">. */
export default function remarkCallouts() {
  return (tree: Root) => {
    visit(tree, 'blockquote', callout)
    groupQuestions(tree)
  }
}

function callout(quote: Blockquote) {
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
}
