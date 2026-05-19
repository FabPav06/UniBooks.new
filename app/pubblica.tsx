import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  Alert, Image, Modal, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View, Platform
} from 'react-native';
import { supabase } from '../supabase';

const CONDIZIONI = ['Ottimo', 'Buono', 'Discreto', 'Usurato'];
const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const CARD = '#FFFFFF';
const TESTO = '#1C1C1E';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';

export default function Pubblica() {
  const [condizioneAttiva, setCondizioneAttiva] = useState('Ottimo');
  const [accettaOfferte, setAccettaOfferte] = useState(true);
  const [scambioUni, setScambioUni] = useState(true);
  const [titoloLibro, setTitoloLibro] = useState('');
  const [autoreLibro, setAutoreLibro] = useState('');
  const [edizioneLibro, setEdizioneLibro] = useState('');
  const [materiaLibro, setMateriaLibro] = useState('');
  const [prezzoLibro, setPrezzoLibro] = useState('');
  const [noteLibro, setNoteLibro] = useState('');
  const [isbnLibro, setIsbnLibro] = useState('');
  const [foto, setFoto] = useState<string[]>([]);
  const [universitaUtente, setUniversitaUtente] = useState('');
  const [facoltaUtente, setFacoltaUtente] = useState('');
  const [pubblicando, setPubblicando] = useState(false);

  // Modale materia
  const [mostraModaleMateria, setMostraModaleMateria] = useState(false);
  const [listaMaterie, setListaMaterie] = useState<string[]>([]);
  const [ricercaMateria, setRicercaMateria] = useState('');
  const [materieFiltrate, setMaterieFiltrate] = useState<string[]>([]);
  const [caricandoMaterie, setCaricandoMaterie] = useState(false);

  useEffect(() => { caricaProfilo(); }, []);

  const caricaProfilo = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('utenti').select('universita, facolta').eq('id', user.id).single();
    setUniversitaUtente(data?.universita || '');
    setFacoltaUtente(data?.facolta || '');
  };

  // ── Modale materia ────────────────────────────────────────────────────────
  const apriModaleMateria = async () => {
    setMostraModaleMateria(true);
    setRicercaMateria('');
    if (listaMaterie.length > 0) {
      setMaterieFiltrate(listaMaterie);
      return;
    }
    setCaricandoMaterie(true);
    const { data } = await supabase
      .from('materie_seed')
      .select('materia')
      .eq('universita', universitaUtente)
      .order('materia');
    const materie = [...new Set((data || []).map((d: any) => d.materia as string))].sort();
    setListaMaterie(materie);
    setMaterieFiltrate(materie);
    setCaricandoMaterie(false);
  };

  const onCercaMateria = (testo: string) => {
    setRicercaMateria(testo);
    if (!testo.trim()) { setMaterieFiltrate(listaMaterie); return; }
    setMaterieFiltrate(listaMaterie.filter(m => m.toLowerCase().includes(testo.toLowerCase())));
  };

  const selezionaMateria = (materia: string) => {
    setMateriaLibro(materia);
    setMostraModaleMateria(false);
    setRicercaMateria('');
  };

  const aggiungiMateriaNuova = async () => {
    const nuova = ricercaMateria.trim();
    if (!nuova || nuova.length < 3) return;
    setMateriaLibro(nuova);
    setMostraModaleMateria(false);
    setRicercaMateria('');
    // Salva in materie_seed per i prossimi utenti
    await supabase.from('materie_seed').insert({
      materia: nuova,
      universita: universitaUtente,
      corso: facoltaUtente || null,
      livello: 'triennale',
    });
  };

  // ── Foto ──────────────────────────────────────────────────────────────────
  const sceglieFotoGalleria = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permesso negato', 'Serve il permesso per accedere alle foto'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as any,
      allowsEditing: false,
      quality: 0.8,
    });
    if (!result.canceled) setFoto(prev => [...prev, result.assets[0].uri]);
  };

  const sceglieFotoCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permesso negato', 'Serve il permesso per usare la fotocamera'); return; }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'] as any,
      allowsEditing: false,
      quality: 0.8,
    });
    if (!result.canceled) setFoto(prev => [...prev, result.assets[0].uri]);
  };

  const mostraOpzioniFoto = () => {
    if (foto.length >= 3) { Alert.alert('Limite raggiunto', 'Puoi caricare massimo 3 foto'); return; }
    Alert.alert('Aggiungi foto', 'Scegli la fonte', [
      { text: 'Fotocamera', onPress: sceglieFotoCamera },
      { text: 'Galleria', onPress: sceglieFotoGalleria },
      { text: 'Annulla', style: 'cancel' },
    ]);
  };

  const rimuoviFoto = (index: number) => setFoto(foto.filter((_, i) => i !== index));

  // ── Upload e pubblicazione ────────────────────────────────────────────────
  const uploadFoto = async (uri: string, userId: string): Promise<string | null> => {
    const ext = uri.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`;
    const formData = new FormData();
    formData.append('file', { uri, name: fileName, type: `image/${ext}` } as any);
    const { error } = await supabase.storage.from('libri').upload(fileName, formData, { contentType: 'multipart/form-data', upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from('libri').getPublicUrl(fileName);
    return data.publicUrl;
  };

  const pubblicaLibro = async () => {
    if (!titoloLibro || !prezzoLibro) { Alert.alert('Attenzione', 'Titolo e prezzo sono obbligatori'); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert('Errore', 'Devi essere loggato per pubblicare'); return; }
    setPubblicando(true);
    let fotoUrls: string[] = [];
    for (const f of foto) { const url = await uploadFoto(f, user.id); if (url) fotoUrls.push(url); }
    const { error } = await supabase.from('libri').insert({
      titolo: titoloLibro, autore: autoreLibro, edizione: edizioneLibro, materia: materiaLibro,
      prezzo: parseFloat(prezzoLibro), condizione: condizioneAttiva, note: noteLibro,
      accetta_offerte: accettaOfferte, ritiro_uni: scambioUni, spedizione: false,
      venditore_id: user.id, foto_url: fotoUrls[0] || null, foto_urls: fotoUrls.length > 0 ? fotoUrls : null,
    });
    setPubblicando(false);
    if (error) { Alert.alert('Errore', error.message); }
    else {
      Alert.alert('Successo! 🎉', 'Libro pubblicato correttamente!');
      setTitoloLibro(''); setAutoreLibro(''); setEdizioneLibro(''); setMateriaLibro('');
      setPrezzoLibro(''); setNoteLibro(''); setFoto([]); setIsbnLibro('');
      setCondizioneAttiva('Ottimo'); setAccettaOfferte(true); setScambioUni(true);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pubblica annuncio</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110, gap: 12 }} keyboardShouldPersistTaps="handled">

        {/* Foto */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Foto del libro</Text>
          <Text style={styles.sezioneSubtitle}>Fino a 3 foto · Fotocamera o galleria</Text>
          <View style={styles.fotoRow}>
            {foto.map((f, index) => (
              <View key={index} style={styles.fotoContainer}>
                <Image source={{ uri: f }} style={styles.fotoPreview} resizeMode="cover" />
                <TouchableOpacity style={styles.fotoRimuovi} onPress={() => rimuoviFoto(index)}>
                  <Ionicons name="close-circle" size={22} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
            {foto.length < 3 && (
              <TouchableOpacity style={styles.fotoAggiungi} onPress={mostraOpzioniFoto} activeOpacity={0.7}>
                <Ionicons name="camera-outline" size={24} color={BLU} />
                <Text style={styles.fotoAggiungiText}>Aggiungi</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Dati libro */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Dati del libro</Text>

          <Text style={styles.label}>ISBN <Text style={styles.opzionale}>(opzionale)</Text></Text>
          <TextInput style={styles.inputText} placeholder="Es. 9788808064042"
            placeholderTextColor={TESTO3} value={isbnLibro} onChangeText={setIsbnLibro} keyboardType="numeric" />

          <Text style={styles.label}>Titolo *</Text>
          <TextInput style={styles.inputText} placeholder="Es. Analisi Matematica 1"
            placeholderTextColor={TESTO3} value={titoloLibro} onChangeText={setTitoloLibro} />

          <Text style={styles.label}>Autore</Text>
          <TextInput style={styles.inputText} placeholder="Es. Bramanti, Pagani, Salsa"
            placeholderTextColor={TESTO3} value={autoreLibro} onChangeText={setAutoreLibro} />

          <Text style={styles.label}>Edizione</Text>
          <TextInput style={styles.inputText} placeholder="Es. 3a edizione"
            placeholderTextColor={TESTO3} value={edizioneLibro} onChangeText={setEdizioneLibro} />
        </View>

        {/* Materia */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Materia / corso</Text>
          <Text style={styles.sezioneSubtitle}>Scegli dalla lista della tua università</Text>
          <TouchableOpacity
            style={[styles.materiaSelector, materiaLibro && styles.materiaSelectorAttivo]}
            onPress={apriModaleMateria}
            activeOpacity={0.7}
          >
            <Ionicons name="book-outline" size={16} color={materiaLibro ? BLU : TESTO3} />
            <Text style={[styles.materiaSelectorText, materiaLibro && styles.materiaSelectorTextAttivo]}>
              {materiaLibro || 'Seleziona materia...'}
            </Text>
            <Ionicons name="chevron-down" size={16} color={materiaLibro ? BLU : TESTO3} />
          </TouchableOpacity>
        </View>

        {/* Condizione */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Condizione</Text>
          <View style={styles.condizioniRow}>
            {CONDIZIONI.map((c) => (
              <TouchableOpacity key={c}
                style={[styles.condizione, condizioneAttiva === c && styles.condizioneAttiva]}
                onPress={() => setCondizioneAttiva(c)}>
                <Text style={[styles.condizioneTesto, condizioneAttiva === c && styles.condizioneTestoAttivo]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Prezzo */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Prezzo *</Text>
          <View style={styles.prezzoInput}>
            <Text style={styles.euro}>€</Text>
            <TextInput style={styles.prezzoTesto} placeholder="0" placeholderTextColor={TESTO3}
              keyboardType="numeric" value={prezzoLibro} onChangeText={setPrezzoLibro} />
          </View>
          <View style={styles.suggerimento}>
            <Ionicons name="information-circle-outline" size={13} color={BLU} />
            <Text style={styles.suggerimentoText}>Libri simili venduti a €15–€22. Prezzo suggerito: €18</Text>
          </View>
          <View style={styles.offertaRow}>
            <Text style={styles.offertaText}>Accetto offerte</Text>
            <TouchableOpacity style={[styles.toggle, accettaOfferte && styles.toggleAttivo]}
              onPress={() => setAccettaOfferte(!accettaOfferte)}>
              <View style={[styles.toggleThumb, accettaOfferte && styles.toggleThumbAttivo]} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Consegna */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Modalità di consegna</Text>
          <TouchableOpacity style={styles.checkRow} onPress={() => setScambioUni(!scambioUni)}>
            <View style={styles.checkLeft}>
              <Ionicons name="school-outline" size={15} color={BLU} />
              <Text style={styles.checkText}>Scambio in università</Text>
            </View>
            <Ionicons name={scambioUni ? 'checkbox' : 'square-outline'} size={22} color={BLU} />
          </TouchableOpacity>
        </View>

        {/* Note */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Note <Text style={styles.opzionale}>(opzionale)</Text></Text>
          <TextInput style={[styles.inputText, { height: 88, textAlignVertical: 'top' }]}
            placeholder="Es. Libro mai aperto, ha ancora i post-it..."
            placeholderTextColor={TESTO3} multiline value={noteLibro} onChangeText={setNoteLibro} />
        </View>

        <TouchableOpacity
          style={[styles.btnPubblica, pubblicando && { opacity: 0.7 }]}
          onPress={pubblicaLibro} disabled={pubblicando} activeOpacity={0.8}>
          <Text style={styles.btnPubblicaText}>{pubblicando ? 'Pubblicazione...' : 'Pubblica annuncio'}</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── Modale selezione materia ──────────────────────────────────────── */}
      <Modal visible={mostraModaleMateria} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setMostraModaleMateria(false)}>
        <View style={styles.modaleContainer}>
          {/* Header modale */}
          <View style={styles.modaleHeader}>
            <Text style={styles.modaleTitolo}>Seleziona materia</Text>
            <TouchableOpacity onPress={() => setMostraModaleMateria(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={24} color={TESTO} />
            </TouchableOpacity>
          </View>

          {/* Barra ricerca */}
          <View style={styles.modaleSearchBar}>
            <Ionicons name="search-outline" size={16} color={TESTO3} />
            <TextInput
              style={styles.modaleSearchInput}
              placeholder="Cerca materia..."
              placeholderTextColor={TESTO3}
              value={ricercaMateria}
              onChangeText={onCercaMateria}
              autoFocus
              autoCorrect={false}
            />
            {ricercaMateria.length > 0 && (
              <TouchableOpacity onPress={() => onCercaMateria('')}>
                <Ionicons name="close-circle" size={16} color={TESTO3} />
              </TouchableOpacity>
            )}
          </View>

          {/* Lista materie */}
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
            {caricandoMaterie ? (
              <View style={styles.modaleLoading}>
                <Text style={styles.modaleLoadingText}>Caricamento materie...</Text>
              </View>
            ) : (
              <>
                {materieFiltrate.map((materia, index) => (
                  <TouchableOpacity
                    key={materia}
                    style={[styles.modaleItem, index < materieFiltrate.length - 1 && styles.modaleItemBorder,
                      materiaLibro === materia && styles.modaleItemAttivo]}
                    onPress={() => selezionaMateria(materia)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.modaleItemText, materiaLibro === materia && styles.modaleItemTextAttivo]}>
                      {materia}
                    </Text>
                    {materiaLibro === materia && <Ionicons name="checkmark-circle-sharp" size={20} color={BLU} />}
                  </TouchableOpacity>
                ))}

                {/* Opzione materia non presente */}
                <TouchableOpacity
                  style={styles.modaleItemNonPresente}
                  onPress={aggiungiMateriaNuova}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add-circle-outline" size={18} color={BLU} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modaleItemNonPresenteText}>
                      {ricercaMateria.trim().length >= 3
                        ? `Aggiungi "${ricercaMateria.trim()}"`
                        : 'La mia materia non è presente'}
                    </Text>
                    {ricercaMateria.trim().length >= 3 && (
                      <Text style={styles.modaleItemNonPresenteSub}>
                        Verrà aggiunta al database per i prossimi utenti
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: SFONDO },
  header: { backgroundColor: BLU, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', letterSpacing: 0.3 },
  sezione: {
    backgroundColor: CARD, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  sezioneTitle: { fontSize: 15, fontWeight: '600', color: TESTO, marginBottom: 4 },
  sezioneSubtitle: { fontSize: 12, color: TESTO2, marginBottom: 12 },
  opzionale: { color: TESTO3, fontWeight: '400', fontSize: 13 },
  label: { fontSize: 13, fontWeight: '500', color: TESTO2, marginTop: 12, marginBottom: 6 },

  // Foto
  fotoRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  fotoContainer: { position: 'relative' },
  fotoPreview: { width: 84, height: 106, borderRadius: 10 },
  fotoRimuovi: { position: 'absolute', top: -8, right: -8 },
  fotoAggiungi: {
    width: 84, height: 106, borderWidth: 1.5, borderStyle: 'dashed', borderColor: BLU,
    borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: '#F0F4FF',
  },
  fotoAggiungiText: { fontSize: 11, color: BLU, fontWeight: '500' },

  // Input
  inputText: { backgroundColor: SFONDO, borderRadius: 10, padding: 12, fontSize: 15, color: TESTO },

  // Materia selector
  materiaSelector: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: SFONDO, borderRadius: 10, padding: 12,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  materiaSelectorAttivo: { borderColor: BLU, backgroundColor: BLU_LIGHT },
  materiaSelectorText: { flex: 1, fontSize: 15, color: TESTO3 },
  materiaSelectorTextAttivo: { color: BLU, fontWeight: '500' },

  // Condizioni
  condizioniRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  condizione: { borderWidth: 1.5, borderColor: BLU, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  condizioneAttiva: { backgroundColor: BLU },
  condizioneTesto: { fontSize: 13, color: BLU, fontWeight: '500' },
  condizioneTestoAttivo: { color: '#FFFFFF' },

  // Prezzo
  prezzoInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: SFONDO, borderRadius: 10, padding: 12, marginBottom: 10, gap: 6 },
  euro: { fontSize: 20, fontWeight: '700', color: BLU },
  prezzoTesto: { fontSize: 20, fontWeight: '600', color: TESTO, flex: 1 },
  suggerimento: { backgroundColor: BLU_LIGHT, borderRadius: 10, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  suggerimentoText: { fontSize: 12, color: BLU, flex: 1 },
  offertaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  offertaText: { fontSize: 14, color: TESTO },
  toggle: { width: 40, height: 22, backgroundColor: '#E5E5EA', borderRadius: 11, justifyContent: 'center', paddingHorizontal: 2 },
  toggleAttivo: { backgroundColor: BLU },
  toggleThumb: { width: 18, height: 18, backgroundColor: '#FFFFFF', borderRadius: 9 },
  toggleThumbAttivo: { alignSelf: 'flex-end' },
  checkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  checkLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkText: { fontSize: 14, color: TESTO },

  // Bottone pubblica
  btnPubblica: {
    backgroundColor: BLU, borderRadius: 14, padding: 16, alignItems: 'center',
    shadowColor: BLU, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 5,
  },
  btnPubblicaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },

  // Modale materia
  modaleContainer: { flex: 1, backgroundColor: SFONDO },
  modaleHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingBottom: 16,
    backgroundColor: CARD, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(60,60,67,0.12)',
  },
  modaleTitolo: { fontSize: 18, fontWeight: '700', color: TESTO },
  modaleSearchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: CARD, marginHorizontal: 16, marginVertical: 12,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  modaleSearchInput: { flex: 1, fontSize: 15, color: TESTO },
  modaleLoading: { padding: 24, alignItems: 'center' },
  modaleLoadingText: { color: TESTO3, fontSize: 14 },
  modaleItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 20,
    backgroundColor: CARD,
  },
  modaleItemBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(60,60,67,0.08)' },
  modaleItemAttivo: { backgroundColor: BLU_LIGHT },
  modaleItemText: { fontSize: 15, color: TESTO },
  modaleItemTextAttivo: { color: BLU, fontWeight: '500' },
  modaleItemNonPresente: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 16, paddingHorizontal: 20,
    backgroundColor: CARD, marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(60,60,67,0.12)',
  },
  modaleItemNonPresenteText: { fontSize: 15, color: BLU, fontWeight: '500' },
  modaleItemNonPresenteSub: { fontSize: 12, color: TESTO2, marginTop: 2 },
});
