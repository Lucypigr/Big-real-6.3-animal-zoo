import { drillForecast } from "./drillForecast.ts";
import { forecast } from "./forecast.ts";
import { projectSupply, supplyOptions } from "./supplyStudy.ts";
self.onmessage = ({ data }) => {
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
