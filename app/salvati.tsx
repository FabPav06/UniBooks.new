import { Ionicons } from '@expo/vector-icons';
import { fs } from '../theme';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

export default function Salvati() {
  const router = useRouter();
  const [salvati, setSalvati] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      caricaSalvati();
    }, [])
  );

  const caricaSalvati = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('salvati')
      .select('*, libri(id, titolo, autore, prezzo, foto_url, condizione, utenti(nome, universita))')
      .eq('utente_id', user.id)
      .order('created_at', { ascending: false });

    setSalvati(data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>❤️ Salvati</Text>
      </View>

      {salvati.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={48} color="#ccc" />
          <Text style={styles.emptyText}>Nessun libro salvato</Text>
          <Text style={styles.emptySubText}>Tocca il cuore su un libro per salvarlo</Text>
          <TouchableOpacity style={styles.btnEsplora} onPress={() => router.push('/')}>
            <Text style={styles.btnEsploraText}>Esplora il mercato →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 12, gap: 10 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={caricaSalvati} tintColor="#1565C0" />
          }
        >
          <Text style={styles.contatore}>{salvati.length} libro{salvati.length > 1 ? 'i' : ''} salvat{salvati.length > 1 ? 'i' : 'o'}</Text>
          {salvati.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.card}
              onPress={() => router.push({ pathname: '/libro', params: { id: s.libri.id } })}
            >
              <View style={styles.copertina}>
                {s.libri?.foto_url ? (
                  <Image source={{ uri: s.libri.foto_url }} style={{ width: 52, height: 68, borderRadius: 6 }} resizeMode="cover" />
                ) : (
                  <Ionicons name="book-outline" size={24} color="#fff" />
                )}
              </View>
              <View style={styles.info}>
                <Text style={styles.titolo} numberOfLines={1}>{s.libri?.titolo}</Text>
                <Text style={styles.autore} numberOfLines={1}>{s.libri?.autore || 'Autore non specificato'}</Text>
                <View style={styles.footer}>
                  <Text style={styles.prezzo}>€ {s.libri?.prezzo}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{s.libri?.condizione}</Text>
                  </View>
                </View>
                <Text style={styles.universita}>{s.libri?.utenti?.universita || ''}</Text>
              </View>
              <Ionicons name="heart" size={18} color="#FF6B6B" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: '#1565C0', paddingTop: 60, paddingHorizontal: 18, paddingBottom: 14 },
  headerTitle: { color: '#fff', fontSize: fs.xl3, fontWeight: '500' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  emptyText: { fontSize: fs.xl3, fontWeight: '500', color: '#888' },
  emptySubText: { fontSize: fs.lg, color: '#aaa', textAlign: 'center' },
  btnEsplora: { marginTop: 8 },
  btnEsploraText: { color: '#1565C0', fontSize: fs.xl, fontWeight: '500' },
  contatore: { fontSize: fs.md, color: '#888', marginBottom: 4 },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 0.5, borderColor: '#e0e0e0', padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center' },
  copertina: { width: 52, height: 68, backgroundColor: '#1565C0', borderRadius: 6, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  info: { flex: 1 },
  titolo: { fontSize: fs.lg, fontWeight: '500', color: '#1a1a1a', marginBottom: 2 },
  autore: { fontSize: fs.base, color: '#666', marginBottom: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  prezzo: { fontSize: fs.xl2, fontWeight: '500', color: '#1565C0' },
  badge: { backgroundColor: '#E3F2FD', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: fs.sm, color: '#1565C0' },
  universita: { fontSize: fs.sm, color: '#aaa' },
});