import config from '@/config'

/** Ads are on when the AdSense publisher id is set. The site's own ad spaces also need a slot id. */
export const adsOn = Boolean(config.ads.client)
export const adSpacesOn = adsOn && Boolean(config.ads.slot)

/**
 * Text pages can say different things with each kind of ad. `<!-- if google ads -->…<!-- end -->` shows with AdSense on,
 * `<!-- if own ads -->…<!-- end -->` when the site has ads of its own, `<!-- if no ads -->…<!-- end -->` with neither.
 */
export const adBlocks = (text: string, own: boolean) =>
  text.replace(/<!-- if (google|own|no) ads -->\n?([\s\S]*?)<!-- end -->\n?/g, (_, kind: string, inner: string) =>
    ({ google: adsOn, own, no: !adsOn && !own })[kind] ? inner : '')
