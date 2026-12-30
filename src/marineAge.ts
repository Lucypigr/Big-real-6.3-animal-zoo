import { isCetacean } from "./cetaceans.ts";
import { isMosasaur } from "./mosasaurs.ts";
import { isPlesiosaur } from "./plesiosaurs.ts";
import { marineModels, type AirBreather } from "./ichthyosaurs.ts";

// Artistic age cues, not a reconstruction of fossil colours. GLB U follows
// the spine, V wraps from belly to back and down the opposite flank.
export function marineAge(name: AirBreather) {
  const dolphin = isCetacean(name), neck = isPlesiosaur(name), lizard = isMosasaur(name);
  const cue = dolphin ? "肩背浮現冷灰細斑" : neck ? "頸側浮現層疊暗帶（推想）"
    : lizard ? "脊背浮現深色斑鞍（推想）" : "背側浮現波狀斑列（推想）";
  const phase = marineModels[name].length * 5;
  const center = dolphin ? .32 : neck ? .28 : lizard ? .52 : .44;
  const width = dolphin ? .17 : neck ? .18 : lizard ? .31 : .23;
  function apply(u: number,v: number,rgb: number[]) {
    const along = (u-.003)/.95;
    const side = Math.abs(v-.5);
    const extent = 1-((along-center)/width)**2;
    if (extent<=0 || side>=.285) return;
    const band = Math.min(1,(.285-side)*14) * extent;
    const ripple = Math.sin(phase+along*87+Math.sin(side*37)*1.6);
    const grain = Math.cos(side*93+along*46+phase);
    const pigment = dolphin ? .22+.54*Math.max(0,ripple*grain)
      : neck ? .18+.51*Math.max(0,ripple)
      : lizard ? .12+.57*Math.max(0,Math.sin(phase+along*51+side*12))
      : .16+.46*Math.max(0,ripple+.22*grain);
    const amount = band*pigment;
    // Preserve texture detail on the near mesh and baked colours at distance.
    rgb[0]*=1-amount;
    rgb[1]*=1-amount*(dolphin?.65:.91);
    rgb[2]*=1-amount*(dolphin?.32:.76);
  }
  return {cue,apply};
}
