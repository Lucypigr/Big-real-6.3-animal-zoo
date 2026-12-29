import { ichthyosaurs } from "../src/ichthyosaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of ichthyosaurs) verifyDivingSpecies(name);
