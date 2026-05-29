/** Human-readable title from Owsso folder names like `260601-HelioApps-CommandPanel`. */
export function parseProjectDisplayName(raw: string): { primary: string; secondary: string } {
  const dated = raw.match(/^(\d{6})-(.+)$/)
  const body = dated ? dated[2] : raw
  const primary = body.replace(/-/g, ' ').trim()
  const secondary = raw === primary ? '' : raw
  return { primary: primary || raw, secondary }
}
