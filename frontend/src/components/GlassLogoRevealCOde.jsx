import { GlassIconReveal } from './GlassLogoReveal';
import cOdeIcon from '../assets/c-ode-icon.svg?raw';

/**
 * C-ODE variant of the original 21st.dev glass reveal.
 * Reuses the unchanged GlassLogoReveal engine/shaders and the original light
 * preset's motion timing + refraction parameters. Only swaps in the supplied
 * C-ODE yellow symbol, the #061B24 backdrop and the #F4E542 logo colour, and
 * raises `halo` so the glass glow adapts subtly to the dark backdrop (the
 * shader derives its dark-scene lighting automatically from the background).
 * The logo stays centered (logoOffset default [0, 0]).
 */
function GlassRevealCOde({ tuning, ...props }) {
  return (
    <GlassIconReveal
      logo={cOdeIcon}
      label="C-ODE"
      look="light"
      background="#061B24"
      logoColor="#F4E542"
      logoScale={0.6}
      finalScale={0.8}
      {...props}
      tuning={{
        startZoom: 2.3,
        halo: 1,
        ...tuning,
      }}
    />
  );
}

export { GlassRevealCOde };
export default GlassRevealCOde;
