import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal,
  Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { InteractiveButton } from '../components/InteractiveButton';
import { supabase } from '../supabase';
import { fs } from '../theme';

const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const VIOLET = '#7C3AED';
const VIOLET_LIGHT = '#F3E8FF';
const VIOLET_LIGHT_ACTIVE = '#E9D5FF';
const TURQUOISE = '#0D9488';
const TURQUOISE_LIGHT = '#CCFBF1';
const TURQUOISE_LIGHT_ACTIVE = '#99F6E4';
const SFONDO = '#F2F2F7';
const CARD = '#FFFFFF';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';
const DIVIDER = 'rgba(60,60,67,0.12)';
const DOMANDE_RAPIDE = [
  'Quanto l\'hai usato?',
  'Ci sono evidenziature o scritte?',
  'Com\'è la copertina?',
  'Le pagine sono integre?',
  'È la versione aggiornata?',
  'Ci sono pagine mancanti o strappate?',
  'Ha l\'indice e le appendici complete?',
  'È compatibile con il corso del Politecnico?',
  'Potresti caricare altre foto nell\'annuncio? non capisco bene quanto è usato.',
];
const RISPOSTE_RAPIDE = [
  'Usato pochissimo, è in ottime condizioni.',
  'Usato per un solo semestre, qualche segno di lettura.',
  'Abbastanza usato ma tutto leggibile, nessuna pagina mancante.',
  'Ha qualche piega e segni d\'uso, ma è completo.',
  'Ci sono alcune sottolimeature a matita, facilmente cancellabili.',
  'Ci sono evidenziature a penna in alcuni capitoli.',
  'Molte evidenziature, ma il testo è sempre leggibile.',
  'La copertina è in ottimo stato.',
  'La copertina ha qualche segno, ma tiene bene.',
  'La copertina è un po\' rovinata, il contenuto è integro.',
  'Tutte le pagine sono integre.',
  'C\'è qualche orecchia ma nessuna pagina strappata.',
  'Sì, è l\'edizione più recente.',
  'È un\'edizione precedente, controlla con il tuo professore.',
  'Sì, indice e appendici sono completi.',
  'Sì, certo!',
];

