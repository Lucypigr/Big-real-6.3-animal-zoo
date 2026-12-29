import { forecast } from "./forecast.ts";
self.onmessage = ({ data }) => self.postMessage(forecast(data));
