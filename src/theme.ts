/*
 * SANCHARI UI v2 — "Field notes"
 *
 * Direction: a calm, gallery-like moodboard for weekend trips. Warm off-white paper (#F7F5F3), near-black
 * ink and a lot of whitespace; the colour lives in the trip art itself (flat vector landscapes generated
 * per destination: hills, coffee estates, coast, ruins, forest, old town) laid out as a masonry wall.
 * Type is one family, Plus Jakarta Sans: very large, tightly tracked 800-weight headlines with short,
 * imperative copy, and quiet 400–600 weights for everything else. Buttons are black pills with an
 * outline secondary; avatars are grayscale initials with a fine ring.
 *
 * One accent: Ghat Green (#17694F). It marks status and trust only (verified, spots left, match %,
 * accepted, safety). Green reads as "go / safe / outdoors" and echoes the Western Ghats forests most
 * trips head to, and it carries none of the romance cues of red or pink, which matters for a
 * friendship (not dating) product. Red appears only for destructive actions and SOS.
 *
 * Contrast (WCAG AA): ink on paper 18.1:1, inkSoft 10.4:1, muted 5.1:1 on paper / 5.5:1 on white,
 * accent on white 6.6:1, white on accent 6.6:1, danger on white 5.6:1. `faint` is decorative only.
 */
export const C = {
  bg: '#F7F5F3',
  surface: '#FFFFFF',
  surface2: '#EFECE7',
  surface3: '#E4E0D9',
  line: '#E3DFD8',
  lineStrong: '#CFCAC2',
  ink: '#111110',
  inkSoft: '#3B3936',
  muted: '#67635D',
  faint: '#A9A49C',

  accent: '#17694F',
  accentSoft: '#E2EEE8',
  accentInk: '#0F4C39',

  danger: '#C2261B',
  dangerSoft: '#FBE9E6',

  white: '#FFFFFF',
  overlay: 'rgba(17,17,16,0.42)',

  // aliases kept for older call sites
  gold: '#111110',
  goldInk: '#FFFFFF',
  goldSoft: '#EFECE7',
  green: '#17694F',
  greenSoft: '#E2EEE8',
};

export const F = {
  body: 'PlusJakartaSans_400Regular',
  bodyMed: 'PlusJakartaSans_500Medium',
  bodySemi: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  display: 'PlusJakartaSans_800ExtraBold',
  displaySemi: 'PlusJakartaSans_600SemiBold',
};

export const R = { xs: 8, sm: 12, md: 16, lg: 20, xl: 28, pill: 999 };
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, x3: 48 };

// Soft, warm shadows. boxShadow works on web and on the new architecture natively.
export const SH = {
  sm: { boxShadow: '0 1px 2px rgba(30,25,20,0.05), 0 1px 6px rgba(30,25,20,0.04)' },
  md: { boxShadow: '0 1px 3px rgba(30,25,20,0.05), 0 8px 24px rgba(30,25,20,0.07)' },
  lg: { boxShadow: '0 2px 6px rgba(30,25,20,0.06), 0 20px 48px rgba(30,25,20,0.12)' },
} as const;

// ---- Art system palettes -------------------------------------------------------------------
// Every trip "photo" is generated vector art. Each destination gets a scene and a 6-tone palette:
// field (background), sun, far/mid/near layers, detail, and `text` for type set on the field.
export type Scene = 'hills' | 'estate' | 'coast' | 'ruins' | 'forest' | 'town';
export type ArtPalette = { scene: Scene; field: string; sun: string; far: string; mid: string; near: string; detail: string; text: string; region: string };

