import { MotionConfig } from "framer-motion";
import { CartFlowWidget } from "./CartFlowWidget";
import { EuclidProof } from "./EuclidProof";
import { ShannonBench } from "./ShannonBench";
import { RaceWidget } from "./RaceWidget";
import { TokenBudgetWidget } from "./TokenBudgetWidget";
import { TwoFourSixWidget } from "./TwoFourSixWidget";
import { ValidityWidget } from "./ValidityWidget";
import type { WidgetKey } from "./widgetKeys";

const widgets: Record<WidgetKey, (props: { label?: string }) => React.ReactNode> = {
  "#validity": ValidityWidget,
  "#request-race": RaceWidget,
  "#shannon": ShannonBench,
  "#euclid": EuclidProof,
  "#token-budget": TokenBudgetWidget,
  "#cart-flow": CartFlowWidget,
  "#two-four-six": TwoFourSixWidget,
};

export default function Widget({ src, label }: { src: WidgetKey; label?: string }) {
  const Component = widgets[src];
  return (
    <MotionConfig reducedMotion="user">
      <Component label={label} />
    </MotionConfig>
  );
}
