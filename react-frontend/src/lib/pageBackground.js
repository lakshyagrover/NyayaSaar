// Shared ivory+grain background with a soft static glow in the site's gold
// and maroon (top-right and bottom-right), used behind every logged-in page
// and the auth panel. The glow is part of the background itself rather than
// separate elements, so nothing can cover or clip it.
const grainSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">' +
  '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="t"/>' +
  '<feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.025 0.025 0.025 0 0"/></filter>' +
  '<rect width="100%" height="100%" filter="url(#n)"/></svg>'

const goldGlow = 'radial-gradient(circle at 100% 0%, rgba(230, 191, 167, 0.55), transparent 45%)'
const maroonGlow = 'radial-gradient(circle at 100% 100%, rgba(148, 52, 78, 0.18), transparent 45%)'

export const pageGrainBackground = {
  backgroundColor: '#fdf9f0',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(grainSvg)}"), ${goldGlow}, ${maroonGlow}`,
  backgroundSize: '300px 300px, 100% 100%, 100% 100%',
  backgroundRepeat: 'repeat, no-repeat, no-repeat',
}
