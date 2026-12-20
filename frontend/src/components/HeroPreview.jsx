import EdgeBlurMarqueeHero from "./ui/edge-blur-marquee-hero"

const IMG = "https://framerusercontent.com/images/"
const Q = "?scale-down-to=1024"
const pic = (id, alt) => ({ src: IMG + id + Q, alt })

// One list per row, each row drifting its own way.
const rowImages = [
  [
    pic("9DxzRJHL98Ru0nZ8zbZeLK6dinM.png", "Mountain biker racing down a dusty forest trail"),
    pic("FIwySnT1DKCVw2kuwUIJSLSxh1k.png", "Cyclist speeding through a blurred city street"),
    pic("m1fqbKkmeMCUTqhlgIdGJPSv7w.jpg", "Loaded gravel bike at sunset"),
    pic("HeBduV017Jocnd0lYAS2ZZ3WmNo.jpg", "Man in a white coat on a grassy hill at dusk"),
    pic("yOKcEmsNNdpM3etzXHh7VgrBXM.webp", "Cream retro radio with a copper speaker grille"),
  ],
  [
    pic("f1bj2rjxtwOxXAeYc8bDBxzgLww.jpg", "Man standing in a misty meadow of tall grass"),
    pic("w58wK5SXVLPUYawIHL4sgN1PI.webp", "Rear of a vintage green sports car in soft sunlight"),
    pic("R0QYZgS0diPi4SVOeldPpstDIM.webp", "Figure dissolving into streaks of blue and orange light"),
    pic("cfnT2IkNoBM62R5XMlWoKin0A.png", "Vintage car with tail fins on an open road"),
    pic("a25vuEwK0o7UbP6ExNehX5D3o.jpg", "Black muscle car in an empty car park"),
  ],
  [
    pic("QTf1SjFuEBJuqdC9nPt7GKeOn4c.jpg", "Hooded hiker facing a foggy pine forest"),
    pic("f2Hiv3rPl9FINhAf2tO1Qlb6n4.jpg", "Black sports car driving on a highway"),
    pic("0EH6BsMJwWJo52gJrUr9CXR1eMY.jpg", "Blue, pink and red light gradient"),
    pic("zE5ZDlL9Adr7j8fxYybXVmmkSUE.jpg", "Silver sports car in a dark garage"),
    pic("HKLy8oDLBssZVPQWN6PCuugCjug.jpg", "Colourful soft abstract gradient"),
  ],
]

const settings = {
  rows: 3,
  speed: 36,
  draggable: true,
  hoverPause: false,
  cardWidth: 360,
  cardHeight: 270,
  cardGap: 28,
  rowGap: 28,
  radius: 22,
  sharp: 52,
  curve: 90,
  depth: 70,
  blur: 18,
  stretch: 140,
  smear: 55,
  rainbow: 75,
  wobble: 20,
  backdrop: true,
  backdropOpacity: 92,
  backdropBlur: 10,
  headline: "Motion that melts at the edges",
  subheadline: "Three endless rows of pictures, each drifting its own way. Grab any row and drag it.",
  buttonText: "Start building",
  background: "#FFFFFF",
  headlineColor: "#0E0F12",
  subheadlineColor: "#4A4D55",
  buttonColor: "#0E0F12",
  buttonTextColor: "#FFFFFF",
}

export default function HeroPreview(props) {
  return (
    <div className="ebm-preview">
      <EdgeBlurMarqueeHero rowImages={rowImages} {...settings} {...props} />
    </div>
  )
}
