import { createLazyComponent } from "@/net/createLazyComponent";

export const LazyCopyOfficialDialog = createLazyComponent({
  load: () => import("@/customCards/editor/effects/CopyOfficialDialog"),
  pick: (module) => module.CopyOfficialDialog,
});
