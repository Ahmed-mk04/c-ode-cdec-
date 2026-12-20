import { LiquidGlassMobiusCarousel } from "./ui/liquid-glass-mobius-carousel";
import logo from "../assets/logos/c-ode-full-logo.svg";
import { investigationCards } from "./investigationCards";
import "./InvestigationDeck.css";

const galleries = [{
  label: "THE INVESTIGATION DECK",
  cover: "/images/deck/deck-back.webp",
  logo,
  images: investigationCards.map(({ file, title, questions }) => ({
    src: `/images/deck/${file}.webp`, title, alt: title, questions,
  })),
}];

export default function InvestigationDeck({ embedded = false }) {
  return (
    <LiquidGlassMobiusCarousel
      galleries={galleries}
      className="investigation-deck"
      portrait
      embedded={embedded}
      duration={19}
      style={{ height: embedded ? "100dvh" : "100svh" }}
    />
  );
}
