import { Ionicons } from '@expo/vector-icons';
import { fs, colors, spacing, radius, shadows } from '../theme';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const CONSEGNE = [
  { id: '1', tipo: 'uni', icona: 'home-outline', titolo: 'Ritiro in università', sottotitolo: 'Polimi, Milano', prezzo: 0 },
];

export default function Acquisto() {
  const router = useRouter();
  const { prezzo_concordato, prezzo_originale, venditore_id, libro_id } = useLocalSearchParams();

  const prezzoOriginale = prezzo_originale ? parseFloat(prezzo_originale as string) : null;
  const prezzoPagato = prezzo_concordato ? parseFloat(prezzo_concordato as string) : (prezzoOriginale || 18);
  const prezzoConsegna = 0;
  const totale = prezzoPagato + prezzoConsegna;
  
  const sconto = prezzoOriginale && prezzoOriginale > prezzoPagato ? prezzoOriginale - prezzoPagato : 0;
  const percentualeSconto = prezzoOriginale && sconto > 0 ? Math.round((sconto / prezzoOriginale) * 100) : 0;
  const mostrarSconto = prezzoOriginale && prezzoOriginale !== prezzoPagato;

  const procediAValutazione = () => {
    router.push({
      pathname: '/valutazione',
      params: { venditore_id, libro_id }
    });
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Riepilogo acquisto</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>

        {/* Sezione prezzo — HERO SECTION */}
        <View style={styles.prezzoHero}>
          <View style={styles.prezzoContainer}>
            {mostrarSconto && prezzoOriginale && (
              <>
                <Text style={styles.prezzoOriginaleTesto}>Prezzo originale</Text>
                <Text style={styles.prezzoOriginale}>€{prezzoOriginale.toFixed(2)}</Text>
              </>
            )}
            
            <View style={styles.prezzoPagatoWrapper}>
              <View style={styles.prezzoPagatoContainer}>
                <Text style={styles.prezzoPagatoLabel}>Pagherai</Text>
                <Text style={styles.prezzoPagato}>€{prezzoPagato.toFixed(2)}</Text>
              </View>
            </View>

            {mostrarSconto && (
              <View style={styles.scontoContainer}>
                <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                <Text style={styles.scontoTesto}>Risparmi €{sconto.toFixed(2)} ({percentualeSconto}%)</Text>
              </View>
            )}
          </View>
        </View>

        {/* Riepilogo libro */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Libro</Text>
          <View style={styles.libroRow}>
            <View style={styles.libroCopertina}>
              <Ionicons name="book-outline" size={22} color="#fff" />
            </View>
            <View style={styles.libroInfo}>
              <Text style={styles.libroTitolo}>Analisi Matematica 1</Text>
              <Text style={styles.libroAutore}>Bramanti, Pagani, Salsa</Text>
              <Text style={styles.libroVenditore}>Venduto da @luca.b</Text>
            </View>
          </View>
        </View>

        {/* Modalità consegna — Solo ritiro */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Modalità di consegna</Text>
          <View style={styles.consegnaCard}>
            <View style={styles.consegnaLeft}>
              <Ionicons 
                name="home-outline" 
                size={18} 
                color={colors.primary} 
              />
              <View>
                <Text style={styles.consegnaTitoloAttivo}>
                  Ritiro in università
                </Text>
                <Text style={styles.consegnaSotto}>Polimi, Milano</Text>
              </View>
            </View>
            <View style={styles.consegnaRight}>
              <Text style={styles.consegnaPrezzoAttivo}>
                Gratis
              </Text>
            </View>
          </View>
        </View>

        {/* Riepilogo pagamento */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Riepilogo pagamento</Text>
          
          <View style={styles.rigaPagamento}>
            <Text style={styles.rigaLabel}>Libro</Text>
            <View style={styles.rigaValoriWrapper}>
              {mostrarSconto && prezzoOriginale && (
                <Text style={styles.prezzoValoreOriginale}>€{prezzoOriginale.toFixed(2)}</Text>
              )}
              <Text style={styles.rigaValore}>€{prezzoPagato.toFixed(2)}</Text>
            </View>
          </View>

          <View style={styles.rigaPagamento}>
            <Text style={styles.rigaLabel}>Consegna</Text>
            <Text style={styles.rigaValore}>Gratis</Text>
          </View>

          <View style={[styles.rigaPagamento, styles.rigaTotaleFinale]}>
            <Text style={styles.totaleLabel}>Totale</Text>
            <Text style={styles.totaleValore}>€{totale.toFixed(2)}</Text>
          </View>
        </View>

        {/* Info pagamento */}
        <View style={styles.infoPagamento}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.primary} />
          <Text style={styles.infoPagamentoText}>
            Pagamento sicuro tramite Stripe — il venditore riceve i fondi solo dopo la consegna
          </Text>
        </View>

      </ScrollView>

      {/* Bottone valutazione — sticky footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.btnConferma} onPress={procediAValutazione} activeOpacity={0.85}>
          <Ionicons name="star" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.btnConfermaText}>Valuta e continua · €{totale.toFixed(2)}</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.background 
  },

  header: { 
    backgroundColor: colors.primary, 
    paddingTop: 60, 
    paddingHorizontal: 16, 
    paddingBottom: 14, 
    flexDirection: 'row', 
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerTitle: { 
    color: '#fff', 
    fontSize: fs.xl3, 
    fontWeight: '600',
    letterSpacing: 0.2
  },

  prezzoHero: {
    backgroundColor: colors.primaryUltraLight,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  prezzoContainer: {
    gap: spacing.md,
  },
  prezzoOriginaleTesto: {
    fontSize: fs.sm,
    color: colors.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  prezzoOriginale: {
    fontSize: fs.xl8,
    fontWeight: '600',
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },

  prezzoPagatoWrapper: {
    marginVertical: spacing.sm,
  },
  prezzoPagatoContainer: {
    gap: spacing.xs,
  },
  prezzoPagatoLabel: {
    fontSize: fs.sm,
    color: colors.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  prezzoPagato: {
    fontSize: fs.xl9,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: -0.5,
  },

  scontoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  scontoTesto: {
    fontSize: fs.md,
    fontWeight: '600',
    color: '#2E7D32',
  },

  sezione: { 
    backgroundColor: colors.surface, 
    borderRadius: radius.lg,
    borderWidth: 0.5,
    borderColor: colors.divider,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sezioneTitle: { 
    fontSize: fs.md, 
    fontWeight: '600', 
    color: colors.textPrimary, 
    marginBottom: spacing.md,
    letterSpacing: 0.2,
  },

  libroRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing.md 
  },
  libroCopertina: { 
    width: 56, 
    height: 74, 
    backgroundColor: colors.primary, 
    borderRadius: radius.sm, 
    alignItems: 'center', 
    justifyContent: 'center', 
    flexShrink: 0,
    ...shadows.md,
  },
  libroInfo: { 
    flex: 1 
  },
  libroTitolo: { 
    fontSize: fs.lg, 
    fontWeight: '600', 
    color: colors.textPrimary, 
    marginBottom: spacing.xs 
  },
  libroAutore: { 
    fontSize: fs.sm, 
    color: colors.textSecondary, 
    marginBottom: spacing.xs 
  },
  libroVenditore: { 
    fontSize: fs.sm, 
    color: colors.primary,
    fontWeight: '500'
  },

  consegnaCard: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: spacing.md, 
    borderRadius: radius.md, 
    borderWidth: 1.5, 
    borderColor: colors.primary, 
    backgroundColor: colors.primaryUltraLight,
    gap: spacing.md,
  },
  consegnaLeft: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing.md, 
    flex: 1 
  },
  consegnaTitoloAttivo: { 
    fontSize: fs.md, 
    color: colors.primary,
    fontWeight: '600',
  },
  consegnaSotto: { 
    fontSize: fs.sm, 
    color: colors.textTertiary, 
    marginTop: spacing.xs 
  },
  consegnaRight: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing.md 
  },
  consegnaPrezzoAttivo: { 
    color: colors.primary, 
    fontWeight: '600',
    fontSize: fs.md,
  },

  rigaPagamento: { 
    flexDirection: 'row', 
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  rigaTotaleFinale: { 
    borderTopWidth: 0.5, 
    borderTopColor: colors.divider, 
    paddingTop: spacing.md, 
    marginTop: spacing.md,
    marginBottom: 0,
  },
  rigaLabel: { 
    fontSize: fs.md, 
    color: colors.textSecondary,
    fontWeight: '500',
  },
  rigaValoriWrapper: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'baseline',
  },
  prezzoValoreOriginale: {
    fontSize: fs.md,
    color: colors.textTertiary,
    fontWeight: '500',
    textDecorationLine: 'line-through',
  },
  rigaValore: { 
    fontSize: fs.lg, 
    color: colors.textPrimary,
    fontWeight: '600',
  },
  totaleLabel: { 
    fontSize: fs.lg, 
    fontWeight: '600', 
    color: colors.textPrimary,
  },
  totaleValore: { 
    fontSize: fs.xl6, 
    fontWeight: '700', 
    color: colors.primary,
    letterSpacing: -0.3,
  },

  infoPagamento: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: spacing.md, 
    backgroundColor: colors.primaryUltraLight, 
    borderRadius: radius.md, 
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  infoPagamentoText: { 
    fontSize: fs.sm, 
    color: colors.primary, 
    flex: 1, 
    lineHeight: 18,
    fontWeight: '500',
  },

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
  btnConferma: { 
    backgroundColor: colors.primary, 
    borderRadius: radius.lg, 
    padding: spacing.lg, 
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    ...shadows.md,
  },
  btnConfermaText: { 
    color: '#fff', 
    fontSize: fs.xl, 
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
