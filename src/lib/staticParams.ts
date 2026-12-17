/**
 * Static export refuses a dynamic route without any pages (e.g. no collections yet).
 * Then build one placeholder path instead; its page calls notFound(), and nothing links to it.
 */
export const orPlaceholder = <T>(params: T[], placeholder: T): T[] => (params.length ? params : [placeholder])
