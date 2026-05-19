import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

export default function Profilo() {
  const router = useRouter();
  const [utente, setUtente] = useState<any>(null);
  const [libri, setLibri] = useState<any[]>([]);
  const [salvati, setSalvati] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [venduti, setVenduti] = useState(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useFocusEffect(
    useCallback(() => {
      caricaProfilo();
      sottoscriviValutazioni();
      return () => {
        if (channelRef.current) {
          supabase.removeChannel(channelRef.current);
        }
      };
    }, [])
  );

  const caricaProfilo = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: utente } = await supabase.from('utenti').select('*').eq('id', user.id).single();
    const { data: libri } = await supabase.from('libri').select('*').eq('venditore_id', user.id).order('created_at', { ascending: false });
    const { data: salvatiData } = await supabase.from('salvati').select('*, libri(id, titolo, prezzo, foto_url, condizione)').eq('utente_id', user.id).order('created_at', { ascending: false });

    setUtente(utente);
    setLibri(libri || []);
    setSalvati(salvatiData || []);

    const { count: libriVenduti } = await supabase.from('libri').select('*', { count: 'exact', head: true }).eq('venditore_id', user.id).eq('venduto', true);
    setVenduti(libriVenduti || 0);
    setLoading(false);
  };

  const sottoscriviValutazioni = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Rimuovi subscription precedente
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    // Sottoscrivi a nuove valutazioni
    channelRef.current = supabase.channel(`valutazioni_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'valutazioni',
          filter: `valutato_id=eq.${user.id}`,
        },
        () => {
          // Quando ricevi una nuova valutazione, ricarica il profilo
          caricaProfilo();
        }
      )
      .subscribe();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  const iniziali = utente?.nome
    ? utente.nome.split(' ').map((n: string) => n[0]).join('').toUpperCase()
    : '?';

  const rating = utente?.rating ? `${utente.rating}/30` : '-/30';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profilo</Text>
        <TouchableOpacity onPress={() => router.push('/impostazioni')}>
          <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={caricaProfilo} tintColor="#1565C0" />}
      >
        {/* Avatar + info */}
        <View style={styles.headerBody}>
          {utente?.foto_url ? (
            <Image source={{ uri: utente.foto_url + '?t=' + new Date().getTime() }} style={styles.avatarFoto} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{iniziali}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <Text style={styles.nome}>{utente?.nome || 'Nome non impostato'}</Text>
            <View style={styles.badgeRow}>
              {utente?.universita && (
                <View style={styles.badge}><Text style={styles.badgeText}>{utente.universita}</Text></View>
              )}
              {utente?.facolta && utente?.anno && (
                <View style={styles.badge}><Text style={styles.badgeText}>{utente.facolta} · {utente.anno}</Text></View>
              )}
            </View>
          </View>
        </View>

        {/* Statistiche */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Le tue statistiche</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={styles.statRanking}>
                <Ionicons name="star" size={13} color="#F9A825" />
                <Text style={styles.statValore}>{rating}</Text>
              </View>
              <Text style={styles.statLabel}>Ranking</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValore}>{venduti}</Text>
              <Text style={styles.statLabel}>Libri venduti</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValore}>{libri.length}</Text>
              <Text style={styles.statLabel}>In vendita</Text>
            </View>
          </View>
        </View>

        {/* Libri in vendita */}
        <View style={styles.sezione}>
          <View style={styles.sezioneHeader}>
            <Text style={styles.sezioneTitle}>I miei libri in vendita</Text>
          </View>
          {libri.length === 0 ? (
            <View style={styles.emptyLibri}>
              <Ionicons name="book-outline" size={34} color="#C7C7CC" />
              <Text style={styles.emptyText}>Nessun libro in vendita</Text>
              <TouchableOpacity onPress={() => router.push('/pubblica')}>
                <Text style={styles.emptyLink}>Pubblica il tuo primo libro →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            libri.map((libro) => (
              <TouchableOpacity
                key={libro.id}
                style={styles.libroCard}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/libro', params: { id: libro.id } })}
              >
                {libro.foto_url ? (
                  <Image source={{ uri: libro.foto_url }} style={styles.libroCopertina} resizeMode="cover" />
                ) : (
                  <View style={styles.libroCopertina}>
                    <Ionicons name="book-outline" size={14} color="#fff" />
                  </View>
                )}
                <View style={styles.libroInfo}>
                  <Text style={styles.libroTitolo} numberOfLines={1}>{libro.titolo}</Text>
                  <Text style={styles.libroSub}>{libro.condizione} · {new Date(libro.created_at).toLocaleDateString('it-IT')}</Text>
                </View>
                <Text style={styles.libroPrezzo}>€{libro.prezzo}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Libri salvati */}
        {salvati.length > 0 && (
          <View style={styles.sezione}>
            <Text style={styles.sezioneTitle}>❤️  Libri salvati</Text>
            {salvati.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={styles.libroCard}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/libro', params: { id: s.libri.id } })}
              >
                {s.libri?.foto_url ? (
                  <Image source={{ uri: s.libri.foto_url }} style={styles.libroCopertina} resizeMode="cover" />
                ) : (
                  <View style={styles.libroCopertina}>
                    <Ionicons name="book-outline" size={14} color="#fff" />
                  </View>
                )}
                <View style={styles.libroInfo}>
                  <Text style={styles.libroTitolo} numberOfLines={1}>{s.libri?.titolo}</Text>
                  <Text style={styles.libroSub}>{s.libri?.condizione}</Text>
                </View>
                <Text style={styles.libroPrezzo}>€{s.libri?.prezzo}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Piano di studi + Modifica profilo */}
        <View style={{ paddingHorizontal: 16, marginTop: 4, gap: 10 }}>
          <TouchableOpacity style={styles.btnPianoStudi} activeOpacity={0.7} onPress={() => router.push('/pianostudi')}>
            <Ionicons name="school-outline" size={18} color="#fff" />
            <Text style={styles.btnPianoStudiText}>Piano di studi</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnModifica} activeOpacity={0.7} onPress={() => router.push('/modificaprofilo')}>
            <Text style={styles.btnModificaText}>Modifica profilo</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', letterSpacing: 0.3 },
  headerBody: {
    backgroundColor: '#1565C0',
    paddingHorizontal: 20,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarFoto: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '700' },
  userInfo: { flex: 1 },
  nome: { color: '#FFFFFF', fontSize: 19, fontWeight: '600', marginBottom: 6 },
  badgeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 11 },
  sezione: {
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E5EA',
  },
  sezioneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sezioneTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCard: {
    backgroundColor: '#F2F2F7',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    flex: 1,
  },
  statRanking: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: 4 },
  statValore: { fontSize: 20, fontWeight: '700', color: '#1565C0', marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#8E8E93', textAlign: 'center' },
  emptyLibri: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyText: { fontSize: 14, color: '#AEAEB2' },
  emptyLink: { fontSize: 14, color: '#1565C0', fontWeight: '600' },
  libroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  libroCopertina: {
    width: 38,
    height: 50,
    backgroundColor: '#1565C0',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  libroInfo: { flex: 1 },
  libroTitolo: { fontSize: 14, fontWeight: '500', color: '#1C1C1E', marginBottom: 3 },
  libroSub: { fontSize: 12, color: '#8E8E93' },
  libroPrezzo: { fontSize: 15, fontWeight: '600', color: '#1565C0' },
  btnModifica: {
    borderWidth: 1.5,
    borderColor: '#1565C0',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  btnModificaText: { color: '#1565C0', fontSize: 15, fontWeight: '600' },
  btnPianoStudi: {
    backgroundColor: '#1565C0',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  btnPianoStudiText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
