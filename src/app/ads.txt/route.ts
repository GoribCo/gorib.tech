import config from '@/config'

export const dynamic = 'force-static'

/**
 * ads.txt (IAB): names Google as the one seller of this site's ad space. AdSense reads it only at the root of
 * the domain, so it works once the site has its own domain (README → Advertising).
 */
export function GET() {
  const pub = config.ads.client.replace(/^ca-/, '')
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# No ad network sells ads on this site.\n'
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
