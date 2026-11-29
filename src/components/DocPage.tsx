import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton, Row, Screen } from '@/components/ui';
import { LEGAL_UPDATED } from '@/lib/config';
import { C, F, R } from '@/theme';

export type DocSection = { h: string; p: (string | string[])[] };

/** Plain reading page used for Privacy, Terms, Guidelines and Help. */
export function DocPage({ kicker, title, intro, sections, draft = true, children }: {
  kicker: string; title: string; intro: string; sections: DocSection[]; draft?: boolean; children?: React.ReactNode;
}) {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen style={{ paddingTop: 12, gap: 18 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton name="arrow-left" label="Back" onPress={back} />
        <Text style={styles.kicker}>{kicker}</Text>
        <View style={{ width: 44 }} />
      </Row>
      <View style={{ gap: 8 }}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        <Text style={styles.intro}>{intro}</Text>
        <Text style={styles.updated}>Last updated {LEGAL_UPDATED}</Text>
      </View>
      {draft ? (
        <View style={styles.draft}>
          <Feather name="edit-3" size={15} color={C.inkSoft} />
          <Text style={styles.draftText}>Draft for legal review. This is written in plain language and will be checked by a lawyer before Sanchari launches publicly.</Text>
        </View>
      ) : null}
      {children}
      {sections.map((s, i) => (
        <View key={s.h} style={{ gap: 8 }}>
          <Text style={styles.h} accessibilityRole="header">{i + 1}. {s.h}</Text>
          {s.p.map((para, j) => Array.isArray(para)
            ? <View key={j} style={{ gap: 6 }}>{para.map((b) => <Row key={b} style={{ alignItems: 'flex-start', gap: 8 }}><Text style={styles.p}>•</Text><Text style={[styles.p, { flex: 1 }]}>{b}</Text></Row>)}</View>
            : <Text key={j} style={styles.p}>{para}</Text>)}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  title: { fontFamily: F.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.7, color: C.ink },
  intro: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.inkSoft },
  updated: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.muted },
  draft: { flexDirection: 'row', gap: 10, backgroundColor: C.surface2, borderRadius: R.md, padding: 14, alignItems: 'flex-start' },
  draftText: { fontFamily: F.bodyMed, fontSize: 13.5, lineHeight: 19, color: C.inkSoft, flex: 1 },
  h: { fontFamily: F.bodyBold, fontSize: 17, color: C.ink, letterSpacing: -0.2, marginTop: 4 },
  p: { fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.inkSoft },
});
