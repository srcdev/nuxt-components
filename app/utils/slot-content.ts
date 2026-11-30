import { Comment, Fragment, Text, type Slot, type VNode } from "vue";

const vnodesHaveContent = (nodes: VNode[] | undefined): boolean =>
  !!nodes?.some((node) => {
    if (node.type === Comment) return false;
    if (node.type === Text) return String(node.children ?? "").trim().length > 0;
    if (node.type === Fragment) return vnodesHaveContent(node.children as VNode[]);
    return true;
  });

/** True when a slot renders something other than comments or whitespace. Call per render, never in a computed. */
export const slotHasContent = (slot: Slot | undefined): boolean => !!slot && vnodesHaveContent(slot());