export const ART: Record<string, ArtPalette> = {
  Coorg: { scene: 'estate', field: '#DCE3D6', sun: '#F3EEDC', far: '#A9BBA6', mid: '#6F8F70', near: '#36573F', detail: '#1E3527', text: '#16261C', region: 'Kodagu, Karnataka' },
  Chikmagalur: { scene: 'hills', field: '#F1D9B8', sun: '#FBF3E2', far: '#D8A97C', mid: '#9C7754', near: '#5B4A33', detail: '#2F271B', text: '#2A2117', region: 'Western Ghats, Karnataka' },
  Wayanad: { scene: 'forest', field: '#CFE0DA', sun: '#F4F8F4', far: '#93B7AA', mid: '#5E8E7D', near: '#2F5E50', detail: '#183A31', text: '#11302A', region: 'Wayanad, Kerala' },
  Gokarna: { scene: 'coast', field: '#F4D7C4', sun: '#FBEFE3', far: '#7FA7B8', mid: '#4E7F95', near: '#E9CBA4', detail: '#2C5468', text: '#1F3540', region: 'Uttara Kannada coast' },
  Hampi: { scene: 'ruins', field: '#F0CDAE', sun: '#FBEBDC', far: '#D9A27A', mid: '#B57651', near: '#7C4A30', detail: '#4A2A1A', text: '#3A2013', region: 'Vijayanagara, Karnataka' },
  Pondicherry: { scene: 'town', field: '#F4E3B5', sun: '#FFF8E6', far: '#E8B96A', mid: '#D98C5F', near: '#F7EFE0', detail: '#3D6E86', text: '#2D2516', region: 'Puducherry coast' },
  Kodaikanal: { scene: 'hills', field: '#D9DAE6', sun: '#F7F7FB', far: '#AEB1C8', mid: '#7A7FA0', near: '#4A4F72', detail: '#262A45', text: '#1C1F36', region: 'Palani Hills, Tamil Nadu' },
  Munnar: { scene: 'estate', field: '#D8E6CF', sun: '#F6FAEF', far: '#A3C495', mid: '#6E9E62', near: '#3E7240', detail: '#20431F', text: '#173117', region: 'Idukki, Kerala' },
  Ooty: { scene: 'forest', field: '#DDE4E8', sun: '#F7FAFB', far: '#A8BCC6', mid: '#6F8F9C', near: '#3C5E6B', detail: '#1D3640', text: '#152A33', region: 'Nilgiris, Tamil Nadu' },
  Goa: { scene: 'coast', field: '#F6DCC0', sun: '#FFF3E4', far: '#86B3B3', mid: '#4F8C8E', near: '#EED3A8', detail: '#285A5C', text: '#1E3A3B', region: 'Konkan coast' },
  Mullayanagiri: { scene: 'hills', field: '#EAD9C6', sun: '#FBF4EA', far: '#C3A991', mid: '#8E7862', near: '#57493B', detail: '#2E261E', text: '#271F18', region: 'Chikmagalur' },
  Bengaluru: { scene: 'hills', field: '#E6E1DA', sun: '#F7F5F3', far: '#C9C2B8', mid: '#9E968B', near: '#6B645B', detail: '#3B3731', text: '#111110', region: 'Karnataka' },
};

export const artFor = (dest: string): ArtPalette => ART[dest] ?? ART.Bengaluru;

// ---- Brand theme: "Ghat dawn" ----------------------------------------------------------------
// The Sanchari mark is a sunrise over two Western Ghats ridges with a winding road (an "S") leading
// to the sun. The landing hero, header, footer, logo, icons and link preview share this palette:
// night indigo → plum → coral → marigold, with Ghat Green kept for the near ridge and trust marks.
export const BRAND = {
  night: '#1C1A3A',
  plum: '#5A3466',
  coral: '#E8735A',
  marigold: '#F4B544',
  sun: '#FFD27A',
  cream: '#FFF4DE',
  ridge: '#4A2E5C',
  ghat: '#17694F',
  ghatDeep: '#0F4C39',
};
export const SKY = [BRAND.night, BRAND.plum, BRAND.coral, BRAND.marigold] as const;
export const SKY_STOPS = [0, 0.45, 0.78, 1] as const;
