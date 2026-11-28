import Feather from '@expo/vector-icons/Feather';
import React, { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Art, type ArtVariant } from '@/components/Art';
import { Avatar, Button, Chip, Field, H2, Muted, Notice, Press, Sheet } from '@/components/ui';
import type { Trip } from '@/data/sample';
import { REPORT_REASONS, friendly } from '@/lib/db';
import { pickImage } from '@/lib/media';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/theme';

/** The trip's uploaded cover photo, or its generated illustration. Children are overlaid either way. */
export function TripArt({ trip, style, variant, children, label }: { trip: Trip; style?: ViewStyle | ViewStyle[]; variant?: ArtVariant; children?: React.ReactNode; label?: string }) {
  const [failed, setFailed] = useState(false);
  if (trip.coverUrl && !failed) {
    return (
      <View style={[{ overflow: 'hidden', backgroundColor: C.surface3 }, style]} accessibilityRole="image" accessibilityLabel={label ?? `Photo of ${trip.dest}`}>
        <Image source={{ uri: trip.coverUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
        {children}
      </View>
    );
  }
  return <Art dest={trip.dest} seed={trip.id} variant={variant} style={style} label={label}>{children}</Art>;
}

/** Tap-to-change profile photo with upload progress and errors. */
export function AvatarPicker({ name, size = 96, onPicked, url: urlProp }: { name: string; size?: number; onPicked?: (url: string, path?: string) => void; url?: string }) {
  const store = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const url = urlProp ?? store.profile?.avatarUrl;
  const choose = async () => {
    if (busy) return;
    setErr('');
    try {
      const img = await pickImage({ maxSide: 640 });
      if (!img) return;
      setBusy(true);
      const r = await store.uploadAvatar(img);
      onPicked?.(r.url, r.path);
      store.notify('Photo updated.');
    } catch (e) {
      setErr(friendly(e));
    } finally { setBusy(false); }
  };
  return (
    <View style={{ gap: 8, alignItems: 'flex-start' }}>
      <Press onPress={choose} accessibilityRole="button" accessibilityLabel={url ? 'Change profile photo' : 'Add profile photo'} scaleTo={0.95} testID="avatar-picker">
        <View style={[styles.photo, { width: size, height: size, borderRadius: size / 2 }, url ? { borderStyle: 'solid', borderColor: C.ink } : null]}>
          {url ? <Avatar name={name || '?'} size={size - 4} ring={false} uri={url} />
            : name ? <Avatar name={name} size={size - 4} ring={false} /> : <Feather name="camera" size={26} color={C.muted} />}
          {busy ? <View style={[StyleSheet.absoluteFill, styles.busy, { borderRadius: size / 2 }]}><ActivityIndicator color={C.white} /></View> : null}
          <View style={styles.plus}><Feather name={url ? 'edit-2' : 'plus'} size={13} color={C.white} /></View>
        </View>
      </Press>
      {err ? <Text style={styles.err} accessibilityRole="alert">{err}</Text> : null}
    </View>
  );
}

/** Report a person or a trip: pick a reason, add details, send. */
export function ReportSheet({ visible, onClose, target, name }: { visible: boolean; onClose: () => void; target: { userId?: string; tripId?: string }; name: string }) {
  const store = useStore();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const sample = !!(target.userId && !/^[0-9a-f-]{36}$/i.test(target.userId)) || !!(target.tripId && !/^[0-9a-f-]{36}$/i.test(target.tripId));
  const send = async () => {
    if (!reason || busy) return;
    setBusy(true); setErr('');
    try {
      await store.report(target, reason, details);
      store.notify(sample ? 'Noted. This is a sample profile, so nothing was sent to the team.' : 'Report sent to the Sanchari team. Thank you.');
      setReason(''); setDetails(''); onClose();
    } catch (e) { setErr(friendly(e)); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose}>
      <H2>Report {name}</H2>
      <Muted>Reports are private. {name.startsWith('this') ? 'The host is' : 'They are'} never told who reported. The team reviews every report.</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {REPORT_REASONS.map(([k, l]) => <Chip key={k} small label={l} on={reason === k} onPress={() => setReason(k)} />)}
      </View>
      <Field label="What happened? (optional)" value={details} onChangeText={setDetails} multiline maxLength={2000} placeholder="Add anything that helps the team understand" />
      {sample ? <Notice tone="info" text="This is a sample used for the preview. Reports on real members go to the Sanchari team." /> : null}
      <Notice tone="error" text={err} />
      <Button title="Send report" kind="danger" icon="flag" onPress={send} disabled={!reason} loading={busy} testID="send-report" />
      <Button title="Cancel" kind="outline" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  photo: { borderWidth: 1.5, borderColor: C.lineStrong, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
  plus: { position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white },
  busy: { backgroundColor: 'rgba(17,17,16,0.45)', alignItems: 'center', justifyContent: 'center' },
  err: { fontFamily: F.bodySemi, fontSize: 13, color: C.danger, maxWidth: 260 },
  pill: { borderRadius: R.pill },
});
