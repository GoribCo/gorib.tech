/** "IP address" → "ip-address". Terms are the same (English) words in every language, so links work in all of them. */
export const idOf = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
