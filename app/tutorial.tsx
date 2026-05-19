import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  Animated, Dimensions, StyleSheet, Text,
  TouchableOpacity, View
} from 'react-native';
import { supabase } from '../supabase';

const { width } = Dimensions.get('window');

const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';

const SLIDE = [
  {
    id: '1',
    icona: 'book' as const,
    coloreIcona: BLU,
    coloreSfondoIcona: BLU_LIGHT,
    titolo: (nome: string) => nome ? `Ciao ${nome}! 👋` : 'Benvenuto! 👋',
    sottotitolo: 'UniBooks',
    testo: 'Il marketplace pensato apposta per gli studenti universitari italiani.',
  },
  {
    id: '2',
    icona: 'storefront' as const,
    coloreIcona: '#007AFF',
    coloreSfondoIcona: '#E5F0FF',
    titolo: () => 'Compra',
    sottotitolo: 'Risparmia sui libri',
    testo: 'Trova i libri giusti nella tua università a prezzi accessibili, dai tuoi colleghi.',
  },
  {
    id: '3',
    icona: 'pricetag' as const,
    coloreIcona: '#34C759',
    coloreSfondoIcona: '#E5F9ED',
    titolo: () => 'Vendi',
    sottotitolo: 'Guadagna dai tuoi libri',
    testo: 'Pubblica un annuncio in due minuti e dai nuova vita ai libri che non usi più.',
  },
  {
    id: '4',
    icona: 'chatbubble-ellipses' as const,
    coloreIcona: '#FF9500',
    coloreSfondoIcona: '#FFF3E0',
    titolo: () => 'Tratta',
    sottotitolo: 'Direttamente in app',
    testo: 'Chatta, fai offerte e accordati sul prezzo in modo semplice e veloce.',
  },
];

export default function Tutorial({ nome, onComplete }: { nome: string; onComplete: () => void }) {
  const [indice, setIndice] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacita = useRef(new Animated.Value(1)).current;
  const scalaIcona = useRef(new Animated.Value(1)).current;

  const completaTutorial = async () => {
    // Retry loop: aspetta che la riga utente esista prima di aggiornare
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { onComplete(); return; }

    let tentativi = 0;
    const aggiorna = async (): Promise<void> => {
      tentativi++;
      const { data, error } = await supabase
        .from('utenti')
        .update({ tutorial_completato: true })
        .eq('id', user.id)
        .select('id')
        .single();

      if (error || !data) {
        // La riga non esiste ancora — riprova fino a 10 volte ogni 500ms
        if (tentativi < 10) {
          await new Promise(r => setTimeout(r, 500));
          return aggiorna();
        }
      }
      onComplete();
    };

    await aggiorna();
  };

  const animaSlide = (nuovoIndice: number) => {
    // Scala icona verso il basso poi torna su
    Animated.sequence([
      Animated.timing(scalaIcona, { toValue: 0.85, duration: 100, useNativeDriver: true }),
      Animated.timing(scalaIcona, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    // Fade out → cambia → fade in
    Animated.timing(opacita, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setIndice(nuovoIndice);
      translateX.setValue(30);
      Animated.parallel([
        Animated.timing(opacita, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true, speed: 20, bounciness: 4 }),
      ]).start();
    });
  };

  const avanti = () => {
    if (indice < SLIDE.length - 1) {
      animaSlide(indice + 1);
    } else {
      completaTutorial();
    }
  };

  const slide = SLIDE[indice];

  return (
    <View style={styles.container}>
      {/* Pulsante Salta */}
      <TouchableOpacity style={styles.saltaBtn} onPress={completaTutorial} activeOpacity={0.6}>
        <Text style={styles.saltaText}>Salta</Text>
      </TouchableOpacity>

      {/* Contenuto slide */}
      <Animated.View style={[styles.slideContent, { opacity: opacita, transform: [{ translateX }] }]}>
        {/* Icona */}
        <Animated.View style={[styles.iconaWrapper, { backgroundColor: slide.coloreSfondoIcona, transform: [{ scale: scalaIcona }] }]}>
          <Ionicons name={slide.icona} size={72} color={slide.coloreIcona} />
        </Animated.View>

        {/* Testi */}
        <Text style={styles.sottotitolo}>{slide.sottotitolo}</Text>
        <Text style={styles.titolo}>{slide.titolo(nome)}</Text>
        <Text style={styles.testo}>{slide.testo}</Text>
      </Animated.View>

      {/* Pallini indicatore */}
      <View style={styles.pallini}>
        {SLIDE.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => i < indice ? animaSlide(i) : undefined} activeOpacity={0.7}>
            <Animated.View style={[styles.pallino, i === indice && styles.pallinoAttivo]} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Bottone avanti */}
      <TouchableOpacity style={styles.btnAvanti} onPress={avanti} activeOpacity={0.85}>
        <Text style={styles.btnAvantiText}>
          {indice === SLIDE.length - 1 ? 'Inizia a usare UniBooks' : 'Continua'}
        </Text>
        {indice < SLIDE.length - 1 && (
          <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
        )}
      </TouchableOpacity>

      <View style={{ height: 48 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SFONDO,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  saltaBtn: {
    position: 'absolute',
    top: 60,
    right: 24,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: 'rgba(60,60,67,0.08)',
    borderRadius: 20,
  },
  saltaText: { color: TESTO2, fontSize: 14, fontWeight: '500' },

  slideContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },

  iconaWrapper: {
    width: 148,
    height: 148,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },

  sottotitolo: {
    fontSize: 13,
    fontWeight: '600',
    color: BLU,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  titolo: {
    fontSize: 30,
    fontWeight: '700',
    color: TESTO,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.2,
    lineHeight: 36,
  },
  testo: {
    fontSize: 16,
    color: TESTO2,
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 300,
  },

  pallini: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  pallino: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(60,60,67,0.15)',
  },
  pallinoAttivo: {
    width: 28,
    backgroundColor: BLU,
    borderRadius: 4,
  },

  btnAvanti: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLU,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    shadowColor: BLU,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 16,
  },
  btnAvantiText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
