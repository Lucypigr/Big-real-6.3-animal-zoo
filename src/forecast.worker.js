import {lotError,venue,door} from "./expansion.ts";
import {naturalTree} from "./woodland.ts";
import { plotCheck } from "./siteGrid.ts";
import { projectTea } from "./teaStudy.ts";
import { teaPrices } from "./tea.ts";
import { studySpecies } from "./speciesStudy.ts";
import { studySites } from "./siteStudy.ts";
import {compareIntake} from "./intakeStudy.ts";
import { cashStudy, projectCash } from "./cashStudy.ts";
import { triage } from "./triage.ts";
import { projectRearing, trialTrays, trialWater } from "./rearing.ts";
import { drillForecast } from "./drillForecast.ts";
import { forecast } from "./forecast.ts";
import { projectSupply, supplyOptions } from "./supplyStudy.ts";
self.onmessage = ({ data }) => {
  if(data.kind==="grid"){
    self.postMessage(data.world.land.map((_,p)=>{
      if(venue(data.tool)){if(lotError(data.world,p,data.tool,data.turn,data.deep))return 1;return naturalTree(data.world,p)||data.deep&&naturalTree(data.world,door(p,(data.turn+2)%4))?2:0}
      const check=plotCheck(data.world,p,data.tool);
      return check.error?1:check.clearing?2:0;
    }));
    return;
  }
  if (data.kind === "tea") {
    for (const price of teaPrices)
      self.postMessage(projectTea(data.world, data.site, price, data.days));
    return;
  }
  if (data.kind === "species") {
    studySpecies(data.world,data.species,data.site,data.party,(row,total)=>self.postMessage({row,total}));
    return;
  }
  if (data.kind === "sites") {
    const choices=["現況","替班","整備","替班與整備"];
    for(const choice of choices)
      self.postMessage({row:studySites(data.world,data.role,choice),total:choices.length});
    return;
  }
  if (data.kind === "intake") {
    const result = compareIntake(data.world, data.species, data.site, data.party,
      count => self.postMessage({count}),data.expand,data.second,data.split);
    self.postMessage({result});
    return;
  }
  if(data.kind==="cashStudy"){
    if(data.extra){
      for(const plan of data.extra)
        self.postMessage({row:projectCash(data.world,plan),total:data.extra.length});
    }else cashStudy(data.world,(row,total)=>self.postMessage({row,total}));
    self.postMessage({done:true});
    return;
  }
  if(data.kind==="triage"){self.postMessage(triage(data.world)); return;}
  if(data.kind==="trays"||data.kind==="water"){
    const trial=(data.kind==="water"?trialWater:trialTrays)(data.world,data.first,data.second,n=>self.postMessage({n}));
    self.postMessage({trial});
    return;
  }
  if (data.kind === "rearing") {
    const result = projectRearing(data.world,data.first,data.second,
      progress=>self.postMessage({progress}));
    self.postMessage({result});
    return;
  }
  if (data.kind === "supply") {
    const plans = supplyOptions(data.world);
    for (const plan of plans)
      self.postMessage({ total: plans.length, row: projectSupply(plan) });
    return;
  }
  self.postMessage(
    data.kind === "drill" ? drillForecast(data.world) : forecast(data),
  );
};
