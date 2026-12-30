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

import { reefModels, type Benthos } from "./catsharks.ts";
import { isSkate } from "./skates.ts";

// Skate V is lateral disc distance, unlike the wrapped shark trunk.
// The pale underside of the disc uses the protected neutral swatch.
export function reefAge(name: Benthos) {
  const disc=isSkate(name);
  const cue=disc?"胸鰭背面浮現弧形斑列":"肩背至體側浮現細碎暗斑";
  const phase=reefModels[name].length*8;
  function apply(u:number,v:number,rgb:number[]) {
    const s=(u-.003)/.95, side=Math.abs(v-.5);
    if(disc ? s<.09||s>.52||side<.07 : s<.22||s>.69||side>.24)return;
    const curve=disc ? Math.hypot((s-.26)*3.8,side*2.6) : (s-.23)*2.3;
    const fade=disc ? Math.min(1,(side-.07)*12)*Math.max(0,1-((curve-.69)/.48)**2)
      : Math.min(1,(.24-side)*15)*Math.max(0,1-((s-.455)/.235)**2);
    const ripple=Math.cos(curve*(disc?26:42)+phase+Math.sin(side*39)*.8);
    const dapple=Math.sin(53*s+side*72+phase);
    const strength=fade*(.15+.51*Math.max(0,ripple)*(.68+.32*dapple));
    rgb[0]*=1-strength*(disc?.73:1);
    rgb[1]*=1-strength*.9;
    rgb[2]*=1-strength*(disc?1:.68);
  }
  return {cue,apply};
}
