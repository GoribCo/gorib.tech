import config from '@/config'

/** Ads are on when the AdSense publisher id is set. The site's own ad spaces also need a slot id. */
export const adsOn = Boolean(config.ads.client)
export const adSpacesOn = adsOn && Boolean(config.ads.slot)

/**
 * Text pages can say different things with ads on and off:
 * `<!-- if ads -->…<!-- end -->` shows only with ads on, `<!-- if no ads -->…<!-- end -->` only with ads off.
 */
export const adBlocks = (text: string) =>
  text.replace(/<!-- if (no )?ads -->\n?([\s\S]*?)<!-- end -->\n?/g, (_, no, inner: string) => (Boolean(no) !== adsOn ? inner : ''))
