import { MotionConfig } from "framer-motion";
import { AiBugLadder } from "./AiBugLadder";
import { CertaintyMethod } from "./CertaintyMethod";
import { ContextWindowWidget } from "./ContextWindowWidget";
import { ShannonBench } from "./ShannonBench";
import { StateMachineWidget } from "./StateMachineWidget";
import { TwoFourSixWidget } from "./TwoFourSixWidget";
import { ValidityWidget } from "./ValidityWidget";

const widgets: Record<string, (props: { label?: string }) => React.ReactNode> = {
  "#validity": ValidityWidget,
  "#state-machine": StateMachineWidget,
  "#shannon": ShannonBench,
  "#certainty-method": CertaintyMethod,
  "#context-window": ContextWindowWidget,
  "#ai-bug-ladder": AiBugLadder,
  "#two-four-six": TwoFourSixWidget,
};

export default function Widget({ src, label }: { src: string; label?: string }) {
  const Component = widgets[src];
  return (
    <MotionConfig reducedMotion="user">
      <Component label={label} />
    </MotionConfig>
  );
}
