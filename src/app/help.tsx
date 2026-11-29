import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { DocPage } from '@/components/DocPage';
import { Button, Notice } from '@/components/ui';
import { SUPPORT_EMAIL } from '@/lib/config';
import { copyText } from '@/lib/media';
import { C, F, R } from '@/theme';

export default function Help() {
  const [msg, setMsg] = useState<{ text: string; tone: 'ok' | 'error' | 'info' }>({ text: '', tone: 'ok' });
  const mail = async () => {
    if (!SUPPORT_EMAIL) return;
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Sanchari help')}`;
    try { await Linking.openURL(url); setMsg({ text: 'Opening your email app…', tone: 'info' }); }
    catch { setMsg({ text: (await copyText(SUPPORT_EMAIL)) ? `Email address copied: ${SUPPORT_EMAIL}` : `Write to ${SUPPORT_EMAIL}`, tone: 'info' }); }
  };
  return (
    <DocPage draft={false} kicker="Help" title="How can we help?" intro="We reply 9 AM to 6 PM, Monday to Saturday. For anything urgent on a trip, call 112 first."
      sections={[
        { h: 'Signing in', p: ['Sanchari emails you a 6-digit code. It can take a minute; check spam. Codes expire after an hour, so ask for a new one if it doesn’t work.'] },
        { h: 'Joining a trip', p: ['Add a photo, a line about you, two travel styles and three prompts, then tap Request to join on a trip. The host reviews your profile and you pay them directly by UPI once accepted.'] },
        { h: 'Posting a trip', p: ['Tap Post a trip on the Trips tab. If you are not yet an approved host, your trip is saved as Pending review: only you can see it until the Sanchari team publishes it.'] },
        { h: 'Safety, reports and blocking', p: ['Open someone’s profile and tap ••• to report or block them. Reports go to the Sanchari team and are never shown to the person.'] },
        { h: 'Your data and deleting your account', p: ['Profile → Delete account hides your profile immediately and signs you out. To have everything erased, or to get a copy of your data, contact us below.'] },
      ]}>
      <View style={styles.card}>
        <View style={styles.row}><Feather name="mail" size={18} color={C.ink} /><Text style={styles.title}>Contact the Sanchari team</Text></View>
        {SUPPORT_EMAIL
          ? <Button title={`Email ${SUPPORT_EMAIL}`} icon="send" onPress={mail} />
          : <Text style={styles.text}>Our support inbox is being set up. Until then, report a problem from any profile or trip with the ••• menu and the team will see it.</Text>}
        <Button title="Call 112 (emergency)" kind="danger" icon="phone" onPress={() => Linking.openURL('tel:112').catch(() => setMsg({ text: 'Dial 112 from your phone.', tone: 'info' }))} />
        <Notice text={msg.text} tone={msg.tone} />
        <View style={[styles.row, { flexWrap: 'wrap', gap: 16 }]}>
          {([['Privacy policy', '/privacy'], ['Terms', '/terms'], ['Community guidelines', '/guidelines']] as const).map(([l, h]) => (
            <Text key={h} style={styles.link} onPress={() => router.push(h)} accessibilityRole="link">{l}</Text>
          ))}
        </View>
      </View>
    </DocPage>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.white, borderRadius: R.lg, padding: 18, gap: 12, borderWidth: 1, borderColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: F.bodyBold, fontSize: 16, color: C.ink },
  text: { fontFamily: F.body, fontSize: 14.5, lineHeight: 21, color: C.inkSoft },
  link: { fontFamily: F.bodySemi, fontSize: 14, color: C.ink, textDecorationLine: 'underline', paddingVertical: 10 },
});
