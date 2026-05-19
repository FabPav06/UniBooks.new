import { Ionicons } from '@expo/vector-icons';
import { fs, colors, spacing, radius, shadows } from '../theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

export default function Valutazione() {
  const router = useRouter();
  const { venditore_id } = useLocalSearchParams();
  const [voto, setVoto] = useState('');
  const [commento, setCommento] = useState('');
  const [salvando, setSalvando] = useState(false);

  const votoNumerico = voto ? parseInt(voto) : null;
  const votoValido = votoNumerico !== null && votoNumerico >= 0 && votoNumerico <= 30;

  const inviaPunteggio = async () => {
    if (!votoValido) {
      Alert.alert('Errore', 'Inserisci un voto da 0 a 30');
      return;
    }

    setSalvando(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Errore', 'Devi essere loggato');
      setSalvando(false);
      return;
    }

    // Inserisci la valutazione nella tabella
    const { error } = await supabase.from('valutazioni').insert({
      valutatore_id: user.id,
      valutato_id: venditore_id,
      voto: votoNumerico,
      commento: commento || null,
      created_at: new Date().toISOString(),
    });

    if (error) {
      Alert.alert('Errore', 'Impossibile salvare la valutazione');
      setSalvando(false);
      return;
    }

    // Calcola la nuova media del venditore
    const { data: valutazioni } = await supabase
      .from('valutazioni')
      .select('voto')
      .eq('valutato_id', venditore_id);

    if (valutazioni && valutazioni.length > 0) {
      const media = Math.round(
        valutazioni.reduce((sum, v) => sum + v.voto, 0) / valutazioni.length
      );

      // Aggiorna il rating in utenti
      await supabase
        .from('utenti')
        .update({ rating: media })
        .eq('id', venditore_id);
    }

    setSalvando(false);
    Alert.alert('✅ Grazie!', 'Valutazione inviata', [
      { text: 'OK', onPress: () => router.push('/') }
    ]);
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Valuta il venditore</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>

        {/* Hero section */}
        <View style={styles.hero}>
          <View style={styles.iconaWrapper}>
            <Ionicons name="star" size={60} color={colors.primary} />
          </View>
          <Text style={styles.heroTitle}>Come è andata?</Text>
          <Text style={styles.heroSubtitle}>Dai un voto da 0 a 30 per questa transazione</Text>
        </View>

        {/* Input voto */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Il tuo voto</Text>
          
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.inputVoto}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={2}
              value={voto}
              onChangeText={setVoto}
            />
            <Text style={styles.inputSuffix}>/30</Text>
          </View>

          {votoValido && (
            <View style={styles.votoPreview}>
              <Text style={styles.votoPreviewLabel}>Voto selezionato:</Text>
              <Text style={styles.votoPreviewValore}>{voto}/30</Text>
            </View>
          )}

          {voto && !votoValido && (
            <View style={[styles.votoPreview, styles.votoPreviewError]}>
              <Ionicons name="alert-circle" size={16} color="#FF3B30" />
              <Text style={styles.votoPreviewErrorText}>Inserisci un numero tra 0 e 30</Text>
            </View>
          )}
        </View>

        {/* Commento (opzionale) */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Commento (opzionale)</Text>
          <TextInput
            style={styles.inputCommento}
            placeholder="Condividi la tua esperienza..."
            placeholderTextColor={colors.textTertiary}
            multiline
            numberOfLines={4}
            value={commento}
            onChangeText={setCommento}
          />
        </View>

        {/* Info */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.infoBannerText}>
            La tua valutazione aiuta gli altri utenti a fare scelte consapevoli e mantiene UniBooks affidabile.
          </Text>
        </View>

      </ScrollView>

      {/* Bottone invia */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btnInvia, (!votoValido || salvando) && styles.btnInviaDisabled]}
          onPress={inviaPunteggio}
          disabled={!votoValido || salvando}
          activeOpacity={0.85}
        >
          <Text style={styles.btnInviaText}>
            {salvando ? 'Invio in corso...' : 'Invia valutazione'}
          </Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#fff',
    fontSize: fs.xl3,
    fontWeight: '600',
    letterSpacing: 0.2,
  },

  // Hero
  hero: {
    backgroundColor: colors.primaryUltraLight,
    paddingVertical: spacing.xl2,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconaWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  heroTitle: {
    fontSize: fs.xl5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  heroSubtitle: {
    fontSize: fs.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Sezioni
  sezione: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 0.5,
    borderColor: colors.divider,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  sezioneTitle: {
    fontSize: fs.md,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    letterSpacing: 0.2,
  },

  // Input voto
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  inputVoto: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.divider,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fs.xl6,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
  },
  inputSuffix: {
    fontSize: fs.xl3,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  // Anteprima voto
  votoPreview: {
    backgroundColor: '#E8F5E9',
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  votoPreviewLabel: {
    fontSize: fs.md,
    color: '#2E7D32',
    fontWeight: '500',
  },
  votoPreviewValore: {
    fontSize: fs.xl5,
    fontWeight: '700',
    color: '#2E7D32',
  },
  votoPreviewError: {
    backgroundColor: '#FFEBEE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  votoPreviewErrorText: {
    fontSize: fs.md,
    color: '#FF3B30',
    fontWeight: '500',
    flex: 1,
  },

  // Input commento
  inputCommento: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.divider,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fs.base,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },

  // Info banner
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primaryUltraLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  infoBannerText: {
    flex: 1,
    fontSize: fs.sm,
    color: colors.primary,
    lineHeight: 18,
    fontWeight: '500',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderTopWidth: 0.5,
    borderTopColor: colors.divider,
    paddingBottom: spacing.lg,
  },
  btnInvia: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  btnInviaDisabled: {
    opacity: 0.5,
  },
  btnInviaText: {
    color: '#fff',
    fontSize: fs.xl,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
