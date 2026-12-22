import { Fingerprint } from 'lucide-react';

const PINS = [
  [72, 146], [310, 102], [182, 330], [104, 545], [365, 482], [452, 196], [260, 676], [532, 650],
  [1240, 118], [1498, 212], [1312, 342], [1526, 510], [1152, 548], [1396, 678], [1098, 250], [1560, 742],
];

// Coordinates use a 1600x900 stage; the board strings are separate SVG elements
// so they can breathe independently of the photographic background layers.
const STRINGS = [
  'M72 146L310 102L182 330L72 146',
  'M72 146L104 545L260 676L365 482L182 330',
  'M310 102L452 196L365 482L532 650L260 676',
  'M452 196L532 650',
  'M104 545L182 330',
  'M1240 118L1498 212L1312 342L1240 118',
  'M1240 118L1098 250L1312 342L1152 548L1396 678L1526 510L1312 342',
  'M1498 212L1526 510L1560 742L1396 678',
  'M1152 548L1098 250',
  'M365 482L1098 250',
  'M532 650L1152 548',
  'M452 196L1240 118',
];

const DUST = Array.from({ length: 28 }, (_, index) => ({
  x: (index * 37 + 11) % 100,
  y: (index * 53 + 7) % 100,
  size: 1.4 + ((index * 7) % 5) * 0.55,
  duration: 13 + ((index * 5) % 13),
  delay: -((index * 3.1) % 15),
  drift: (index % 2 ? 1 : -1) * (8 + ((index * 5) % 22)),
}));

function TapeGroup() {
  return (
    <div className="codelogin-tape__group">
      {[0, 1, 2, 3].map((item) => (
        <span key={item}>CRIME SCENE <i>◆</i> CLASSIFIED <i>◆</i> AUTHORIZED ACCESS ONLY <i>◆</i></span>
      ))}
    </div>
  );
}

export default function InvestigationBackground() {
  return (
    <div className="codelogin-bg" aria-hidden="true">
      <div className="codelogin-bg__camera">
        <div className="codelogin-bg__base" />
        <div className="codelogin-bg__room" />
        <div className="codelogin-bg__board" />
      </div>

      <div className="codelogin-bg__grade" />
      <div className="codelogin-bg__grid" />

      <div className="codelogin-bg__evidence">
        <div className="codelogin-doc codelogin-doc--case">
          <span className="codelogin-doc__kicker">C-ODE // CASE FILE</span>
          <strong className="codelogin-doc__title">47-A</strong>
          <span className="codelogin-doc__lines" />
          <span className="codelogin-doc__stamp">CONFIDENTIAL</span>
        </div>

        <div className="codelogin-doc codelogin-doc--witness">
          <span className="codelogin-doc__kicker">WITNESS STATEMENT</span>
          <strong className="codelogin-doc__title">NORTH DOCKS // 02:17</strong>
          <span className="codelogin-doc__lines" />
          <span className="codelogin-doc__stamp">RESTRICTED</span>
        </div>

        <div className="codelogin-doc codelogin-doc--suspect">
          <span className="codelogin-doc__kicker">SUSPECT LOG // ACTIVE</span>
          <span className="codelogin-doc__mugshots">
            <i /><i /><i />
          </span>
          <span className="codelogin-doc__lines codelogin-doc__lines--short" />
          <span className="codelogin-doc__stamp">CLASSIFIED</span>
        </div>

        <div className="codelogin-doc codelogin-doc--evidence">
          <span className="codelogin-doc__kicker">EVIDENCE RECEIPT // 0058</span>
          <span className="codelogin-doc__lines" />
          <span className="codelogin-doc__barcode" />
          <span className="codelogin-doc__stamp">SEALED</span>
        </div>

        <svg className="codelogin-bg__strings" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
          <g className="codelogin-string codelogin-string--soft">
            {STRINGS.map((d) => <path key={`soft-${d}`} d={d} />)}
          </g>
          <g className="codelogin-string">
            {STRINGS.map((d) => <path key={`main-${d}`} d={d} />)}
          </g>
          <g className="codelogin-pins">
            {PINS.map(([x, y], index) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
                <circle className="codelogin-pin__halo" r="11" style={{ animationDelay: `${(index % 6) * -0.9}s` }} />
                <circle className="codelogin-pin__head" r="5.2" />
                <circle className="codelogin-pin__shine" cx="-1.5" cy="-1.5" r="1.5" />
              </g>
            ))}
          </g>
        </svg>

        <div className="codelogin-fp codelogin-fp--a">
          <Fingerprint strokeWidth={1.15} />
        </div>
        <div className="codelogin-fp codelogin-fp--b">
          <Fingerprint strokeWidth={1.2} />
        </div>
      </div>

      <div className="codelogin-bg__red" />
      <div className="codelogin-bg__vignette" />

      <div className="codelogin-tape codelogin-tape--a">
        <div className="codelogin-tape__track">
          <TapeGroup />
          <TapeGroup />
        </div>
      </div>
      <div className="codelogin-tape codelogin-tape--b">
        <div className="codelogin-tape__track">
          <TapeGroup />
          <TapeGroup />
        </div>
      </div>

      <div className="codelogin-bg__scan" />
      <div className="codelogin-bg__scan codelogin-bg__scan--warm" />

      <div className="codelogin-bg__dust">
        {DUST.map((particle, index) => (
          <i
            key={index}
            style={{
              '--x': particle.x,
              '--y': particle.y,
              '--s': particle.size,
              '--dur': `${particle.duration}s`,
              '--delay': `${particle.delay}s`,
              '--drift': particle.drift,
            }}
          />
        ))}
      </div>

      <div className="codelogin-bg__grain" />
    </div>
  );
}
