import { useMemo } from "react";
import { LiquidGlassMobiusCarousel } from "./ui/liquid-glass-mobius-carousel";

const settings = {
  firstDeckTitle: "Fold studies",
  secondDeckTitle: "Silver facades",
  tourDuration: 19,
};

const galleries = [
  {
    label: "Fold studies",
    images: [
      {
        src: "/images/mobius/1.webp",
        title: "Violet return",
        credit: "Original generated artwork",
        alt: "A violet and silver titanium ribbon twists into a continuous loop against an aubergine background.",
      },
      {
        src: "/images/mobius/2.webp",
        title: "Magenta seam",
        alt: "A brilliant pink fold turns into a shadow between sheets of violet.",
        credit: "Milad Fakurian",
        creditUrl: "https://unsplash.com/photos/u8Jn2rzYIps",
      },
      {
        src: "/images/mobius/3.webp",
        title: "Blue bevel",
        alt: "Stacked diagonal planes catch narrow bands of blue and purple light.",
        credit: "Martin Martz",
        creditUrl: "https://unsplash.com/photos/RhF4D_sw6gk",
      },
      {
        src: "/images/mobius/4.webp",
        title: "Vermilion loop",
        alt: "A teal ribbon doubles back around a glowing vermilion opening.",
        credit: "Martin Martz",
        creditUrl: "https://unsplash.com/photos/h4qed_IO9d0",
      },
      {
        src: "/images/mobius/5.webp",
        title: "Mercury",
        alt: "A polished floating droplet reflects the horizon above low dark waves.",
        credit: "Shubham Dhage",
        creditUrl: "https://unsplash.com/photos/itmzGg5AgsI",
      },
      {
        src: "/images/mobius/6.webp",
        title: "Indigo fold",
        alt: "An indigo band curves through a deep purple field into shadow.",
        credit: "Martin Martz",
        creditUrl: "https://unsplash.com/photos/X5fEKadz0Xc",
      },
    ],
  },
  {
    label: "Silver facades",
    images: [
      {
        src: "/images/mobius/7.webp",
        title: "The silver ridge",
        alt: "Overlapping pale silver walls rise at sharp angles into a blue sky.",
        credit: "Anatolii Nesterov",
        creditUrl: "https://unsplash.com/photos/X4K1DvQlgPQ",
      },
      {
        src: "/images/mobius/8.webp",
        title: "Shadow fins",
        alt: "A row of tapered architectural fins casts alternating black and white shadows.",
        credit: "CHRSNDRSN",
        creditUrl: "https://unsplash.com/photos/GzvP-5L2M4A",
      },
      {
        src: "/images/mobius/9.webp",
        title: "Glass lattice",
        alt: "Projecting glass windows catch the light in a repeating square grid.",
        credit: "Joel Filipe",
        creditUrl: "https://unsplash.com/photos/ZMRMFULofus",
      },
      {
        src: "/images/mobius/10.webp",
        title: "Diagonal cut",
        alt: "Black and silver cladding meet in a sharp triangle across a facade.",
        credit: "Lou Brassard",
        creditUrl: "https://unsplash.com/photos/vuNTWzg4zdo",
      },
    ],
  },
];

export default function LiquidGlassMobiusDemo(props) {
  const { firstDeckTitle, secondDeckTitle, tourDuration } = { ...settings, ...props };
  const decks = useMemo(() => [
    { ...galleries[0], label: firstDeckTitle },
    { ...galleries[1], label: secondDeckTitle },
  ], [firstDeckTitle, secondDeckTitle]);
  return <LiquidGlassMobiusCarousel galleries={decks} duration={Math.max(1, tourDuration)}
    style={{ width: "100vw", maxWidth: "100%", height: "max(320px, 100svh)" }} />;
}
