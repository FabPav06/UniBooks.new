import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Animated, RefreshControl,
  ScrollView, StyleSheet, Text, TouchableOpacity, View
} from 'react-native';
import { supabase } from '../supabase';

const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const CARD = '#FFFFFF';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';
const DIVIDER = 'rgba(60,60,67,0.12)';
const ROSSO = '#FF3B30';

// ─── Riga chat con swipe ──────────────────────────────────────────────────────
function ChatRow({ c, userId, onPress, onDelete }: {
  c: any; userId: string | null;
  onPress: () => void; onDelete: () => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const [aperto, setAperto] = useState(false);
  const CESTINO_WIDTH = 80;

  const stoVendendo = c.venditore_id === userId;
  const altroUtente = stoVendendo ? c.compratore : c.venditore;
  const ultimoMsg = c.messaggi?.sort((a: any, b: any) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];
  const nonLetti = c.messaggi?.filter((m: any) => m.mittente_id !== userId && !m.letto).length || 0;
  const titoloLibro = c.libri?.titolo || 'Libro';
  const prezzoLibro = c.libri?.prezzo;
  const nomeAltrui = altroUtente?.nome?.split(' ')[0] || '?';

  const apriSwipe = () => {
    Animated.spring(translateX, { toValue: -CESTINO_WIDTH, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
    setAperto(true);
  };

  const chiudiSwipe = () => {
    Animated.spring(translateX, { toValue: 0, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
    setAperto(false);
  };

  const handlePress = () => {
    if (aperto) { chiudiSwipe(); return; }
    onPress();
  };

  return (
    <View style={s.swipeWrapper}>
      <View style={s.cestinoBg}>
        <TouchableOpacity style={s.cestinoBtn} onPress={onDelete} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={20} color="#fff" />
          <Text style={s.cestinoText}>Elimina</Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={[s.conv, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={s.convInner}
          onPress={handlePress}
          onLongPress={apriSwipe}
          activeOpacity={0.85}
          delayLongPress={300}
        >
          {/* Icona libro */}
          <View style={s.libroIcona}>
            <Ionicons name="book-outline" size={20} color={BLU} />
          </View>

          {/* Info */}
          <View style={s.info}>
            <View style={s.riga}>
              <Text style={[s.titoloLibro, nonLetti > 0 && s.titoloLibroBold]} numberOfLines={1}>
                {titoloLibro}
              </Text>
              <View style={s.rigaDestra}>
                <Text style={s.ora}>
                  {ultimoMsg ? new Date(ultimoMsg.created_at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : ''}
                </Text>
                {nonLetti > 0 && (
                  <View style={s.badgeNonLetti}>
                    <Text style={s.badgeNonLettiText}>{nonLetti}</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={s.rigaPersona}>
              <View style={[s.ruoloBadge, stoVendendo ? s.ruoloBadgeVendo : s.ruoloBadgeCompro]}>
                <Ionicons
                  name={stoVendendo ? 'cash-outline' : 'cart-outline'}
                  size={9}
                  color={stoVendendo ? '#1B873F' : '#C62828'}
                />
                <Text style={[s.ruoloBadgeText, stoVendendo ? s.ruoloBadgeTextVendo : s.ruoloBadgeTextCompro]}>
                  {stoVendendo ? 'Vendi' : 'Compri'}
                </Text>
              </View>
              <Text style={s.nomePersona}>{nomeAltrui}</Text>
              {prezzoLibro && <Text style={s.prezzoLibro}>· €{prezzoLibro}</Text>}
            </View>

            <Text style={[s.ultimoMsg, nonLetti > 0 && s.ultimoMsgBold]} numberOfLines={1}>
              {ultimoMsg?.testo || 'Inizia la conversazione'}
            </Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ─── Schermata principale ─────────────────────────────────────────────────────
export default function Chat() {
  const router = useRouter();
  const [chat, setChat] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      caricaChat();
      const channel = supabase.channel('chat_list_realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messaggi' }, () => caricaChat())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }, [])
  );

  const caricaChat = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setChat([]); setLoading(false); return; }
    setUserId(user.id);

    const { data } = await supabase
      .from('chat')
      .select(`
        *,
        libri(titolo, prezzo),
        compratore:utenti!chat_compratore_id_fkey(nome),
        venditore:utenti!chat_venditore_id_fkey(nome),
        messaggi(testo, created_at, mittente_id, letto)
      `)
      .or(`compratore_id.eq.${user.id},venditore_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    const ordinate = (data || []).sort((a: any, b: any) => {
      const ultimoA = a.messaggi?.sort((x: any, y: any) =>
        new Date(y.created_at).getTime() - new Date(x.created_at).getTime())[0]?.created_at || a.created_at;
      const ultimoB = b.messaggi?.sort((x: any, y: any) =>
        new Date(y.created_at).getTime() - new Date(x.created_at).getTime())[0]?.created_at || b.created_at;
      return new Date(ultimoB).getTime() - new Date(ultimoA).getTime();
    });

    setChat(ordinate);
    setLoading(false);
  };

  const eliminaChat = (chatId: string) => {
    Alert.alert(
      'Elimina conversazione',
      'Vuoi eliminare questa conversazione? L\'azione non può essere annullata.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina', style: 'destructive',
          onPress: async () => {
            await supabase.from('messaggi').delete().eq('chat_id', chatId);
            await supabase.from('proposte').delete().eq('chat_id', chatId);
            await supabase.from('chat').delete().eq('id', chatId);
            setChat(prev => prev.filter(c => c.id !== chatId));
          }
        }
      ]
    );
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Messaggi</Text>
      </View>

      {loading ? (
        <View style={s.loadingContainer}>
          <ActivityIndicator size="large" color={BLU} />
        </View>
      ) : (
        <ScrollView
          refreshControl={<RefreshControl refreshing={loading} onRefresh={caricaChat} tintColor={BLU} />}
          contentContainerStyle={{ paddingBottom: 110 }}
        >
          {chat.length === 0 ? (
            <View style={s.emptyContainer}>
              <Ionicons name="chatbubble-outline" size={52} color="#C7C7CC" />
              <Text style={s.emptyText}>Nessuna conversazione</Text>
              <Text style={s.emptySubText}>Contatta un venditore per iniziare</Text>
            </View>
          ) : (
            <>
              <Text style={s.hint}>Tieni premuto per eliminare</Text>
              {chat.map((c) => (
                <ChatRow
                  key={c.id}
                  c={c}
                  userId={userId}
                  onPress={() => router.push({
                    pathname: '/chatsingola',
                    params: { chat_id: c.id, libro_id: c.libro_id, venditore_id: c.venditore_id }
                  })}
                  onDelete={() => eliminaChat(c.id)}
                />
              ))}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: SFONDO },
  header: { backgroundColor: BLU, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', letterSpacing: 0.3 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyText: { fontSize: 17, fontWeight: '600', color: TESTO2 },
  emptySubText: { fontSize: 14, color: TESTO3 },
  hint: { fontSize: 12, color: TESTO3, textAlign: 'center', paddingVertical: 8 },

  // Swipe
  swipeWrapper: { position: 'relative', backgroundColor: ROSSO },
  cestinoBg: {
    position: 'absolute', right: 0, top: 0, bottom: 0,
    width: 80, backgroundColor: ROSSO,
    alignItems: 'center', justifyContent: 'center',
  },
  cestinoBtn: { alignItems: 'center', justifyContent: 'center', gap: 4, width: 80 },
  cestinoText: { color: '#fff', fontSize: 11, fontWeight: '600' },

  conv: { backgroundColor: CARD },
  convInner: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 16, gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DIVIDER,
  },

  // Icona libro
  libroIcona: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: BLU_LIGHT,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },

  // Info
  info: { flex: 1 },
  riga: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  rigaDestra: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  titoloLibro: { fontSize: 15, fontWeight: '500', color: TESTO, flex: 1 },
  titoloLibroBold: { fontWeight: '700' },
  ora: { fontSize: 11, color: TESTO3 },
  badgeNonLetti: {
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: BLU, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeNonLettiText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  rigaPersona: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  ruoloBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  ruoloBadgeVendo: { backgroundColor: '#E8F5E9' },
  ruoloBadgeCompro: { backgroundColor: '#FFEBEE' },
  ruoloBadgeText: { fontSize: 10, fontWeight: '600' },
  ruoloBadgeTextVendo: { color: '#1B873F' },
  ruoloBadgeTextCompro: { color: '#C62828' },
  nomePersona: { fontSize: 12, color: TESTO2 },
  prezzoLibro: { fontSize: 12, color: TESTO3 },

  ultimoMsg: { fontSize: 13, color: TESTO3 },
  ultimoMsgBold: { color: TESTO, fontWeight: '500' },
});
