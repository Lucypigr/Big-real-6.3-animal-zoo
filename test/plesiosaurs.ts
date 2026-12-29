import { plesiosaurs } from "../src/plesiosaurs.ts";
import { verifyDivingSpecies } from "./diving.ts";
for (const name of plesiosaurs) verifyDivingSpecies(name);
