import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

const CONDIZIONI = ['Ottimo', 'Buono', 'Discreto', 'Usurato'];

export default function ModificaLibro() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [titoloLibro, setTitoloLibro] = useState('');
  const [autoreLibro, setAutoreLibro] = useState('');
  const [edizioneLibro, setEdizioneLibro] = useState('');
  const [materiaLibro, setMateriaLibro] = useState('');
  const [prezzoLibro, setPrezzoLibro] = useState('');
  const [noteLibro, setNoteLibro] = useState('');
  const [condizioneAttiva, setCondizioneAttiva] = useState('Ottimo');
  const [accettaOfferte, setAccettaOfferte] = useState(true);
  const [ritiroUni, setRitiroUni] = useState(true);
  const [spedizione, setSpedizione] = useState(false);
  const [fotoEsistenti, setFotoEsistenti] = useState<string[]>([]);
  const [fotoNuove, setFotoNuove] = useState<string[]>([]);
  const totFoto = fotoEsistenti.length + fotoNuove.length;

  useEffect(() => { if (id) caricaDati(); }, [id]);

  const caricaDati = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('libri').select('*').eq('id', id).single();
    if (error || !data) { Alert.alert('Errore', 'Impossibile caricare il libro'); router.back(); return; }
    setTitoloLibro(data.titolo || '');
    setAutoreLibro(data.autore || '');
    setEdizioneLibro(data.edizione || '');
    setMateriaLibro(data.materia || '');
    setPrezzoLibro(data.prezzo?.toString() || '');
    setNoteLibro(data.note || '');
    setCondizioneAttiva(data.condizione || 'Ottimo');
    setAccettaOfferte(data.accetta_offerte ?? true);
    setRitiroUni(data.ritiro_uni ?? true);
    setSpedizione(data.spedizione ?? false);
    setFotoEsistenti(data.foto_urls || (data.foto_url ? [data.foto_url] : []));
    setLoading(false);
  };

  const sceglieFoto = async () => {
    if (totFoto >= 3) { Alert.alert('Limite raggiunto', 'Puoi caricare massimo 3 foto'); return; }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permesso negato', 'Serve il permesso per accedere alle foto'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [3, 4], quality: 0.7 });
    if (!result.canceled) setFotoNuove([...fotoNuove, result.assets[0].uri]);
  };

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

  const salvaModifiche = async () => {
    if (!titoloLibro || !prezzoLibro) { Alert.alert('Attenzione', 'Titolo e prezzo sono obbligatori'); return; }
    setSalvando(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert('Errore', 'Devi essere loggato'); setSalvando(false); return; }
    const urlsNuove: string[] = [];
    for (const f of fotoNuove) { const url = await uploadFoto(f, user.id); if (url) urlsNuove.push(url); }
    const tutteleFoto = [...fotoEsistenti, ...urlsNuove];
    const { error } = await supabase.from('libri').update({
      titolo: titoloLibro, autore: autoreLibro, edizione: edizioneLibro, materia: materiaLibro,
      prezzo: parseFloat(prezzoLibro), condizione: condizioneAttiva, note: noteLibro,
      accetta_offerte: accettaOfferte, ritiro_uni: ritiroUni, spedizione,
      foto_url: tutteleFoto[0] || null, foto_urls: tutteleFoto.length > 0 ? tutteleFoto : null,
    }).eq('id', id);
    setSalvando(false);
    if (error) { Alert.alert('Errore', error.message); }
    else { Alert.alert('✅', 'Annuncio aggiornato!', [{ text: 'OK', onPress: () => router.back() }]); }
  };

  if (loading) return <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#1565C0" /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modifica annuncio</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>

        {/* Foto */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Foto del libro</Text>
          <Text style={styles.sezioneSubtitle}>Max 3 foto</Text>
          <View style={styles.fotoRow}>
            {fotoEsistenti.map((f, index) => (
              <View key={`esistente-${index}`} style={styles.fotoContainer}>
                <Image source={{ uri: f }} style={styles.fotoPreview} resizeMode="cover" />
                <TouchableOpacity style={styles.fotoRimuovi} onPress={() => setFotoEsistenti(fotoEsistenti.filter((_, i) => i !== index))}>
                  <Ionicons name="close-circle" size={22} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
            {fotoNuove.map((f, index) => (
              <View key={`nuova-${index}`} style={styles.fotoContainer}>
                <Image source={{ uri: f }} style={styles.fotoPreview} resizeMode="cover" />
                <TouchableOpacity style={styles.fotoRimuovi} onPress={() => setFotoNuove(fotoNuove.filter((_, i) => i !== index))}>
                  <Ionicons name="close-circle" size={22} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
            {totFoto < 3 && (
              <TouchableOpacity style={styles.fotoAggiungi} onPress={sceglieFoto}>
                <Ionicons name="camera-outline" size={24} color="#1565C0" />
                <Text style={styles.fotoAggiungiText}>Aggiungi</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Dati libro */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Dati del libro</Text>
          {[
            { label: 'Titolo', placeholder: 'Es. Analisi Matematica 1', value: titoloLibro, onChange: setTitoloLibro },
            { label: 'Autore', placeholder: 'Es. Bramanti, Pagani, Salsa', value: autoreLibro, onChange: setAutoreLibro },
            { label: 'Edizione', placeholder: 'Es. 2a edizione', value: edizioneLibro, onChange: setEdizioneLibro },
            { label: 'Materia / corso', placeholder: 'Es. Analisi Matematica 1', value: materiaLibro, onChange: setMateriaLibro },
          ].map((campo, i) => (
            <View key={i}>
              <Text style={styles.label}>{campo.label}</Text>
              <TextInput style={styles.inputText} placeholder={campo.placeholder} placeholderTextColor="#AEAEB2" value={campo.value} onChangeText={campo.onChange} />
            </View>
          ))}
        </View>

        {/* Condizione */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Condizione</Text>
          <View style={styles.condizioniRow}>
            {CONDIZIONI.map((c) => (
              <TouchableOpacity key={c} style={[styles.condizione, condizioneAttiva === c && styles.condizioneAttiva]} onPress={() => setCondizioneAttiva(c)}>
                <Text style={[styles.condizioneTesto, condizioneAttiva === c && styles.condizioneTestoAttivo]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Prezzo */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Prezzo</Text>
          <View style={styles.prezzoInput}>
            <Text style={styles.euro}>€</Text>
            <TextInput style={styles.prezzoTesto} placeholder="0" placeholderTextColor="#AEAEB2" keyboardType="numeric" value={prezzoLibro} onChangeText={setPrezzoLibro} />
          </View>
          <View style={styles.offertaRow}>
            <Text style={styles.offertaText}>Accetto offerte</Text>
            <TouchableOpacity style={[styles.toggle, accettaOfferte && styles.toggleAttivo]} onPress={() => setAccettaOfferte(!accettaOfferte)}>
              <View style={[styles.toggleThumb, accettaOfferte && styles.toggleThumbAttivo]} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Consegna */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Modalità di consegna</Text>
          <TouchableOpacity style={styles.checkRow} onPress={() => setRitiroUni(!ritiroUni)}>
            <View style={styles.checkLeft}>
              <Ionicons name="home-outline" size={15} color="#1565C0" />
              <Text style={styles.checkText}>Ritiro in università</Text>
            </View>
            <Ionicons name={ritiroUni ? 'checkbox' : 'square-outline'} size={22} color="#1565C0" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.checkRow} onPress={() => setSpedizione(!spedizione)}>
            <View style={styles.checkLeft}>
              <Ionicons name="arrow-forward-outline" size={15} color="#1565C0" />
              <Text style={styles.checkText}>Spedizione</Text>
            </View>
            <Ionicons name={spedizione ? 'checkbox' : 'square-outline'} size={22} color="#1565C0" />
          </TouchableOpacity>
        </View>

        {/* Note */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Note <Text style={styles.opzionale}>(opzionale)</Text></Text>
          <TextInput style={[styles.inputText, { height: 88, textAlignVertical: 'top' }]} placeholder="Es. Libro mai aperto..." placeholderTextColor="#AEAEB2" multiline value={noteLibro} onChangeText={setNoteLibro} />
        </View>

        <TouchableOpacity style={[styles.btnSalva, salvando && { opacity: 0.7 }]} onPress={salvaModifiche} disabled={salvando} activeOpacity={0.8}>
          <Text style={styles.btnSalvaText}>{salvando ? 'Salvataggio...' : 'Salva modifiche'}</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: '#1565C0',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  sezione: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sezioneTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E', marginBottom: 4 },
  sezioneSubtitle: { fontSize: 12, color: '#8E8E93', marginBottom: 12 },
  opzionale: { color: '#AEAEB2', fontWeight: '400', fontSize: 13 },
  label: { fontSize: 13, fontWeight: '500', color: '#6E6E73', marginTop: 12, marginBottom: 6 },
  fotoRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  fotoContainer: { position: 'relative' },
  fotoPreview: { width: 84, height: 106, borderRadius: 10 },
  fotoRimuovi: { position: 'absolute', top: -8, right: -8 },
  fotoAggiungi: { width: 84, height: 106, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#1565C0', borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: '#F0F4FF' },
  fotoAggiungiText: { fontSize: 11, color: '#1565C0', fontWeight: '500' },
  inputText: { backgroundColor: '#F2F2F7', borderRadius: 10, padding: 12, fontSize: 15, color: '#1C1C1E' },
  condizioniRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  condizione: { borderWidth: 1.5, borderColor: '#1565C0', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  condizioneAttiva: { backgroundColor: '#1565C0' },
  condizioneTesto: { fontSize: 13, color: '#1565C0', fontWeight: '500' },
  condizioneTestoAttivo: { color: '#FFFFFF' },
  prezzoInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 10, padding: 12, marginBottom: 10, gap: 6 },
  euro: { fontSize: 20, fontWeight: '700', color: '#1565C0' },
  prezzoTesto: { fontSize: 20, fontWeight: '600', color: '#1C1C1E', flex: 1 },
  offertaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  offertaText: { fontSize: 14, color: '#1C1C1E' },
  toggle: { width: 40, height: 22, backgroundColor: '#E5E5EA', borderRadius: 11, justifyContent: 'center', paddingHorizontal: 2 },
  toggleAttivo: { backgroundColor: '#1565C0' },
  toggleThumb: { width: 18, height: 18, backgroundColor: '#FFFFFF', borderRadius: 9 },
  toggleThumbAttivo: { alignSelf: 'flex-end' },
  checkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  checkLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkText: { fontSize: 14, color: '#1C1C1E' },
  btnSalva: { backgroundColor: '#1565C0', borderRadius: 14, padding: 16, alignItems: 'center', shadowColor: '#1565C0', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 5 },
  btnSalvaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
