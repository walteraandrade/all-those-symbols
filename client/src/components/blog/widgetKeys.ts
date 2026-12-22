export const WIDGET_KEYS = ["#validity", "#request-race", "#shannon", "#euclid", "#token-budget", "#cart-flow", "#two-four-six"] as const;
export type WidgetKey = (typeof WIDGET_KEYS)[number];
