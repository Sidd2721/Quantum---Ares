export type ThemeColorToken =
  | '--qa-void'
  | '--qa-base'
  | '--qa-panel'
  | '--qa-raised'
  | '--qa-text'
  | '--qa-muted'
  | '--qa-primary'
  | '--qa-primary-strong'
  | '--qa-secondary'
  | '--qa-ion'
  | '--qa-danger'
  | '--qa-warning'
  | '--qa-success'
  | '--qa-line'
  | '--qa-line-strong'
  | '--qa-graph-background'
  | '--qa-graph-text'
  | '--qa-graph-muted'
  | '--qa-graph-primary'
  | '--qa-graph-ion'
  | '--qa-graph-success'
  | '--qa-graph-danger'
  | '--qa-graph-secondary'
  | '--qa-graph-web-emissive'
  | '--qa-graph-app-emissive'
  | '--qa-graph-db-emissive'
  | '--qa-graph-raised';

export function themeColor(token: ThemeColorToken): string {
  if (typeof window === 'undefined') return `var(${token})`;
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || `var(${token})`;
}
