import courthouseBg from '../../assets/courthouse-bg.jpg'
import ivoryStillLife from '../../assets/ivory-legal-stilllife.jpg'

// A warm ivory backdrop for the empty side of the login form: a soft,
// photographic still life (scales of justice, law books, a pen) anchored to
// the bottom-right, faded into a plain ivory base toward the centre/left
// where the form sits, plus faint corner leaf doodles, a faint shield
// watermark, and a very light paper grain.
const grainSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">' +
  '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="t"/>' +
  '<feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.025 0.025 0.025 0 0"/></filter>' +
  '<rect width="100%" height="100%" filter="url(#n)"/></svg>'

const panelBaseBackground = {
  backgroundColor: '#fdf9f0',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(grainSvg)}")`,
  backgroundSize: '300px 300px',
  backgroundRepeat: 'repeat',
}

// The photo is its own layer (not a CSS background) so a mask can fade it
// left-to-right independently of the grain/colour underneath it -- this is
// what keeps the top edge seamless (no hard divider line) and lets the
// scales side read a little stronger than the books side.
const stillLifeMaskGradient =
  'linear-gradient(to right,' +
  ' rgba(0,0,0,0) 0%,' +
  ' rgba(0,0,0,0.12) 10%,' +
  ' rgba(0,0,0,0.35) 22%,' +
  ' rgba(0,0,0,0.55) 33%,' +
  ' rgba(0,0,0,0.60) 45%,' +
  ' rgba(0,0,0,0.62) 60%,' +
  ' rgba(0,0,0,0.60) 100%)'

const stillLifeStyle = {
  position: 'absolute',
  top: 0,
  right: 0,
  height: '100%',
  width: 'auto',
  maxWidth: 'none',
  WebkitMaskImage: stillLifeMaskGradient,
  maskImage: stillLifeMaskGradient,
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
}

function LeafDoodle(props) {
  return (
    <svg viewBox="0 0 150 200" fill="none" stroke="#a67c52" strokeWidth="1.4" {...props}>
      <path d="M15 190 C 35 150, 55 130, 75 95 C 95 65, 105 45, 115 15" />
      <path d="M40 158 C 30 148, 26 134, 36 124" />
      <path d="M40 158 C 50 152, 57 142, 53 130" />
      <path d="M62 118 C 53 110, 49 97, 58 88" />
      <path d="M62 118 C 72 113, 78 101, 71 90" />
      <path d="M84 78 C 75 72, 71 60, 80 51" />
      <path d="M84 78 C 94 73, 100 62, 92 53" />
      <path d="M103 42 C 96 37, 93 28, 100 21" />
      <path d="M103 42 C 110 39, 115 30, 108 23" />
    </svg>
  )
}

function ShieldEmblem(props) {
  return (
    <svg viewBox="0 0 140 160" fill="none" stroke="#a67c52" strokeWidth="1.6" {...props}>
      <path d="M70 8 L130 28 L130 85 C130 120 104 145 70 152 C36 145 10 120 10 85 L10 28 Z" />
      <polygon points="45,70 70,50 95,70" />
      <line x1="40" y1="70" x2="100" y2="70" />
      <line x1="50" y1="75" x2="50" y2="115" />
      <line x1="70" y1="75" x2="70" y2="115" />
      <line x1="90" y1="75" x2="90" y2="115" />
      <line x1="38" y1="118" x2="102" y2="118" />
    </svg>
  )
}

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-court-cream">
      <div className="relative overflow-hidden bg-court-navy text-white p-8 lg:p-12 flex flex-col justify-between gap-10">
        <img
          src={courthouseBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-50 grayscale"
          style={{ objectPosition: '48% center' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-court-navy/95 via-court-navy/55 to-court-navy/95" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-court-gold/15 border border-court-gold/40 flex items-center justify-center text-court-gold font-serif font-bold text-xl">
            N
          </div>
          <span className="font-serif text-2xl font-bold text-court-gold">NyayaSaar</span>
        </div>

        <div className="relative z-10">
          <h1 className="text-3xl lg:text-4xl font-semibold leading-tight max-w-md">
            Lengthy judgments, <span className="text-court-gold">made clear.</span>
          </h1>
          <p className="text-sm text-white/60 mt-4 max-w-sm leading-relaxed">
            Upload a judgment PDF and get a structured summary, citations, similar cases and
            your hearing dates in one place.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/40">AI Court Judgment Summarizer for District Courts</p>
      </div>

      <div className="relative overflow-hidden flex items-center justify-center p-6 lg:p-12" style={panelBaseBackground}>
        <img
          src={ivoryStillLife}
          alt=""
          aria-hidden="true"
          style={stillLifeStyle}
        />
        <LeafDoodle
          className="absolute opacity-[0.06] pointer-events-none select-none"
          style={{ top: '4%', left: '3%', width: 150, height: 200 }}
        />
        <LeafDoodle
          className="absolute opacity-[0.06] pointer-events-none select-none"
          style={{ bottom: '3%', left: '2%', width: 170, height: 226 }}
        />
        <ShieldEmblem
          className="absolute opacity-5 pointer-events-none select-none"
          style={{ top: '5%', right: '6%', width: 130, height: 148 }}
        />
        <div className="relative z-10 w-full max-w-sm">{children}</div>
      </div>
    </div>
  )
}
