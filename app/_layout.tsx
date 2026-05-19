import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Tabs, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';
import { colors, fs, fw } from '../theme';
import Tutorial from './tutorial';

export default function RootLayout() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [mostraTutorial, setMostraTutorial] = useState(false);
  const [nomeUtente, setNomeUtente] = useState('');
  const [messaggiNonLetti, setMessaggiNonLetti] = useState(0);
  const redirected = useRef(false);
  const messaggiChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isAuthenticated === null) return;
    if (!isAuthenticated && !redirected.current) {
      redirected.current = true;
      setMostraTutorial(false);
      setMessaggiNonLetti(0);
      router.replace('/login');
    }
    if (isAuthenticated) {
      redirected.current = false;
      controllaTutorial();
      caricaMessaggiNonLetti();
      sottoscriviMessaggi();
    }
    if (!isAuthenticated && messaggiChannelRef.current) {
      supabase.removeChannel(messaggiChannelRef.current);
      messaggiChannelRef.current = null;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    return () => {
      if (messaggiChannelRef.current) {
        supabase.removeChannel(messaggiChannelRef.current);
        messaggiChannelRef.current = null;
      }
    };
  }, []);

  /**
   * Controlla se il tutorial va mostrato.
   * Usa un retry loop perché dopo la registrazione la riga in `utenti`
   * potrebbe non essere ancora disponibile quando questo hook viene chiamato.
   */
  const controllaTutorial = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let tentativi = 0;

    const controlla = async (): Promise<void> => {
      tentativi++;
      const { data, error } = await supabase
        .from('utenti')
        .select('nome, tutorial_completato')
        .eq('id', user.id)
        .single();

      if (error || !data) {
        // Riga non ancora presente — riprova ogni 600ms, max 15 volte (9 secondi)
        if (tentativi < 15) {
          await new Promise(r => setTimeout(r, 600));
          return controlla();
        }
        return; // Rinuncia silenziosamente
      }

      if (!data.tutorial_completato) {
        setNomeUtente(data.nome || '');
        setMostraTutorial(true);
      }
    };

    await controlla();
  };

  const caricaMessaggiNonLetti = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: chat } = await supabase
      .from('chat')
      .select('id')
      .or(`compratore_id.eq.${user.id},venditore_id.eq.${user.id}`);
    if (!chat || chat.length === 0) { setMessaggiNonLetti(0); return; }
    const chatIds = chat.map((c: any) => c.id);
    const { count } = await supabase
      .from('messaggi')
      .select('*', { count: 'exact', head: true })
      .in('chat_id', chatIds)
      .neq('mittente_id', user.id)
      .eq('letto', false);
    setMessaggiNonLetti(count || 0);
  };

  const sottoscriviMessaggi = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (messaggiChannelRef.current) {
      supabase.removeChannel(messaggiChannelRef.current);
      messaggiChannelRef.current = null;
    }
    messaggiChannelRef.current = supabase.channel('notifiche_messaggi')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messaggi' }, () => caricaMessaggiNonLetti())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messaggi' }, () => caricaMessaggiNonLetti())
      .subscribe();
  };

  if (isAuthenticated === null) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  if (mostraTutorial) return <Tutorial nome={nomeUtente} onComplete={() => setMostraTutorial(false)} />;

  const tabBarStyle = isAuthenticated
    ? styles.tabBar
    : { display: 'none' as const };
  const hideTabBarOptions = { href: null as const, tabBarStyle: { display: 'none' as const } };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle,
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.tabBarBg }]} />
          ),
        tabBarLabelStyle: styles.tabLabel,
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Mercato',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'storefront' : 'storefront-outline'} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="pubblica"
        options={{
          title: '',
          tabBarLabel: () => null,
          tabBarButton: (props) => (
            <TouchableOpacity
              {...props}
              activeOpacity={0.85}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Pubblica annuncio"
            />
          ),
          tabBarIcon: () => (
            <View style={styles.plusButton}>
              <Ionicons name="add" size={26} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Messaggi',
          tabBarIcon: ({ color, focused }) => (
            <View>
              <Ionicons name={focused ? 'chatbubble' : 'chatbubble-outline'} size={22} color={color} />
              {messaggiNonLetti > 0 && (
                <View style={styles.badge}>
                  {messaggiNonLetti < 10 && (
                    <Text style={styles.badgeText}>{messaggiNonLetti}</Text>
                  )}
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profilo"
        options={{
          title: 'Profilo',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen name="libro"           options={hideTabBarOptions} />
      <Tabs.Screen name="chatsingola"     options={hideTabBarOptions} />
      <Tabs.Screen name="acquisto"        options={hideTabBarOptions} />
      <Tabs.Screen name="valutazione"     options={hideTabBarOptions} />
      <Tabs.Screen name="modificaprofilo" options={hideTabBarOptions} />
      <Tabs.Screen name="profiloesterno"  options={hideTabBarOptions} />
      <Tabs.Screen name="login"           options={hideTabBarOptions} />
      <Tabs.Screen name="registrazione"   options={hideTabBarOptions} />
      <Tabs.Screen name="impostazioni"    options={hideTabBarOptions} />
      <Tabs.Screen name="salvati"         options={hideTabBarOptions} />
      <Tabs.Screen name="modificalibro"   options={hideTabBarOptions} />
      <Tabs.Screen name="tutorial"        options={hideTabBarOptions} />
      <Tabs.Screen name="pianostudi"      options={hideTabBarOptions} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.18)",
    backgroundColor: 'transparent',
    height: Platform.OS === 'ios' ? 84 : 68,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: fs.xs,
    fontWeight: "500",
    letterSpacing: 0.1,
    marginTop: 2,
  },
  plusButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Platform.OS === 'ios' ? 10 : 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: fw.bold,
    lineHeight: 12,
  },
});
