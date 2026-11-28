// Sanchari design tokens: a dark, premium base with a marigold accent and a Western Ghats green.
export const C = {
  bg: '#0A0E0D',
  surface: '#121817',
  surface2: '#1A2220',
  surface3: '#232D2A',
  line: '#2A3532',
  ink: '#F4F6F3',
  muted: '#98A5A0',
  faint: '#6B7873',
  gold: '#F2B33D',
  goldInk: '#2A1C00',
  goldSoft: 'rgba(242,179,61,0.14)',
  green: '#3FBFA6',
  greenSoft: 'rgba(63,191,166,0.14)',
  danger: '#F2705B',
  dangerSoft: 'rgba(242,112,91,0.14)',
  overlay: 'rgba(5,8,7,0.82)',
};

export const F = {
  display: 'BricolageGrotesque_800ExtraBold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMed: 'DMSans_500Medium',
  bodySemi: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
};

export const R = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

// One gradient per destination stands in for photography until real trip photos are added.
export const DEST_GRADIENT: Record<string, [string, string, string]> = {
  Coorg: ['#1F5B44', '#2E7A5E', '#0D2E22'],
  Chikmagalur: ['#4E6B2E', '#7A9A44', '#22330F'],
  Wayanad: ['#1E5A5C', '#3D8C8A', '#0C2C2E'],
  Gokarna: ['#E08A3C', '#2F6F96', '#123247'],
  Hampi: ['#C76A33', '#8F3F22', '#3A160A'],
  Pondicherry: ['#E3A93C', '#C75B3A', '#4A1E14'],
  Kodaikanal: ['#3C5E7A', '#6D8FA8', '#1A2C3B'],
};
