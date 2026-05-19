import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';
import { fs } from '../theme';

export default function ProfiloEsterno() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [utente, setUtente] = useState<any>(null);
  const [libri, setLibri] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) caricaProfilo();
  }, [id]);

  const caricaProfilo = async () => {
    setLoading(true);

    const { data: utenteData } = await supabase
      .from('utenti')
      .select('*')
      .eq('id', id)
      .single();

    const { data: libriData } = await supabase
      .from('libri')
      .select('*')
      .eq('venditore_id', id)
      .order('created_at', { ascending: false });

    setUtente(utenteData);
    setLibri(libriData || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  if (!utente) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: '#888' }}>Utente non trovato</Text>
      </View>
    );
  }

  const iniziali = utente.nome
    ? utente.nome.split(' ').map((n: string) => n[0]).join('').toUpperCase()
    : '?';

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profilo</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>

        {/* Avatar + info */}
        <View style={styles.headerBody}>
          {utente.foto_url ? (
            <Image source={{ uri: utente.foto_url }} style={styles.avatarFoto} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{iniziali}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <Text style={styles.nome}>{utente.nome || 'Utente'}</Text>
            <View style={styles.badgeRow}>
              {utente.universita && (
                <View style={styles.badge}><Text style={styles.badgeText}>{utente.universita}</Text></View>
              )}
              {utente.facolta && utente.anno && (
                <View style={styles.badge}><Text style={styles.badgeText}>{utente.facolta} · {utente.anno}</Text></View>
              )}
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.socialStats}>
          <View style={styles.socialStat}>
            <Text style={styles.socialValore}>{libri.length}</Text>
            <Text style={styles.socialLabel}>In vendita</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.socialStat}>
            <View style={styles.rankingRow}>
              <Ionicons name="star" size={11} color="#F9A825" />
              <Text style={styles.socialValore}>-/30</Text>
            </View>
            <Text style={styles.socialLabel}>Ranking</Text>
          </View>
        </View>

        {/* Bottone contatta */}
        <View style={styles.azioniRow}>
          <TouchableOpacity
            style={styles.btnContatta}
            onPress={() => router.push({ pathname: '/chatsingola', params: { venditore_id: utente.id } })}
          >
            <Text style={styles.btnContattaText}>Contatta</Text>
          </TouchableOpacity>
        </View>

        {/* Libri in vendita */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Libri in vendita</Text>
          {libri.length === 0 ? (
            <Text style={styles.emptyText}>Nessun libro in vendita</Text>
          ) : (
            libri.map((libro) => (
              <TouchableOpacity
                key={libro.id}
                style={styles.libroCard}
                onPress={() => router.push({ pathname: '/libro', params: { id: libro.id } })}
              >
                {libro.foto_url ? (
                  <Image source={{ uri: libro.foto_url }} style={styles.libroCopertina} resizeMode="cover" />
                ) : (
                  <View style={styles.liboCopertinaPlaceholder}>
                    <Ionicons name="book-outline" size={14} color="#fff" />
                  </View>
                )}
                <View style={styles.libroInfo}>
                  <Text style={styles.libroTitolo} numberOfLines={1}>{libro.titolo}</Text>
                  <Text style={styles.libroSub}>{libro.condizione}</Text>
                </View>
                <Text style={styles.libroPrezzo}>€{libro.prezzo}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: '#1565C0', paddingTop: 60, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: '#fff', fontSize: fs.xl3, fontWeight: '500' },
  headerBody: { backgroundColor: '#1565C0', paddingHorizontal: 18, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  avatarFoto: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  avatarText: { color: '#1565C0', fontSize: fs.xl6, fontWeight: '500' },
  userInfo: { flex: 1 },
  nome: { color: '#fff', fontSize: fs.xl2, fontWeight: '500', marginBottom: 4 },
  badgeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  badge: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#fff', fontSize: fs.sm },
  socialStats: { backgroundColor: '#1565C0', paddingHorizontal: 18, paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-around' },
  socialStat: { alignItems: 'center', gap: 4 },
  socialValore: { color: '#fff', fontSize: fs.xl2, fontWeight: '500' },
  socialLabel: { color: '#B3D4F5', fontSize: fs.sm },
  rankingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  divider: { width: 0.5, backgroundColor: 'rgba(255,255,255,0.3)' },
  azioniRow: { padding: 12 },
  btnContatta: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#1565C0', borderRadius: 10, padding: 11, alignItems: 'center' },
  btnContattaText: { color: '#1565C0', fontSize: fs.lg, fontWeight: '500' },
  sezione: { backgroundColor: '#fff', marginBottom: 10, padding: 14, borderTopWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#e0e0e0' },
  sezioneTitle: { fontSize: fs.md, fontWeight: '500', color: '#1a1a1a', marginBottom: 10 },
  emptyText: { fontSize: fs.lg, color: '#aaa', textAlign: 'center', paddingVertical: 12 },
  libroCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f5f7fa', borderRadius: 8, padding: 8, marginBottom: 8 },
  libroCopertina: { width: 36, height: 48, borderRadius: 4 },
  liboCopertinaPlaceholder: { width: 36, height: 48, backgroundColor: '#1565C0', borderRadius: 4, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  libroInfo: { flex: 1 },
  libroTitolo: { fontSize: fs.md, fontWeight: '500', color: '#1a1a1a', marginBottom: 2 },
  libroSub: { fontSize: fs.sm, color: '#888' },
  libroPrezzo: { fontSize: fs.lg, fontWeight: '500', color: '#1565C0' },
});
