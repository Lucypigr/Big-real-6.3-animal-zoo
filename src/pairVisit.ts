import { growth } from "./growth.ts";
import { mammalCare } from "./nursing.ts";
import { requestBlock } from "./vet.ts";
import type { World } from "./world.ts";

export function pairVisit(w: World, childId: number) {
  const child=w.animals.find(a=>a.id===childId);
  const dam=w.animals.find(a=>a.id===child?.parents?.dam);
  if(!child || !dam || !mammalCare(child.species) || dam.species!==child.species ||
      growth(child,w.time).stage!=="幼年")return "母幼已不在同園或幼體已長大";
  const vet=w.vet;
  if(!vet)return "請先從「幼體巡診」聘請獸醫";
  // Validate both before appending. Never cancel an earlier individual booking
  // or pull a clinician away from an exam when the second route is blocked.
  const pending:number[]=[];
  for(const a of [child,dam]){
    if(vet.target===a.id || vet.orders.includes(a.id))continue;
    if(vet.ward?.ids.includes(a.id))return "#"+a.id+" 正在休養，請先確認出院條件";
    const error=requestBlock(w,a.id);
    if(error)return "#"+a.id+" "+error;
    pending.push(a.id);
  }
  if(!pending.length)return "母幼皆已安排巡診";
  vet.orders.push(...pending);
  return "新增 "+pending.length+" 筆預約"+(vet.duty?"，依病況分別出診":"，獸醫排休中，請恢復值班");
}

export function visitNote(w: World,id: number){
  const v=w.vet;
  if(!v)return "尚無獸醫";
  if(v.target===id)return v.progress?"現場診察":"出診中";
  if(v.orders.includes(id))return v.duty?"候診":"候診 · 排休中";
  const row=[...v.history].reverse().find(r=>r.id===id);
  return row?"上次 "+row.finding+" · "+row.outcome:"尚無近期診察";
}
