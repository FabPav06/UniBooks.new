import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';
import { fs } from '../theme';

export default function Mercato() {
  const [materiaAttiva, setMateriaAttiva] = useState<string | null>(null);
  const [materie, setMaterie] = useState<string[]>([]);
  const [libri, setLibri] = useState<any[]>([]);
  const [libriFiltrati, setLibriFiltrati] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ricerca, setRicerca] = useState('');
  const [utente, setUtente] = useState<any>(null);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      caricaDati();
    }, [])
  );

  useEffect(() => {
    applicaFiltri(libri, utente);
  }, [libri, materiaAttiva, ricerca, utente]);

  const caricaDati = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let utenteCaricato = null;

      if (user) {
        const { data: utenteData } = await supabase
          .from('utenti')
          .select('*')
          .eq('id', user.id)
          .single();
        utenteCaricato = utenteData;
        setUtente(utenteData);

        // Carica materie anno corrente dal piano di studi
        if (utenteData?.anno) {
          const annoNumerico = parseInt(String(utenteData.anno));
          const { data: pianoData } = await supabase
            .from('piano_studi')
            .select('materia')
            .eq('utente_id', user.id)
            .eq('anno', annoNumerico);
          const mat = (pianoData || []).map((p: any) => p.materia).filter(Boolean);
          setMaterie(mat);
        }
      } else {
        setUtente(null);
      }

      const { data, error } = await supabase
        .from('libri')
        .select('*, utenti(nome, universita, facolta)')
        .eq('venduto', false)
        .order('created_at', { ascending: false });

      if (error) {
        setLibri([]);
        return;
      }
      const libriCaricati = data || [];
      setLibri(libriCaricati);
      console.log('libri totali:', libriCaricati.length, 'utente:', utenteCaricato?.nome, 'uni:', utenteCaricato?.universita);
      console.log('primo libro uni:', libriCaricati[0]?.utenti?.universita);
      applicaFiltri(libriCaricati, utenteCaricato);
    } finally {
      setLoading(false);
    }
  };

  const applicaFiltri = (libriInput?: any[], utenteInput?: any) => {
    const listaLibri = libriInput ?? libri;
    const utenteCorrente = utenteInput ?? utente;
    let risultati = [...listaLibri];

    // Escludi i propri libri
    if (utenteCorrente?.id) {
      risultati = risultati.filter(l => l.venditore_id !== utenteCorrente.id);
    }

    // Mostra solo libri della propria università
    if (utenteCorrente?.universita) {
      risultati = risultati.filter(l =>
        l.utenti?.universita?.toLowerCase() === utenteCorrente.universita.toLowerCase()
      );
    }

    // Ricerca testo
    if (ricerca.trim()) {
      const q = ricerca.toLowerCase();
      risultati = risultati.filter(l =>
        l.titolo?.toLowerCase().includes(q) ||
        l.autore?.toLowerCase().includes(q) ||
        l.materia?.toLowerCase().includes(q)
      );
    }

    // Filtro materia
    if (materiaAttiva) {
      risultati = risultati.filter(l =>
        l.materia?.toLowerCase() === materiaAttiva.toLowerCase()
      );
    }

    setLibriFiltrati(risultati);
  };

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>UniBooks</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color="#aaa" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cerca titolo, autore, materia..."
            placeholderTextColor="#aaa"
            value={ricerca}
            onChangeText={setRicerca}
          />
          {ricerca.length > 0 && (
            <TouchableOpacity onPress={() => setRicerca('')}>
              <Ionicons name="close-circle" size={16} color="#aaa" />
            </TouchableOpacity>
          )}
        </View>
        {materie.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtriContainer}>
            <TouchableOpacity
              style={[styles.filtro, materiaAttiva === null && styles.filtroAttivo]}
              onPress={() => setMateriaAttiva(null)}
            >
              <Text style={[styles.filtroTesto, materiaAttiva === null && styles.filtroTestoAttivo]}>
                Tutti
              </Text>
            </TouchableOpacity>
            {materie.map((materia) => (
              <TouchableOpacity
                key={materia}
                style={[styles.filtro, materiaAttiva === materia && styles.filtroAttivo]}
                onPress={() => setMateriaAttiva(materiaAttiva === materia ? null : materia)}
              >
                <Text style={[styles.filtroTesto, materiaAttiva === materia && styles.filtroTestoAttivo]}>
                  {materia}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.filtriContainer}>
            <Text style={styles.filtriHint}>Aggiungi materie al piano di studi per filtrare</Text>
          </View>
        )}
      </View>

      {/* Lista libri */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1565C0" />
          <Text style={styles.loadingText}>Caricamento libri...</Text>
        </View>
      ) : libriFiltrati.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={caricaDati} tintColor="#1565C0" />
          }
        >
          <Ionicons name="search-outline" size={48} color="#ccc" />
          <Text style={styles.emptyText}>
            {ricerca ? `Nessun risultato per "${ricerca}"` : 'Nessun libro disponibile'}
          </Text>
          <Text style={styles.emptySubText}>
            {ricerca ? 'Prova con un altro termine' : 'Sii il primo a pubblicare!'}
          </Text>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={caricaDati} tintColor="#1565C0" />
          }
        >
          {libriFiltrati.map((libro) => (
            <TouchableOpacity
              key={libro.id}
              style={styles.card}
              onPress={() => router.push({ pathname: '/libro', params: { id: libro.id } })}
            >
              <View style={styles.copertina}>
                {libro.foto_url ? (
                  <Image source={{ uri: libro.foto_url }} style={{ width: 52, height: 68, borderRadius: 6 }} resizeMode="cover" />
                ) : (
                  <Ionicons name="book-outline" size={24} color="#fff" />
                )}
              </View>
              <View style={styles.info}>
                <Text style={styles.titolo} numberOfLines={1}>{libro.titolo}</Text>
                <Text style={styles.autore} numberOfLines={1}>{libro.autore || 'Autore non specificato'}</Text>
                <View style={styles.footer}>
                  <Text style={styles.prezzo}>€ {libro.prezzo}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {libro.utenti?.universita || 'Università non specificata'}
                    </Text>
                  </View>
                </View>
                {libro.spedizione && (
                  <Text style={styles.spedizioneBadge}>📦 Spedisce</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  header: { backgroundColor: '#1565C0', paddingTop: 60, paddingHorizontal: 18, paddingBottom: 12 },
  headerTitle: { color: '#fff', fontSize: fs.xl7, fontWeight: '500', marginBottom: 10 },
  searchBar: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: fs.xl, color: '#1a1a1a' },
  filtriContainer: { flexDirection: 'row', minHeight: 32 },
  filtriHint: { color: 'rgba(255,255,255,0.65)', fontSize: fs.sm, alignSelf: 'center' },
  filtro: { borderWidth: 1, borderColor: '#fff', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, marginRight: 8 },
  filtroAttivo: { backgroundColor: '#fff' },
  filtroTesto: { color: '#fff', fontSize: fs.md },
  filtroTestoAttivo: { color: '#1565C0' },
  content: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#888', fontSize: fs.xl },
  emptyContainer: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20 },
  emptyText: { fontSize: fs.xl3, fontWeight: '500', color: '#888', textAlign: 'center', paddingHorizontal: 20 },
  emptySubText: { fontSize: fs.lg, color: '#aaa' },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 0.5, borderColor: '#e0e0e0', padding: 12, flexDirection: 'row', gap: 10 },
  copertina: { width: 52, height: 68, backgroundColor: '#1565C0', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  titolo: { fontSize: fs.lg, fontWeight: '500', color: '#1a1a1a', marginBottom: 2 },
  autore: { fontSize: fs.base, color: '#666', marginBottom: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prezzo: { fontSize: fs.xl2, fontWeight: '500', color: '#1565C0' },
  badge: { backgroundColor: '#E3F2FD', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: fs.sm, color: '#1565C0' },
  spedizioneBadge: { fontSize: fs.sm, color: '#2E7D32', marginTop: 4 },
});