import { bundledLanguagesInfo, codeToTokens, createCssVariablesTheme, type BundledLanguage } from 'shiki'

// Runs at build time only. The theme's "colours" are variable names, which become the tok-* classes in globals.css,
// so one HTML works for light and dark.
const theme = createCssVariablesTheme({ name: 'site', variablePrefix: '--', variableDefaults: {}, fontStyle: false })

const info = (lang: string) => bundledLanguagesInfo.find(l => l.id === lang || l.aliases?.includes(lang))

/** "js" → "JavaScript"; unknown names are shown as written. */
export const codeLabel = (lang: string) => (['', 'text', 'txt', 'plain'].includes(lang) ? '' : info(lang)?.name ?? lang)

export interface Token { text: string; kind: string }

/** Code → lines of tokens. `kind` is '' for normal text. Unknown languages come back unhighlighted. */
export async function highlight(code: string, lang: string): Promise<Token[][]> {
  if (!info(lang)) return code.split('\n').map(text => [{ text, kind: '' }])
  const { tokens } = await codeToTokens(code, { lang: lang as BundledLanguage, theme })
  return tokens.map(line => line.reduce<Token[]>((out, t) => {
    const kind = t.color?.match(/--token-([\w-]+)/)?.[1] ?? ''
    const last = out.at(-1)
    if (last && (last.kind === kind || !t.content.trim())) last.text += t.content
    else out.push({ text: t.content, kind })
    return out
  }, []))
}
