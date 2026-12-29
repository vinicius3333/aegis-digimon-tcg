import type { RegionPlan } from "@/career/journey/trail/bake/region/RegionPlan";
import { drillTunnelPlan } from "@/career/journey/trail/bake/scenery/drillTunnel/drillTunnelPlan";
import { factorialTownPlan } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownPlan";
import { freezelandPlan } from "@/career/journey/trail/bake/scenery/freezeland/freezelandPlan";
import { gearSavannaPlan } from "@/career/journey/trail/bake/scenery/gearSavanna/gearSavannaPlan";
import { greatCanyonPlan } from "@/career/journey/trail/bake/scenery/greatCanyon/greatCanyonPlan";
import { mistyTreesPlan } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyTreesPlan";
import { mountInfinityPlan } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityPlan";
import { nativeForestPlan } from "@/career/journey/trail/bake/scenery/nativeForest/nativeForestPlan";

export const regionPlans: Readonly<Record<string, RegionPlan>> = {
  "native-forest": nativeForestPlan,
  "drill-tunnel": drillTunnelPlan,
  "great-canyon": greatCanyonPlan,
  "misty-trees": mistyTreesPlan,
  "factorial-town": factorialTownPlan,
  freezeland: freezelandPlan,
  "gear-savanna": gearSavannaPlan,
  "mount-infinity": mountInfinityPlan,
};
