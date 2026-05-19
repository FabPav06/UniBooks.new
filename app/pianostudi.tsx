import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert,
  ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { supabase } from '../supabase';
import { fs } from '../theme';

// Numero di anni per tipo di laurea
const ANNI_PER_TIPO: Record<string, number> = {
  triennale: 3,
  magistrale: 2,
  master: 2,
  'ciclo unico 5 anni': 5,
  'ciclo unico 6 anni': 6,
};

function rilevaTipoCorso(facolta: string): string {
  const f = facolta?.toLowerCase() || '';
  if (f.includes('medicina') || f.includes('odontoiatr')) return 'ciclo unico 6 anni';
  if (f.includes('farmacia') || f.includes('veterinar') || f.includes('architettura') || f.includes('giurisprudenza')) return 'ciclo unico 5 anni';
  if (f.includes('magistrale') || f.includes('master')) return 'magistrale';
  return 'triennale';
}

export default function PianoStudi() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [utente, setUtente] = useState<any>(null);
  const [annoCorrente, setAnnoCorrente] = useState(1);
  const [nAnni, setNAnni] = useState(3);
  const [annoAperto, setAnnoAperto] = useState(1);
  // materie[anno] = ['Analisi 1', 'Fisica 1', ...]
  const [materie, setMaterie] = useState<Record<number, string[]>>({});
  const [nuovaMateria, setNuovaMateria] = useState<Record<number, string>>({});
  const [suggerimenti, setSuggerimenti] = useState<string[]>([]);
  const [annoSuggerimento, setAnnoSuggerimento] = useState<number | null>(null);

  useEffect(() => {
    carica();
  }, []);

  const carica = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: ut } = await supabase.from('utenti').select('*').eq('id', user.id).single();
    setUtente(ut);

    const ac = parseInt(String(ut?.anno)) || 1;
    setAnnoCorrente(ac);
    setAnnoAperto(ac);

    const tipo = rilevaTipoCorso(ut?.facolta || '');
    setNAnni(ANNI_PER_TIPO[tipo] || 3);

    const { data: piano } = await supabase
      .from('piano_studi')
      .select('*')
      .eq('utente_id', user.id)
      .order('anno', { ascending: true });

    const map: Record<number, string[]> = {};
    for (const row of piano || []) {
      if (!map[row.anno]) map[row.anno] = [];
      map[row.anno].push(row.materia);
    }
    setMaterie(map);
    setLoading(false);
  };

  const cercaSuggerimenti = async (testo: string, anno: number) => {
    if (testo.trim().length < 2) { setSuggerimenti([]); return; }
    const universita = utente?.universita;
    if (!universita) return;

    // Materie da piano_studi di altri utenti della stessa uni
    const { data: altriUtenti } = await supabase
      .from('utenti').select('id').eq('universita', universita).neq('id', utente.id);
    const altriIds = (altriUtenti || []).map((u: any) => u.id);

    let mattrovate: string[] = [];
    if (altriIds.length > 0) {
      const { data: pianoAltri } = await supabase
        .from('piano_studi').select('materia').in('utente_id', altriIds);
      mattrovate = (pianoAltri || []).map((p: any) => p.materia);
    }

    // Aggiungi anche materie seed
    const { data: seed } = await supabase
      .from('materie_seed').select('materia').eq('universita', universita);
    const seedMat = (seed || []).map((p: any) => p.materia);

    // Unisci, deduplicca, filtra per testo, escludi già presenti
    const giàPresenti = (materie[anno] || []).map(m => m.toLowerCase());
    const tutte = [...new Set([...mattrovate, ...seedMat])];
    const filtrate = tutte.filter(m =>
      m.toLowerCase().includes(testo.toLowerCase()) &&
      !giàPresenti.includes(m.toLowerCase())
    ).slice(0, 5);

    setSuggerimenti(filtrate);
    setAnnoSuggerimento(anno);
  };

  const aggiungiMateria = async (anno: number, testoOverride?: string) => {
    const testo = (testoOverride ?? nuovaMateria[anno])?.trim();
    if (!testo) return;
    if (materie[anno]?.map(m => m.toLowerCase()).includes(testo.toLowerCase())) {
      Alert.alert('Attenzione', 'Materia già presente');
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setNuovaMateria(prev => ({ ...prev, [anno]: '' }));

    const { error } = await supabase.from('piano_studi').insert({
      utente_id: user.id,
      materia: testo,
      anno,
    });

    if (error) {
      Alert.alert('Errore', error.message);
      setNuovaMateria(prev => ({ ...prev, [anno]: testo }));
      return;
    }

    setMaterie(prev => ({
      ...prev,
      [anno]: [...(prev[anno] || []), testo],
    }));
  };

  const rimuoviMateria = async (anno: number, materia: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('piano_studi')
      .delete()
      .eq('utente_id', user.id)
      .eq('anno', anno)
      .eq('materia', materia);

    if (error) { Alert.alert('Errore', error.message); return; }

    setMaterie(prev => ({
      ...prev,
      [anno]: (prev[anno] || []).filter(m => m !== materia),
    }));
  };

  if (loading) {
    return (
      <View style={s.loading}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Piano di studi</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 }}>

        {/* Info corso */}
        <View style={s.infoBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#1565C0" />
          <Text style={s.infoBannerText}>
            Aggiungi le materie di ogni anno. Il mercato mostrerà i filtri per le materie del tuo anno corrente ({annoCorrente}° anno).
          </Text>
        </View>

        {/* Un accordion per ogni anno */}
        {Array.from({ length: nAnni }, (_, i) => i + 1).map((anno) => {
          const isCorrente = anno === annoCorrente;
          const isAperto = anno === annoAperto;
          const mat = materie[anno] || [];

          return (
            <View key={anno} style={[s.annoCard, isCorrente && s.annoCardCorrente]}>
              {/* Intestazione anno */}
              <TouchableOpacity
                style={s.annoHeader}
                onPress={() => setAnnoAperto(isAperto ? 0 : anno)}
                activeOpacity={0.8}
              >
                <View style={s.annoHeaderLeft}>
                  <View style={[s.annoBadge, isCorrente && s.annoBadgeCorrente]}>
                    <Text style={[s.annoBadgeText, isCorrente && s.annoBadgeTextCorrente]}>
                      {anno}°
                    </Text>
                  </View>
                  <Text style={s.annoLabel}>
                    Anno{isCorrente ? ' (corrente)' : ''}
                  </Text>
                  {mat.length > 0 && (
                    <View style={s.countBadge}>
                      <Text style={s.countBadgeText}>{mat.length}</Text>
                    </View>
                  )}
                </View>
                <Ionicons
                  name={isAperto ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#8E8E93"
                />
              </TouchableOpacity>

              {/* Contenuto accordion */}
              {isAperto && (
                <View style={s.annoBody}>
                  {/* Lista materie */}
                  {mat.length === 0 ? (
                    <Text style={s.emptyMaterie}>Nessuna materia aggiunta</Text>
                  ) : (
                    <View style={s.chipRow}>
                      {mat.map((m) => (
                        <View key={m} style={s.chip}>
                          <Text style={s.chipText}>{m}</Text>
                          <TouchableOpacity onPress={() => rimuoviMateria(anno, m)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Ionicons name="close-circle" size={16} color="#8E8E93" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Input nuova materia */}
                  <View style={s.inputRow}>
                    <TextInput
                      style={s.input}
                      placeholder="Es. Analisi Matematica 1"
                      placeholderTextColor="#AEAEB2"
                      value={nuovaMateria[anno] || ''}
                      onChangeText={(t) => {
                        setNuovaMateria(prev => ({ ...prev, [anno]: t }));
                        cercaSuggerimenti(t, anno);
                      }}
                      onSubmitEditing={(e) => {
                        setSuggerimenti([]);
                        aggiungiMateria(anno, e.nativeEvent.text);
                      }}
                      returnKeyType="done"
                    />
                    <TouchableOpacity
                      style={[s.addBtn, !(nuovaMateria[anno]?.trim()) && s.addBtnDisabled]}
                      onPress={() => aggiungiMateria(anno)}
                      disabled={!nuovaMateria[anno]?.trim()}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="add" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>
                  {annoSuggerimento === anno && suggerimenti.length > 0 && (
                    <View style={s.suggerimentiBox}>
                      {suggerimenti.map((sug) => (
                        <TouchableOpacity
                          key={sug}
                          style={s.suggerimentoItem}
                          onPress={() => {
                            setSuggerimenti([]);
                            setNuovaMateria(prev => ({ ...prev, [anno]: '' }));
                            aggiungiMateria(anno, sug);
                          }}
                        >
                          <Ionicons name="search-outline" size={14} color="#8E8E93" />
                          <Text style={s.suggerimentoText}>{sug}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: '#1565C0',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { width: 36, alignItems: 'flex-start' },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  infoBanner: {
    backgroundColor: '#E8F0FE',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  infoBannerText: { flex: 1, fontSize: fs.sm, color: '#1565C0', lineHeight: 18 },
  annoCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E5EA',
  },
  annoCardCorrente: {
    borderColor: '#1565C0',
    borderWidth: 1.5,
  },
  annoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  annoHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  annoBadge: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center', justifyContent: 'center',
  },
  annoBadgeCorrente: { backgroundColor: '#1565C0' },
  annoBadgeText: { fontSize: fs.base, fontWeight: '700', color: '#8E8E93' },
  annoBadgeTextCorrente: { color: '#fff' },
  annoLabel: { fontSize: fs.base, fontWeight: '500', color: '#1C1C1E' },
  countBadge: {
    backgroundColor: '#E8F0FE', borderRadius: 10,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  countBadgeText: { fontSize: fs.xs, color: '#1565C0', fontWeight: '600' },
  annoBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5EA',
    paddingTop: 12,
  },
  emptyMaterie: { fontSize: fs.sm, color: '#AEAEB2', textAlign: 'center', paddingVertical: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#F2F2F7', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  chipText: { fontSize: fs.sm, color: '#1C1C1E', fontWeight: '500' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1, backgroundColor: '#F2F2F7', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
    fontSize: fs.base, color: '#1C1C1E',
  },
  addBtn: {
    backgroundColor: '#1565C0', borderRadius: 10,
    width: 42, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDisabled: { backgroundColor: '#C7C7CC' },
  suggerimentiBox: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
  },
  suggerimentoItem: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F2F2F7',
  },
  suggerimentoText: { fontSize: fs.base, color: '#1C1C1E' },
});
