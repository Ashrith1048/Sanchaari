import * as ImagePicker from 'expo-image-picker';
import { Linking, Platform, Share } from 'react-native';

export type PickedImage = { uri: string; blob: Blob; type: string; width: number; height: number };

const MAX_BYTES = 5 * 1024 * 1024; // avatars bucket limit; trip-media is 10 MB

/** Downscale and re-encode as JPEG in the browser so uploads stay small (no extra library). */
async function compressOnWeb(uri: string, maxSide: number): Promise<PickedImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new window.Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('That file could not be read as an image.'));
    i.src = uri;
  });
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not prepare the photo.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not compress the photo.'))), 'image/jpeg', 0.82));
  return { uri: URL.createObjectURL(blob), blob, type: 'image/jpeg', width: w, height: h };
}

/**
 * Opens the photo library (a file picker on web). Returns null if the person cancels.
 * Throws an Error with a human message when the file can't be used.
 */
export async function pickImage({ aspect, maxSide = 1280 }: { aspect?: [number, number]; maxSide?: number } = {}): Promise<PickedImage | null> {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) throw new Error('Allow photo access in Settings to add a photo.');
  }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: Platform.OS !== 'web' && !!aspect, aspect, quality: 0.8 });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  if (a.mimeType && !/^image\/(jpe?g|png|webp|heic|heif|gif)$/i.test(a.mimeType)) throw new Error('Pick a JPG, PNG or WebP photo.');
  if (Platform.OS === 'web') return compressOnWeb(a.uri, maxSide);
  const blob = await (await fetch(a.uri)).blob();
  if (blob.size > MAX_BYTES * 2) throw new Error('That photo is too large. Pick one under 10 MB.');
  return { uri: a.uri, blob, type: a.mimeType ?? 'image/jpeg', width: a.width, height: a.height };
}

export const SITE_URL = 'https://sanchari-app-tan.vercel.app';
export const tripUrl = (id: string) => `${SITE_URL}/trip/${encodeURIComponent(id)}`;
export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Opens a link outside the app (a new tab on web, so the app keeps its place). Returns false if it couldn't. */
export async function openExternal(url: string): Promise<boolean> {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch {} return true; }
    window.location.href = url; // pop-up blocked: open it here instead
    return true;
  }
  try { await Linking.openURL(url); return true; } catch { return false; }
}

/** Native share sheet where available; otherwise copies the link. Returns what happened, for the toast. */
export async function shareLink(title: string, text: string, url: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (Platform.OS !== 'web') {
    try { const r = await Share.share({ title, message: `${text} ${url}`, url }); return r.action === Share.dismissedAction ? 'cancelled' : 'shared'; } catch { return 'failed'; }
  }
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav?.share) {
    try { await nav.share({ title, text, url }); return 'shared'; } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled'; }
  }
  if (await copyText(url)) return 'copied';
  return 'failed';
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch {}
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}
