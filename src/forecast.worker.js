import { drillForecast } from "./drillForecast.ts";
import { forecast } from "./forecast.ts";
self.onmessage = ({ data }) => self.postMessage(data.kind==="drill"?drillForecast(data.world):forecast(data));