// ─── Bolla offerta ────────────────────────────────────────────────────────────
function BollaOfferta({ proposta, mia, onAccetta, onRifiuta, onControproposta, acquistato }: {
  proposta: any; mia: boolean;
  onAccetta: () => void; onRifiuta: () => void;
  onControproposta: (p: number) => void; acquistato: boolean;
}) {
  const [mostraContro, setMostraContro] = useState(false);
  const [nuovoPrezzo, setNuovoPrezzo] = useState('');

  const scadenza = new Date(proposta.updated_at ?? proposta.created_at).getTime() + 3 * 24 * 60 * 60 * 1000;
  const [timeLeft, setTimeLeft] = useState(Math.max(0, scadenza - Date.now()));

  useEffect(() => {
    if (proposta.stato !== 'in_attesa' || timeLeft <= 0) return;
    const interval = setInterval(() => setTimeLeft(Math.max(0, scadenza - Date.now())), 60000);
    return () => clearInterval(interval);
  }, [proposta.stato, scadenza, timeLeft]);

  const isExpired = proposta.stato === 'in_attesa' && timeLeft <= 0;
  const attiva = proposta.stato === 'in_attesa' && !isExpired;

  const statoColore: Record<string, string> = { in_attesa: '#E65100', accettata: '#1B873F', rifiutata: '#FF3B30', superata: TESTO3 };
  const statoLabel: Record<string, string> = { in_attesa: 'In attesa', accettata: '✅ Accettata', rifiutata: '❌ Rifiutata', superata: '🚫 Cancellata' };

  const colore = isExpired ? '#FF3B30' : (statoColore[proposta.stato] || TESTO3);
  const label = isExpired ? '⏱️ Scaduta' : (statoLabel[proposta.stato] || '');

  const giorni = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const ore = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
  const minuti = Math.floor((timeLeft / (1000 * 60)) % 60);
  const timerText = giorni > 0 ? `${giorni}d ${ore}h` : `${ore}h ${minuti}m`;

  const handleContro = () => {
    const p = parseFloat(nuovoPrezzo.replace(',', '.'));
    if (!p || p <= 0) return;
    onControproposta(p);
    setMostraContro(false);
    setNuovoPrezzo('');
  };

  return (
    <View style={[s.offertaWrap, mia ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
      <View style={[s.offertaCard, mia ? s.offertaCardMia : s.offertaCardAltrui]}>

        <View style={s.offertaHeader}>
          <Ionicons name="pricetag" size={13} color={mia ? 'rgba(255,255,255,0.75)' : BLU} />
          <Text style={[s.offertaHeaderText, { color: mia ? 'rgba(255,255,255,0.75)' : BLU }]}>
            {mia ? 'La tua offerta' : 'Offerta ricevuta'}
          </Text>
        </View>

        <Text style={[s.offertaPrezzo, { color: mia ? '#fff' : BLU }]}>€{proposta.prezzo}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={[s.offertaStato, { color: mia ? 'rgba(255,255,255,0.65)' : colore }]}>{label}</Text>
          {proposta.stato === 'in_attesa' && !isExpired && (
            <Text style={[s.offertaTimer, { color: mia ? 'rgba(255,255,255,0.85)' : '#E65100' }]}>⏳ {timerText}</Text>
          )}
        </View>

        <Text style={[s.offertaOra, { color: mia ? 'rgba(255,255,255,0.45)' : TESTO3 }]}>
          {new Date(proposta.created_at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
        </Text>

        {!mia && attiva && !acquistato && (
          <View style={s.offertaAzioni}>
            {!mostraContro ? (
              <>
                <InteractiveButton style={s.btnAccetta} onPress={onAccetta}>
                  <Ionicons name="checkmark-circle" size={15} color="#fff" />
                  <Text style={s.btnAccettaText}>Accetta</Text>
                </InteractiveButton>
                <View style={s.offertaBtnRow2}>
                  <InteractiveButton style={s.btnContro} onPress={() => setMostraContro(true)}>
                    <Ionicons name="swap-horizontal-outline" size={13} color={BLU} />
                    <Text style={s.btnControText}>Controofferta</Text>
                  </InteractiveButton>
                  <InteractiveButton style={s.btnRifiuta} onPress={onRifiuta}>
                    <Ionicons name="close-circle" size={15} color="#FF3B30" />
                    <Text style={s.btnRifiutaText}>Rifiuta</Text>
                  </InteractiveButton>
                </View>
              </>
            ) : (
              <View style={s.controWrap}>
                <Text style={s.controLabel}>La tua controofferta</Text>
                <View style={s.controRow}>
                  <Text style={s.controEuro}>€</Text>
                  <TextInput
                    style={s.controInput}
                    keyboardType="decimal-pad"
                    value={nuovoPrezzo}
                    onChangeText={setNuovoPrezzo}
                    placeholder="0.00"
                    placeholderTextColor={TESTO3}
                    autoFocus
                  />
                </View>
                <View style={s.controBtnRow}>
                  <TouchableOpacity style={s.controBtnConferma} onPress={handleContro} activeOpacity={0.8}>
                    <Ionicons name="checkmark" size={14} color="#fff" />
                    <Text style={s.controBtnConfermaText}>Conferma</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={s.controBtnAnnulla} onPress={() => { setMostraContro(false); setNuovoPrezzo(''); }} activeOpacity={0.8}>
                    <Text style={s.controBtnAnnullaText}>Annulla</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Modal offerta ────────────────────────────────────────────────────────────
function ModalOfferta({ visible, prezzoOrigine, offertaAttiva, onClose, onInvia }: {
  visible: boolean; prezzoOrigine: number; offertaAttiva: any;
  onClose: () => void; onInvia: (p: number) => void;
}) {
  const [prezzo, setPrezzo] = useState('');

  useEffect(() => {
    if (visible && offertaAttiva) setPrezzo(String(offertaAttiva.prezzo));
    else if (visible) setPrezzo('');
  }, [visible]);

  const handleInvia = () => {
    const p = parseFloat(prezzo.replace(',', '.'));
    if (!p || p <= 0) return;
    onInvia(p);
    setPrezzo('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <TouchableOpacity style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.4)' }]} activeOpacity={1} onPress={onClose} />
        <View style={s.modalSheet}>
          <View style={s.modalSheetInner}>
            <View style={s.modalHandle} />
            <Text style={s.modalTitolo}>{offertaAttiva ? 'Modifica offerta' : "Fai un'offerta"}</Text>
            <Text style={s.modalSub}>Prezzo originale: €{prezzoOrigine}</Text>
            <View style={s.modalInputWrap}>
              <Text style={s.modalEuro}>€</Text>
              <TextInput
                style={s.modalInput}
                keyboardType="decimal-pad"
                value={prezzo}
                onChangeText={setPrezzo}
                placeholder={`es. ${Math.round(prezzoOrigine * 0.85)}`}
                placeholderTextColor={TESTO3}
                autoFocus
              />
            </View>
            <View style={s.modalAzioni}>
              <TouchableOpacity style={s.modalBtnConferma} onPress={handleInvia} activeOpacity={0.8}>
                <Ionicons name="checkmark" size={16} color="#fff" />
                <Text style={s.modalBtnConfermaText}>Conferma</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalBtnAnnulla} onPress={onClose} activeOpacity={0.8}>
                <Text style={s.modalBtnAnnullaText}>Annulla</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Schermata principale ─────────────────────────────────────────────────────
export default function ChatSingola() {
  const router = useRouter();
  const { libro_id, venditore_id, chat_id: chatIdParam } = useLocalSearchParams();
  const [chatId, setChatId] = useState<string | null>(null);
  const [messaggi, setMessaggi] = useState<any[]>([]);
  const [proposte, setProposte] = useState<any[]>([]);
  const [testo, setTesto] = useState('');
  const [loading, setLoading] = useState(true);
  const [utenteId, setUtenteId] = useState<string | null>(null);
  const [libro, setLibro] = useState<any>(null);
  const [venditore, setVenditore] = useState<any>(null);
  const [mostraModalOfferta, setMostraModalOfferta] = useState(false);
  const [acquistato, setAcquistato] = useState(false);
  const [mostraBannerPreAcquisto, setMostraBannerPreAcquisto] = useState(true);
  const [mostraMenu, setMostraMenu] = useState(false);
  const messaggiChannelRef = useRef<any>(null);
  const proposteChannelRef = useRef<any>(null);
  const flatListRef = useRef<any>(null);
  const [categoriaRapida, setCategoriaRapida] = useState<'domande' | 'risposte' | null>('domande');

  useEffect(() => {
    // Reset completo ogni volta che cambiano i parametri
    setChatId(chatIdParam as string || null);
    setMessaggi([]);
    setProposte([]);
    setLibro(null);
    setVenditore(null);
    setAcquistato(false);
    setLoading(true);
    if (messaggiChannelRef.current) supabase.removeChannel(messaggiChannelRef.current);
    if (proposteChannelRef.current) supabase.removeChannel(proposteChannelRef.current);
    inizializzaChat();
    return () => {
      if (messaggiChannelRef.current) supabase.removeChannel(messaggiChannelRef.current);
      if (proposteChannelRef.current) supabase.removeChannel(proposteChannelRef.current);
    };
  }, [libro_id, venditore_id, chatIdParam]);

  const inizializzaChat = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    setUtenteId(user.id);

    const currentLibroId = libro_id as string;
    const currentVenditoreId = venditore_id as string;
    const currentChatId = chatIdParam as string || null;

    if (currentLibroId) {
      const { data } = await supabase.from('libri').select('*').eq('id', currentLibroId).single();
      setLibro(data);
      if (data?.venduto) setAcquistato(true);
    }
    if (currentVenditoreId) {
      const { data } = await supabase.from('utenti').select('*').eq('id', currentVenditoreId).single();
      setVenditore(data);
    }

    let id = currentChatId;
    if (!id && currentLibroId && currentVenditoreId) {
      const { data: chatEsistente } = await supabase
        .from('chat').select('id')
        .eq('libro_id', currentLibroId).eq('compratore_id', user.id).eq('venditore_id', currentVenditoreId)
        .single();
      if (chatEsistente) {
        id = chatEsistente.id;
      } else {
        const { data: nuovaChat } = await supabase
          .from('chat').insert({ libro_id: currentLibroId, compratore_id: user.id, venditore_id: currentVenditoreId }).select().single();
        id = nuovaChat?.id;
      }
      setChatId(id);
    }

    if (id) {
      await Promise.all([caricaMessaggi(id), caricaProposte(id)]);
      await segnaComeLetti(id, user.id);
      sottoscriviMessaggi(id);
      sottoscriviProposte(id);
    }
    setLoading(false);
  };

  const caricaMessaggi = async (id: string) => {
    const { data } = await supabase.from('messaggi').select('*, utenti(nome)').eq('chat_id', id).order('created_at', { ascending: true });
    setMessaggi(data || []);
  };

  const caricaProposte = async (id: string) => {
    const { data } = await supabase.from('proposte').select('*, updated_at').eq('chat_id', id).order('created_at', { ascending: true });    setProposte(data || []);
  };

  const segnaComeLetti = async (id: string, userId: string) => {
    await supabase.from('messaggi').update({ letto: true }).eq('chat_id', id).neq('mittente_id', userId).eq('letto', false);
  };

  const sottoscriviMessaggi = (id: string) => {
    if (messaggiChannelRef.current) supabase.removeChannel(messaggiChannelRef.current);
    messaggiChannelRef.current = supabase.channel(`chat:${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messaggi', filter: `chat_id=eq.${id}` },
        async (payload) => {
          setMessaggi((prev) => [...prev, payload.new]);
          if (utenteId) await segnaComeLetti(id, utenteId);
        }).subscribe();
  };

  const sottoscriviProposte = (id: string) => {
    if (proposteChannelRef.current) supabase.removeChannel(proposteChannelRef.current);
    proposteChannelRef.current = supabase.channel(`proposte:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'proposte', filter: `chat_id=eq.${id}` },
        () => caricaProposte(id)).subscribe();
  };

  const inviaMessaggio = async () => {
    if (!testo.trim() || !chatId || !utenteId) return;
    const testoInvio = testo.trim();
    setTesto('');
    await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: testoInvio, tipo: 'messaggio' });
  };

  const inviaMessaggioRapido = async (testoRapido: string) => {
    if (!chatId || !utenteId) return;
    await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: testoRapido, tipo: 'messaggio' });
  };

  const inviaOfferta = async (prezzo: number) => {
    if (!chatId || !utenteId) return;
    const miaAttivaCorrente = proposte.find((p) => {
      if (p.stato !== 'in_attesa' || p.mittente_id !== utenteId) return false;
      return new Date(p.created_at).getTime() + 3 * 24 * 60 * 60 * 1000 > Date.now();
    });
    if (miaAttivaCorrente) {
      await supabase.from('proposte').update({ prezzo }).eq('id', miaAttivaCorrente.id);
      await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: `✏️ Offerta modificata a €${prezzo}`, tipo: 'sistema' });
    } else {
      await supabase.from('proposte').update({ stato: 'superata' }).eq('chat_id', chatId).eq('stato', 'in_attesa');
      await supabase.from('proposte').insert({ chat_id: chatId, mittente_id: utenteId, prezzo, stato: 'in_attesa' });
      await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: `💬 Nuova offerta: €${prezzo}`, tipo: 'sistema' });
    }
    caricaProposte(chatId);
  };

  const accettaOfferta = async (proposta: any) => {
    await supabase.from('proposte').update({ stato: 'accettata' }).eq('id', proposta.id);
    await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: `✅ Offerta di €${proposta.prezzo} accettata`, tipo: 'sistema' });
    caricaProposte(chatId!);
    router.push({ pathname: '/acquisto', params: { libro_id, venditore_id, prezzo_concordato: proposta.prezzo, prezzo_originale: libro.prezzo } });
  };

  const rifiutaOfferta = async (proposta: any) => {
    await supabase.from('proposte').update({ stato: 'rifiutata' }).eq('id', proposta.id);
    await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: `❌ Offerta di €${proposta.prezzo} rifiutata`, tipo: 'sistema' });
    caricaProposte(chatId!);
  };

  const eliminaChat = () => {
    setMostraMenu(false);
    Alert.alert(
      'Elimina conversazione',
      'Vuoi eliminare questa conversazione? L\'azione non può essere annullata.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: async () => {
            if (!chatId) return;
            await supabase.from('messaggi').delete().eq('chat_id', chatId);
            await supabase.from('proposte').delete().eq('chat_id', chatId);
            await supabase.from('chat').delete().eq('id', chatId);
            router.replace('/chat');
          }
        }
      ]
    );
  };


  const annullaOfferta = async () => {
    if (!chatId || !utenteId || !miaOffertaAttiva || !offertaAttiva) return;
    await supabase.from('proposte').update({ stato: 'superata' }).eq('id', offertaAttiva.id);
    await supabase.from('messaggi').insert({ chat_id: chatId, mittente_id: utenteId, testo: `🚫 Offerta di €${offertaAttiva.prezzo} annullata`, tipo: 'sistema' });
    caricaProposte(chatId);
  };

  const feed = [
    ...messaggi.map((m) => ({ ...m, _tipo: 'messaggio' as const })),
    ...proposte.map((p) => ({ ...p, _tipo: 'proposta' as const })),
  ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  const offertaAttiva = proposte.find((p) => {
    if (p.stato !== 'in_attesa') return false;
    return new Date(p.created_at).getTime() + 3 * 24 * 60 * 60 * 1000 > Date.now();
  });
  const miaOffertaAttiva = offertaAttiva && offertaAttiva.mittente_id === utenteId;
  const chatLiberaAbilitata = acquistato;

  if (loading) return (
    <View style={s.loadingContainer}>
      <ActivityIndicator size="large" color={BLU} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>

      {/* Header — focus sul libro */}
      <View style={s.header}>
        <TouchableOpacity style={s.headerBackBtn} onPress={() => router.replace('/chat')} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color={BLU} />
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <View style={s.headerLibroIcona}>
            <Ionicons name="book-outline" size={14} color={BLU} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerLibroTitolo} numberOfLines={1}>{libro?.titolo || 'Libro'}</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/profiloesterno', params: { id: utenteId === String(venditore_id) ? venditore_id : venditore_id } })} activeOpacity={0.7}>
              <Text style={s.headerSub}>
                {utenteId === String(venditore_id)
                  ? `Con: ${venditore?.nome?.split(' ')[0] || '?'}`
                  : `Venditore: ${venditore?.nome?.split(' ')[0] || '?'}`
                }
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity style={s.headerMenuBtn} onPress={() => setMostraMenu(true)} activeOpacity={0.7}>
          <Ionicons name="ellipsis-horizontal" size={20} color={BLU} />
        </TouchableOpacity>
      </View>

      {/* Banner libro */}
      {libro && (
        <View style={s.libroBanner}>
          <View style={s.libroIcona}>
            <Ionicons name="book-outline" size={13} color={BLU} />
          </View>
          <View style={s.libroInfo}>
            <Text style={s.libroTitolo} numberOfLines={1}>{libro.titolo}</Text>
            <Text style={s.libroPrezzo}>€{libro.prezzo}</Text>
          </View>
          {acquistato ? (
            <View style={s.libroBtnVenduto}>
              <Text style={s.libroBtnVendutoText}>Venduto</Text>
            </View>
          ) : (
            <InteractiveButton
              style={s.libroBtnAcquista}
              onPress={() => router.push({ pathname: '/acquisto', params: { libro_id, venditore_id, prezzo_concordato: libro.prezzo, prezzo_originale: libro.prezzo } })}
            >
              <Text style={s.libroBtnAcquistaText}>Acquista</Text>
            </InteractiveButton>
          )}
        </View>
      )}

      {!chatLiberaAbilitata && mostraBannerPreAcquisto && (
        <View style={s.preAcquistoBanner}>
          <Text style={s.preAcquistoBannerText}>{"Per accedere alla chat prima procedere all'acquisto/vendita"}</Text>
          <TouchableOpacity
            style={s.preAcquistoBannerClose}
            onPress={() => setMostraBannerPreAcquisto(false)}
            activeOpacity={0.7}
          >
            <Text style={s.preAcquistoBannerCloseText}>X</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Feed messaggi */}
      <FlatList
        ref={flatListRef}
        data={feed}
        keyExtractor={(item) => `${item._tipo}-${item.id}`}
        contentContainerStyle={{ padding: 14, gap: 8 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          if (item._tipo === 'proposta') {
            return (
              <BollaOfferta
                proposta={item}
                mia={item.mittente_id === utenteId}
                acquistato={acquistato}
                onAccetta={() => accettaOfferta(item)}
                onRifiuta={() => rifiutaOfferta(item)}
                onControproposta={(p) => inviaOfferta(p)}
              />
            );
          }
          if (item.tipo === 'sistema') {
            return null;
          }
          const mio = item.mittente_id === utenteId;
          return (
            <View style={mio ? s.msgInviato : s.msgRicevuto}>
              {!mio && (
                <View style={s.avatarTiny}>
                  <Text style={s.avatarTinyText}>{item.utenti?.nome?.charAt(0).toUpperCase() || '?'}</Text>
                </View>
              )}
              <View style={mio ? s.bubbleInviato : s.bubbleRicevuto}>
                <Text style={mio ? s.testoInviato : s.testoRicevuto}>{item.testo}</Text>
                <Text style={mio ? s.oraInviato : s.oraRicevuto}>
                  {new Date(item.created_at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={s.emptyContainer}>
            <Ionicons name="chatbubble-outline" size={40} color={TESTO3} style={{ marginBottom: 12 }} />
            <Text style={s.emptyText}>Inizia la conversazione</Text>
          </View>
        }
      />

      {/* Input area */}
      <View style={s.inputArea}>
        {!acquistato && (!offertaAttiva || miaOffertaAttiva) && (
          <View style={miaOffertaAttiva ? s.offertaActionsRow : undefined}>
            <TouchableOpacity
              style={[s.btnOfferta, miaOffertaAttiva && s.btnOffertaAttiva, miaOffertaAttiva && s.btnOffertaInRow]}
              onPress={() => setMostraModalOfferta(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="pricetag-outline" size={15} color={miaOffertaAttiva ? '#E65100' : BLU} />
              <Text style={[s.btnOffertaText, miaOffertaAttiva && { color: '#E65100' }]}>
                {miaOffertaAttiva ? 'Modifica offerta' : 'Fai un\'offerta'}
              </Text>
            </TouchableOpacity>
            {miaOffertaAttiva && (
              <TouchableOpacity
                style={s.btnAnnullaOfferta}
                onPress={annullaOfferta}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle-outline" size={15} color="#FF3B30" />
                <Text style={s.btnAnnullaOffertaText}>Annulla offerta</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        {!chatLiberaAbilitata && (
          <View style={s.quickWrap}>
            <Text style={s.quickLabel}>Messaggi rapidi (fase trattativa)</Text>
            <View style={s.quickCategoryRow}>
              <InteractiveButton
                style={[
                  s.quickCategoryBtn,
                  s.quickCategoryBtnDomande,
                  categoriaRapida === 'domande' && s.quickCategoryBtnDomandeActive,
                ]}
                onPress={() => setCategoriaRapida((prev) => (prev === 'domande' ? null : 'domande'))}
              >
                <Text
                  style={[
                    s.quickCategoryBtnText,
                    s.quickCategoryBtnTextDomande,
                    categoriaRapida === 'domande' && s.quickCategoryBtnTextDomandeActive,
                  ]}
                >
                  Domande
                </Text>
              </InteractiveButton>
              <InteractiveButton
                style={[
                  s.quickCategoryBtn,
                  s.quickCategoryBtnRisposte,
                  categoriaRapida === 'risposte' && s.quickCategoryBtnRisposteActive,
                ]}
                onPress={() => setCategoriaRapida((prev) => (prev === 'risposte' ? null : 'risposte'))}
              >
                <Text
                  style={[
                    s.quickCategoryBtnText,
                    s.quickCategoryBtnTextRisposte,
                    categoriaRapida === 'risposte' && s.quickCategoryBtnTextRisposteActive,
                  ]}
                >
                  Risposte
                </Text>
              </InteractiveButton>
            </View>
            {categoriaRapida === 'domande' && (
              <ScrollView horizontal={false} style={{ maxHeight: 180 }} showsVerticalScrollIndicator={false}>
                <View style={s.quickRow}>
                  {DOMANDE_RAPIDE.map((msg) => (
                    <InteractiveButton key={msg} style={s.quickChip} onPress={() => inviaMessaggioRapido(msg)}>
                      <Text style={s.quickChipText}>{msg}</Text>
                    </InteractiveButton>
                  ))}
                </View>
              </ScrollView>
            )}
            {categoriaRapida === 'risposte' && (
              <ScrollView horizontal={false} style={{ maxHeight: 180 }} showsVerticalScrollIndicator={false}>
                <View style={s.quickRow}>
                  {RISPOSTE_RAPIDE.map((risposta) => (
                    <InteractiveButton key={risposta} style={s.quickReplyChip} onPress={() => inviaMessaggioRapido(risposta)}>
                      <Text style={s.quickReplyChipText}>{risposta}</Text>
                    </InteractiveButton>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        )}
        {chatLiberaAbilitata && (
          <View style={s.inputRow}>
            <View style={s.inputContainer}>
              <TextInput
                style={s.input}
                placeholder="Messaggio..."
                placeholderTextColor={TESTO3}
                value={testo}
                onChangeText={setTesto}
                multiline
              />
            </View>
            <InteractiveButton style={s.btnInvia} onPress={inviaMessaggio}>
              <Ionicons name="arrow-up" size={17} color="#fff" />
            </InteractiveButton>
          </View>
        )}
      </View>

      {/* Modal menu tre punti */}
      <Modal visible={mostraMenu} transparent animationType="fade" onRequestClose={() => setMostraMenu(false)}>
        <TouchableOpacity style={s.menuOverlay} activeOpacity={1} onPress={() => setMostraMenu(false)}>
          <View style={s.menuSheet}>
            <View style={s.menuHandle} />
            <Text style={s.menuTitolo}>Opzioni chat</Text>

            <TouchableOpacity style={s.menuVoce} onPress={() => { setMostraMenu(false); router.push({ pathname: '/profiloesterno', params: { id: venditore_id } }); }} activeOpacity={0.7}>
              <View style={[s.menuIconaWrap, { backgroundColor: '#E8F0FE' }]}>
                <Ionicons name="person-outline" size={16} color={BLU} />
              </View>
              <Text style={s.menuVoceTesto}>Visualizza profilo venditore</Text>
              <Ionicons name="chevron-forward" size={15} color="#C7C7CC" />
            </TouchableOpacity>

            <View style={s.menuDivider} />

            <TouchableOpacity style={s.menuVoce} onPress={() => { setMostraMenu(false); router.push({ pathname: '/libro', params: { id: libro_id } }); }} activeOpacity={0.7}>
              <View style={[s.menuIconaWrap, { backgroundColor: '#E8F0FE' }]}>
                <Ionicons name="book-outline" size={16} color={BLU} />
              </View>
              <Text style={s.menuVoceTesto}>Visualizza annuncio</Text>
              <Ionicons name="chevron-forward" size={15} color="#C7C7CC" />
            </TouchableOpacity>

            <View style={s.menuDivider} />

            <TouchableOpacity style={s.menuVoce} onPress={eliminaChat} activeOpacity={0.7}>
              <View style={[s.menuIconaWrap, { backgroundColor: '#FFEBEE' }]}>
                <Ionicons name="trash-outline" size={16} color="#FF3B30" />
              </View>
              <Text style={[s.menuVoceTesto, { color: '#FF3B30' }]}>Elimina conversazione</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.menuBtnAnnulla} onPress={() => setMostraMenu(false)} activeOpacity={0.7}>
              <Text style={s.menuBtnAnnullaText}>Annulla</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ModalOfferta
        visible={mostraModalOfferta}
        prezzoOrigine={libro?.prezzo || 0}
        offertaAttiva={miaOffertaAttiva ? offertaAttiva : null}
        onClose={() => setMostraModalOfferta(false)}
        onInvia={inviaOfferta}
      />

    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: SFONDO },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: SFONDO },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 52 : 20,
    paddingHorizontal: 12, paddingBottom: 12,
    backgroundColor: CARD,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  headerBackBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(60,60,67,0.08)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 8,
  },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLibroIcona: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: BLU_LIGHT, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  headerLibroTitolo: { fontSize: 15, fontWeight: '600', color: TESTO },
  headerSub: { fontSize: 12, color: BLU, marginTop: 1 },

  // Banner libro
  libroBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: CARD, paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: DIVIDER,
  },
  libroIcona: {
    width: 34, height: 44, borderRadius: 6,
    backgroundColor: BLU_LIGHT, alignItems: 'center', justifyContent: 'center',
  },
  libroInfo: { flex: 1 },
  libroTitolo: { fontSize: fs.base, fontWeight: '600', color: TESTO },
  libroPrezzo: { fontSize: fs.sm, color: TESTO2, marginTop: 2 },
  libroBtnAcquista: {
    backgroundColor: BLU, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  libroBtnAcquistaText: { color: '#fff', fontSize: fs.sm, fontWeight: '600' },
  libroBtnVenduto: {
    backgroundColor: 'rgba(60,60,67,0.08)', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  libroBtnVendutoText: { color: TESTO2, fontSize: fs.sm },
  preAcquistoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: BLU_LIGHT,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DIVIDER,
  },
  preAcquistoBannerText: { flex: 1, color: BLU, fontSize: fs.sm, fontWeight: '600' },
  preAcquistoBannerClose: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(21,101,192,0.12)',
  },
  preAcquistoBannerCloseText: { color: BLU, fontSize: fs.base, fontWeight: '700' },

  // Messaggi
  msgInviato: { flexDirection: 'row', justifyContent: 'flex-end' },
  msgRicevuto: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  avatarTiny: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: BLU, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  avatarTinyText: { color: '#fff', fontSize: 8, fontWeight: '600' },
  bubbleInviato: {
    backgroundColor: BLU, borderRadius: 18, borderBottomRightRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10, maxWidth: '75%',
  },
  bubbleRicevuto: {
    backgroundColor: CARD, borderRadius: 18, borderBottomLeftRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10, maxWidth: '75%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  testoInviato: { color: '#fff', fontSize: fs.lg, lineHeight: 22, marginBottom: 4 },
  testoRicevuto: { color: TESTO, fontSize: fs.lg, lineHeight: 22, marginBottom: 4 },
  oraInviato: { color: 'rgba(255,255,255,0.55)', fontSize: fs.xs, textAlign: 'right' },
  oraRicevuto: { color: TESTO3, fontSize: fs.xs, textAlign: 'right' },
  msgSistema: { alignItems: 'center', marginVertical: 4 },
  msgSistemaText: {
    fontSize: fs.sm, color: TESTO2,
    backgroundColor: 'rgba(60,60,67,0.08)',
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12,
  },
  emptyContainer: { paddingTop: 60, alignItems: 'center' },
  emptyText: { color: TESTO3, fontSize: fs.lg },

  // Offerta bolla
  offertaWrap: { width: '100%', marginVertical: 2 },
  offertaCard: { width: '78%', borderRadius: 18, padding: 14 },
  offertaCardMia: { backgroundColor: BLU, borderBottomRightRadius: 4 },
  offertaCardAltrui: {
    backgroundColor: CARD, borderBottomLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth, borderColor: BLU_LIGHT,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  offertaHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  offertaHeaderText: { fontSize: fs.sm, fontWeight: '600', letterSpacing: 0.3 },
  offertaPrezzo: { fontSize: fs.xl7, fontWeight: '700', marginBottom: 6 },
  offertaStato: { fontSize: fs.sm, fontWeight: '500' },
  offertaTimer: { fontSize: fs.sm, fontWeight: '600' },
  offertaOra: { fontSize: fs.xs, marginTop: 4 },
  offertaAzioni: { marginTop: 12, gap: 8 },
  btnAccetta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#1B873F', borderRadius: 12, paddingVertical: 10,
  },
  btnAccettaText: { color: '#fff', fontSize: fs.lg, fontWeight: '600' },
  offertaBtnRow2: { flexDirection: 'row', gap: 8 },
  btnContro: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    backgroundColor: BLU_LIGHT, borderRadius: 12, paddingVertical: 9,
  },
  btnControText: { color: BLU, fontSize: fs.base, fontWeight: '500' },
  btnRifiuta: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    backgroundColor: '#FFF0F0', borderRadius: 12, paddingVertical: 9,
  },
  btnRifiutaText: { color: '#FF3B30', fontSize: fs.base, fontWeight: '500' },
  controWrap: { marginTop: 10, gap: 8 },
  controLabel: { fontSize: fs.sm, color: BLU, fontWeight: '500' },
  controRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  controEuro: { fontSize: fs.xl3, color: BLU, fontWeight: '600' },
  controInput: {
    flex: 1, backgroundColor: SFONDO, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 6,
    fontSize: fs.xl2, color: TESTO,
    borderWidth: StyleSheet.hairlineWidth, borderColor: BLU_LIGHT,
  },
  controBtnRow: { flexDirection: 'row', gap: 8 },
  controBtnConferma: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    backgroundColor: '#1B873F', borderRadius: 10, paddingVertical: 9,
  },
  controBtnConfermaText: { color: '#fff', fontSize: fs.sm, fontWeight: '600' },
  controBtnAnnulla: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#E5E5EA', borderRadius: 10, paddingVertical: 9,
  },
  controBtnAnnullaText: { color: '#1C1C1E', fontSize: fs.sm, fontWeight: '600' },

  // Input area
  inputArea: {
    backgroundColor: CARD,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DIVIDER,
    paddingBottom: Platform.OS === 'ios' ? 28 : 8,
  },
  btnOfferta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginHorizontal: 12, marginTop: 10, marginBottom: 4,
    backgroundColor: BLU_LIGHT, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  btnOffertaAttiva: { backgroundColor: '#FFF3E0' },
  btnOffertaText: { fontSize: fs.base, color: BLU, fontWeight: '500' },
  btnOffertaInRow: { marginHorizontal: 0, marginTop: 0, marginBottom: 0 },
  offertaActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    gap: 8,
  },
  btnAnnullaOfferta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  btnAnnullaOffertaText: { fontSize: fs.base, color: '#FF3B30', fontWeight: '500' },
  quickWrap: { marginHorizontal: 12, marginTop: 8, gap: 8 },
  quickLabel: { fontSize: fs.sm, color: TESTO2, fontWeight: '600' },
  quickCategoryRow: { flexDirection: 'row', gap: 8 },
  quickCategoryBtn: {
    backgroundColor: 'rgba(60,60,67,0.08)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  quickCategoryBtnDomande: { backgroundColor: VIOLET_LIGHT },
  quickCategoryBtnDomandeActive: { backgroundColor: VIOLET_LIGHT_ACTIVE },
  quickCategoryBtnRisposte: { backgroundColor: TURQUOISE_LIGHT },
  quickCategoryBtnRisposteActive: { backgroundColor: TURQUOISE_LIGHT_ACTIVE },
  quickCategoryBtnText: { color: TESTO2, fontSize: fs.sm, fontWeight: '600' },
  quickCategoryBtnTextDomande: { color: VIOLET },
  quickCategoryBtnTextDomandeActive: { color: VIOLET },
  quickCategoryBtnTextRisposte: { color: TURQUOISE },
  quickCategoryBtnTextRisposteActive: { color: TURQUOISE },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: {
    backgroundColor: VIOLET_LIGHT,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickChipText: { color: VIOLET, fontSize: fs.sm, fontWeight: '500' },
  quickReplyChip: {
    backgroundColor: TURQUOISE_LIGHT,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickReplyChipText: { color: TURQUOISE, fontSize: fs.sm, fontWeight: '500' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4 },
  inputContainer: {
    flex: 1, backgroundColor: SFONDO, borderRadius: 22,
    paddingHorizontal: 14, paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth, borderColor: DIVIDER,
  },
  input: { fontSize: fs.lg, color: TESTO, maxHeight: 80 },
  btnInvia: {
    width: 36, height: 36, backgroundColor: BLU,
    borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },

  headerMenuBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(60,60,67,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  // Modal menu
  menuOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: CARD,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 16, paddingBottom: 40, paddingTop: 12,
  },
  menuHandle: {
    width: 36, height: 4, backgroundColor: DIVIDER,
    borderRadius: 2, alignSelf: 'center', marginBottom: 16,
  },
  menuTitolo: {
    fontSize: fs.lg, fontWeight: '600', color: TESTO,
    marginBottom: 16, paddingHorizontal: 4,
  },
  menuVoce: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 4,
  },
  menuIconaWrap: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  menuVoceTesto: { flex: 1, fontSize: fs.lg, color: TESTO },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: DIVIDER, marginLeft: 48,
  },
  menuBtnAnnulla: {
    marginTop: 12, backgroundColor: 'rgba(60,60,67,0.08)',
    borderRadius: 14, padding: 14, alignItems: 'center',
  },
  menuBtnAnnullaText: { fontSize: fs.lg, fontWeight: '600', color: TESTO },

  // Modal offerta
  modalSheet: { backgroundColor: CARD, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalSheetInner: { padding: 24, paddingBottom: 40 },
  modalHandle: {
    width: 36, height: 4, backgroundColor: DIVIDER,
    borderRadius: 2, alignSelf: 'center', marginBottom: 20,
  },
  modalTitolo: { fontSize: fs.xl4, fontWeight: '700', color: TESTO, marginBottom: 4 },
  modalSub: { fontSize: fs.md, color: TESTO2, marginBottom: 24 },
  modalInputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: SFONDO, borderRadius: 14,
    paddingHorizontal: 16, marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth, borderColor: DIVIDER,
  },
  modalEuro: { fontSize: fs.xl6, color: BLU, fontWeight: '600', marginRight: 4 },
  modalInput: { flex: 1, fontSize: fs.xl9, fontWeight: '700', color: BLU, paddingVertical: 16 },
  modalAzioni: { flexDirection: 'row', gap: 8 },
  modalBtnConferma: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#1B873F', borderRadius: 14, padding: 14,
    shadowColor: '#1B873F', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  modalBtnConfermaText: { fontSize: fs.lg, color: '#fff', fontWeight: '600' },
  modalBtnAnnulla: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#E5E5EA', borderRadius: 14, padding: 14,
  },
  modalBtnAnnullaText: { fontSize: fs.lg, color: '#1C1C1E', fontWeight: '600' },
});
