/** Props for the panel of a tab list (components/Tabs.tsx) with this `idBase`. */
export const tabPanelProps = (idBase: string, value: string) => ({
  role: 'tabpanel' as const,
  id: `${idBase}-panel`,
  'aria-labelledby': `${idBase}-${value}`,
  tabIndex: 0,
});
