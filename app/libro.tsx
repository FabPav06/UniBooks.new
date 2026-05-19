import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Dimensions, FlatList,
  Image, Platform, ScrollView, StyleSheet, Text,
  TouchableOpacity, View
} from 'react-native';
import ImageView from 'react-native-image-viewing';
import { supabase } from '../supabase';
import { fs } from '../theme';

const { width } = Dimensions.get('window');

const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const CARD = '#FFFFFF';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';
const DIVIDER = 'rgba(60,60,67,0.12)';

export default function Libro() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [libro, setLibro] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [fotoIndex, setFotoIndex] = useState(0);
  const [fotoAperta, setFotoAperta] = useState(false);
  const [fotoSelezionata, setFotoSelezionata] = useState(0);
  const [salvato, setSalvato] = useState(false);
  const [sonoIlVenditore, setSonoIlVenditore] = useState(false);

  useEffect(() => { if (id) caricaLibro(); }, [id]);

  const caricaLibro = async () => {
    setLoading(true);
    setSonoIlVenditore(false);
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('libri')
      .select('*, utenti(id, nome, nickname, universita, facolta)')
      .eq('id', id)
      .single();
    if (error) { console.log('Errore:', error.message); }
    else {
      setLibro(data);
      if (user && data.venditore_id === user.id) setSonoIlVenditore(true);
      if (user?.id !== data?.venditore_id) {
        await supabase.rpc('incrementa_visualizzazioni', { libro_id: id });
        const { data: aggiornato } = await supabase.from('libri').select('visualizzazioni').eq('id', id).single();
        if (aggiornato) setLibro({ ...data, visualizzazioni: aggiornato.visualizzazioni });
      }
    }
    await controllaSalvato();
    setLoading(false);
  };

  const controllaSalvato = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('salvati').select('id').eq('utente_id', user.id).eq('libro_id', id).single();
    setSalvato(!!data);
  };

  const toggleSalvato = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (salvato) {
      await supabase.from('salvati').delete().eq('utente_id', user.id).eq('libro_id', id);
      setSalvato(false);
    } else {
      await supabase.from('salvati').insert({ utente_id: user.id, libro_id: id });
      setSalvato(true);
    }
  };

  const eliminaAnnuncio = () => {
    Alert.alert('Elimina annuncio', 'Sei sicuro di voler eliminare questo annuncio?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: async () => {
        await supabase.from('libri').delete().eq('id', id);
        router.back();
      }},
    ]);
  };

  if (loading) return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={BLU} />
    </View>
  );

  if (!libro) return (
    <View style={styles.loadingContainer}>
      <Text style={{ color: TESTO2 }}>Libro non trovato</Text>
    </View>
  );

  const foto = libro.foto_urls || (libro.foto_url ? [libro.foto_url] : []);
  const fotoPerViewer = foto.map((uri: string) => ({ uri }));

  return (
    <View style={styles.container}>

      {/* Header traslucido Apple-style */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color={BLU} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scheda libro</Text>
        {!sonoIlVenditore ? (
          <TouchableOpacity style={styles.headerBtn} onPress={toggleSalvato} activeOpacity={0.7}>
            <Ionicons name={salvato ? 'heart' : 'heart-outline'} size={20} color={salvato ? '#FF3B30' : BLU} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 36 }} />
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

        {/* Foto */}
        {foto.length > 0 ? (
          <View style={styles.fotoContainer}>
            <FlatList
              data={foto}
              horizontal pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setFotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
              keyExtractor={(_, i) => i.toString()}
              renderItem={({ item, index }) => (
                <TouchableOpacity activeOpacity={0.95} onPress={() => { setFotoSelezionata(index); setFotoAperta(true); }}>
                  <Image source={{ uri: item }} style={{ width, height: 280 }} resizeMode="cover" />
                </TouchableOpacity>
              )}
            />
            {foto.length > 1 && (
              <View style={styles.fotoIndicatori}>
                {foto.map((_: any, i: number) => (
                  <View key={i} style={[styles.indicatore, i === fotoIndex && styles.indicatoreAttivo]} />
                ))}
              </View>
            )}
            <View style={styles.badgeTempo}>
              <Text style={styles.badgeTempoText}>{new Date(libro.created_at).toLocaleDateString('it-IT')}</Text>
            </View>
            <View style={styles.badgeIngrandisci}>
              <Ionicons name="expand-outline" size={11} color="#fff" />
              <Text style={styles.badgeTempoText}>Tocca per ingrandire</Text>
            </View>
          </View>
        ) : (
          <View style={styles.fotoVuota}>
            <Ionicons name="book-outline" size={56} color="rgba(255,255,255,0.6)" />
          </View>
        )}

        <ImageView images={fotoPerViewer} imageIndex={fotoSelezionata} visible={fotoAperta} onRequestClose={() => setFotoAperta(false)} />

        {/* Card info principale */}
        <View style={styles.cardPrincipale}>
          <View style={styles.rigaPrezzo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.titolo}>{libro.titolo}</Text>
              <Text style={styles.autore}>{libro.autore}{libro.edizione ? ` · ${libro.edizione}` : ''}</Text>
              <View style={styles.badgesRow}>
                {libro.condizione && (
                  <View style={styles.badgeGreen}>
                    <Text style={styles.badgeGreenText}>{libro.condizione}</Text>
                  </View>
                )}
                {libro.materia && (
                  <View style={styles.badgeBlue}>
                    <Text style={styles.badgeBlueText}>{libro.materia}</Text>
                  </View>
                )}
                {libro.utenti?.universita && (
                  <View style={styles.badgeGray}>
                    <Text style={styles.badgeGrayText}>{libro.utenti.universita}</Text>
                  </View>
                )}
              </View>
            </View>
            <Text style={styles.prezzo}>€{libro.prezzo}</Text>
          </View>
        </View>

        {/* Consegna */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CONSEGNA</Text>
          {libro.ritiro_uni && (
            <View style={styles.rigaIcona}>
              <View style={styles.iconaRound}>
                <Ionicons name="business-outline" size={14} color={BLU} />
              </View>
              <Text style={styles.rigaTesto}>Ritiro in università</Text>
            </View>
          )}
          {libro.spedizione && (
            <View style={styles.rigaIcona}>
              <View style={styles.iconaRound}>
                <Ionicons name="cube-outline" size={14} color={BLU} />
              </View>
              <Text style={styles.rigaTesto}>Spedizione disponibile</Text>
            </View>
          )}
          {!libro.ritiro_uni && !libro.spedizione && (
            <Text style={{ color: TESTO3, fontSize: fs.md }}>Nessuna modalità specificata</Text>
          )}
        </View>

        {/* Note */}
        {libro.note && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>NOTE DEL VENDITORE</Text>
            <Text style={styles.note}>"{libro.note}"</Text>
          </View>
        )}

        {/* Venditore */}
        {!sonoIlVenditore && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>VENDITORE</Text>
            <TouchableOpacity
              style={styles.venditoreRow}
              onPress={() => router.push({ pathname: '/profiloesterno', params: { id: libro.utenti?.id } })}
              activeOpacity={0.7}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{libro.utenti?.nome?.charAt(0).toUpperCase() || '?'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.venditoreName}>
                  {libro.utenti?.nome}
                  {libro.utenti?.nickname ? <Text style={styles.nickname}> @{libro.utenti.nickname}</Text> : null}
                </Text>
                <Text style={styles.venditoreUni}>{libro.utenti?.universita}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={TESTO3} />
            </TouchableOpacity>
          </View>
        )}

        {/* Stats venditore */}
        {sonoIlVenditore && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>STATISTICHE</Text>
            <View style={styles.rigaIcona}>
              <View style={styles.iconaRound}>
                <Ionicons name="eye-outline" size={14} color={TESTO2} />
              </View>
              <Text style={styles.rigaTesto}>{libro.visualizzazioni || 0} visualizzazioni</Text>
            </View>
          </View>
        )}

      </ScrollView>

      {/* Bottoni fissi in basso */}
      {sonoIlVenditore && (
        <View style={styles.bottoniBar}>
          <TouchableOpacity style={styles.btnElimina} onPress={eliminaAnnuncio} activeOpacity={0.8}>
            <Text style={styles.btnEliminaText}>Elimina</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnPrimario}
            onPress={() => router.push({ pathname: '/modificalibro', params: { id: libro.id } })}
            activeOpacity={0.8}
          >
            <Text style={styles.btnPrimarioText}>Modifica annuncio</Text>
          </TouchableOpacity>
        </View>
      )}

      {!sonoIlVenditore && (
        <View style={styles.bottoniBar}>
          <TouchableOpacity
            style={styles.btnSecondario}
            onPress={() => router.push({ pathname: '/chatsingola', params: { libro_id: libro.id, venditore_id: libro.venditore_id } })}
            activeOpacity={0.8}
          >
            <Ionicons name="chatbubble-outline" size={16} color={BLU} style={{ marginRight: 6 }} />
            <Text style={styles.btnSecondarioText}>Contatta</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnPrimario}
            onPress={() => router.push('/acquisto')}
            activeOpacity={0.8}
          >
            <Text style={styles.btnPrimarioText}>Acquista · €{libro.prezzo}</Text>
          </TouchableOpacity>
        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: SFONDO },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: SFONDO },

  // Header
  header: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 52 : 20,
    paddingHorizontal: 12, paddingBottom: 10,
    backgroundColor: 'rgba(242,242,247,0.92)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  headerBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(60,60,67,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: fs.lg, fontWeight: '600', color: TESTO },

  // Foto
  fotoContainer: { marginTop: Platform.OS === 'ios' ? 96 : 64, position: 'relative' },
  fotoVuota: {
    marginTop: Platform.OS === 'ios' ? 96 : 64,
    height: 240, backgroundColor: BLU,
    alignItems: 'center', justifyContent: 'center',
  },
  fotoIndicatori: {
    position: 'absolute', bottom: 12, width: '100%',
    flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  indicatore: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  indicatoreAttivo: { backgroundColor: '#fff', width: 20 },
  badgeTempo: {
    position: 'absolute', bottom: 10, left: 12,
    backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  badgeIngrandisci: {
    position: 'absolute', bottom: 10, right: 12,
    backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  badgeTempoText: { color: '#fff', fontSize: fs.sm },

  // Card principale
  cardPrincipale: {
    backgroundColor: CARD, marginHorizontal: 16, marginTop: 16,
    borderRadius: 18, padding: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  rigaPrezzo: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  titolo: { fontSize: fs.xl4, fontWeight: '700', color: TESTO, marginBottom: 4, lineHeight: 26 },
  autore: { fontSize: fs.md, color: TESTO2, marginBottom: 12 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badgeGreen: { backgroundColor: '#E5F9ED', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeGreenText: { fontSize: fs.sm, color: '#1B873F', fontWeight: '500' },
  badgeBlue: { backgroundColor: BLU_LIGHT, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeBlueText: { fontSize: fs.sm, color: BLU, fontWeight: '500' },
  badgeGray: { backgroundColor: 'rgba(60,60,67,0.08)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeGrayText: { fontSize: fs.sm, color: TESTO2 },
  prezzo: { fontSize: fs.xl7, fontWeight: '700', color: BLU },

  // Card generica
  card: {
    backgroundColor: CARD, marginHorizontal: 16, marginTop: 12,
    borderRadius: 18, padding: 18,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  cardLabel: {
    fontSize: 11, fontWeight: '600', color: TESTO3,
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12,
  },
  rigaIcona: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  iconaRound: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: BLU_LIGHT, alignItems: 'center', justifyContent: 'center',
  },
  rigaTesto: { fontSize: fs.md, color: TESTO },
  note: { fontSize: fs.md, color: TESTO2, lineHeight: 22, fontStyle: 'italic' },

  // Venditore
  venditoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: BLU, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: fs.lg, fontWeight: '600' },
  venditoreName: { fontSize: fs.lg, fontWeight: '600', color: TESTO },
  nickname: { fontWeight: '400', color: TESTO3 },
  venditoreUni: { fontSize: fs.sm, color: TESTO2, marginTop: 2 },

  // Bottoni basso
  bottoniBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', gap: 10,
    backgroundColor: 'rgba(242,242,247,0.96)',
    paddingHorizontal: 16, paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DIVIDER,
  },
  btnPrimario: {
    flex: 2, backgroundColor: BLU, borderRadius: 14,
    paddingVertical: 14, alignItems: 'center', justifyContent: 'center',
    shadowColor: BLU, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  btnPrimarioText: { color: '#fff', fontSize: fs.lg, fontWeight: '600' },
  btnSecondario: {
    flex: 1, borderWidth: 1.5, borderColor: BLU,
    borderRadius: 14, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: CARD,
  },
  btnSecondarioText: { color: BLU, fontSize: fs.lg, fontWeight: '600' },
  btnElimina: {
    flex: 1, backgroundColor: '#FFF0F0', borderRadius: 14,
    paddingVertical: 14, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,59,48,0.2)',
  },
  btnEliminaText: { color: '#FF3B30', fontSize: fs.lg, fontWeight: '600' },
});
