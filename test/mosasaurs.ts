import { mosasaurs } from "../src/mosasaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of mosasaurs) verifyDivingSpecies(name);
