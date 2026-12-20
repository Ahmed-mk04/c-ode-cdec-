import EdgeBlurMarqueeHero from "./ui/edge-blur-marquee-hero"
import logo from "../assets/logos/c-ode-full-logo.svg"
import "./COdeHero.css"

const codeRows = [
  [
    { src: "/images/hero/evidence-board.webp", alt: "Investigation evidence board" },
    { src: "/images/hero/mystery-alley.webp", alt: "Dark alley" },
  ],
  [
    { src: "/images/hero/fingerprint.webp", alt: "Fingerprint evidence" },
    { src: "/images/hero/encrypted-code.webp", alt: "Encrypted code" },
  ],
  [
    { src: "/images/hero/crime-scene.webp", alt: "Crime scene" },
    { src: "/images/hero/case-files.webp", alt: "Investigation case files" },
  ],
]

const codeSettings = {
  className: "code-hero",
  rowImages: codeRows,
  speed: 21.6,
  rainbow: 0,
  depth: 56,
  stretch: 112,
  smear: 44,
  wobble: 16,
  beforeHeadline: <img className="code-hero-logo" src={logo} alt="C-ODE" draggable={false} />,
  headline: "Every Clue Matters. Every Line Counts.",
  headlineContent: <>Every Clue Matters. <span>Every Line Counts.</span></>,
  subheadline: "Decode the clues. Solve the cases. Outthink your rivals.",
  buttonText: "Enter the Investigation",
  background: "#061B24",
  backdropColor: "#142D3A",
  headlineColor: "#F5F5F5",
  subheadlineColor: "#C5D0D6",
  buttonColor: "#F4E542",
  buttonTextColor: "#061B24",
  style: { "--ring": "#F4E542" },
}

export default function COdeHero(props) {
  return <EdgeBlurMarqueeHero {...codeSettings} {...props} />
}
