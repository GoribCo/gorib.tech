import type { Localized } from './types'

/** The wanted language if it is there, else English, else whatever exists. Safe in client components. */
export const pickLang = (available: Localized<unknown>, wanted: string): string =>
  wanted in available ? wanted : 'en' in available ? 'en' : Object.keys(available)[0]
