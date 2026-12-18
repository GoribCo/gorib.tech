import config from '@/config'

/** A picture in contents/{dir}/, named in the text there by its file name only → its site path. Other paths and URLs unchanged. */
export const mediaPath = (dir: string, p: string) => (p && !/[/:]/.test(p) ? `/media/${dir}/${p}` : p)

/** Site path → URL that works with basePath; external URLs unchanged. */
export const asset = (p: string) => (p.startsWith('/') ? config.url.basePath + p : p)

/** Site path → absolute URL (for JSON-LD, llms.txt). */
export const absUrl = (p: string) => config.url.site + p

/** Image/file path → absolute URL (external URLs unchanged). */
export const absAsset = (p: string) => (p.startsWith('/') ? absUrl(p) : p)
