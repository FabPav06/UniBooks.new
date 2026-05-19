import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert, Animated, KeyboardAvoidingView, Platform,
  ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View
} from 'react-native';
import { supabase } from '../supabase';

const STEP_TOTALI = 5;
const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const CARD = '#FFFFFF';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';

export default function Registrazione() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [universitaId, setUniversitaId] = useState('');
  const [universitaNome, setUniversitaNome] = useState('');
  const [facoltaId, setFacoltaId] = useState('');
  const [facoltaNome, setFacoltaNome] = useState('');
  const [anno, setAnno] = useState('');
  const [mostraPassword, setMostraPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listaUniversita, setListaUniversita] = useState<any[]>([]);
  const [listaFacolta, setListaFacolta] = useState<any[]>([]);
  const [ricercaUni, setRicercaUni] = useState('');
  const [ricercaFac, setRicercaFac] = useState('');
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const ANNI = ['1°', '2°', '3°', '4°', '5°', 'Magistrale'];

  useEffect(() => { caricaUniversita(); }, []);
  useEffect(() => {
    if (universitaId) caricaFacolta(universitaId);
    else setListaFacolta([]);
  }, [universitaId]);

  const caricaUniversita = async () => {
    const { data } = await supabase.from('universita').select('*').order('nome');
    setListaUniversita(data || []);
  };

  const caricaFacolta = async (uniId: string) => {
    const { data } = await supabase.from('facolta').select('*').eq('universita_id', uniId).order('nome');
    setListaFacolta(data || []);
  };

  const universitaFiltrate = ricercaUni.trim()
    ? listaUniversita.filter(u =>
        u.nome.toLowerCase().includes(ricercaUni.toLowerCase()) ||
        u.citta?.toLowerCase().includes(ricercaUni.toLowerCase()))
    : listaUniversita;

  const facoltaFiltrate = ricercaFac.trim()
    ? listaFacolta.filter(f => f.nome.toLowerCase().includes(ricercaFac.toLowerCase()))
    : listaFacolta;

  const animaStep = (cb: () => void) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 110, useNativeDriver: true }).start(() => {
      cb();
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  };

  const avanti = async () => {
    if (step < STEP_TOTALI) { animaStep(() => setStep(s => s + 1)); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { nome, universita: universitaNome, facolta: facoltaNome, anno } }
      });
      if (error) { Alert.alert('Errore', error.message); return; }
      if (data.user) {
        const { error: ie } = await supabase.from('utenti').insert({
          id: data.user.id, nome, email,
          universita: universitaNome, facolta: facoltaNome, anno,
        });
        if (ie) { Alert.alert('Errore', ie.message); return; }
        router.push('/');
      }
    } catch (e) { Alert.alert('Errore', String(e)); }
    finally { setLoading(false); }
  };

  const indietro = () => {
    if (step > 1) animaStep(() => setStep(s => s - 1));
    else router.push('/login');
  };

  const mostraDialogRichiesta = (tipo: 'universita' | 'facolta') => {
    const label = tipo === 'universita' ? 'università' : 'facoltà';
    Alert.prompt(
      `Segnala ${label} mancante`,
      `Scrivi il nome della tua ${label}. La valuteremo e la aggiungeremo presto.`,
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Invia', onPress: async (text) => {
            if (!text || text.trim().length < 3) return;
            const { data: { user } } = await supabase.auth.getUser();
            await supabase.from('richieste_aggiunta').insert({
              tipo, valore_richiesto: text.trim(),
              universita_riferimento: tipo === 'facolta' ? universitaNome : null,
              utente_id: user?.id ?? null,
            });
            Alert.alert('Grazie!', 'Richiesta inviata. La valuteremo al più presto.');
          }
        }
      ], 'plain-text'
    );
  };

  const abilitaAvanti = () => {
    if (step === 1) return email.includes('@') && email.includes('.');
    if (step === 2) return password.length >= 6 && /\d/.test(password) && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
    if (step === 3) return nome.trim().length >= 2;
    if (step === 4) return !!universitaId;
    if (step === 5) return !!facoltaId && !!anno;
    return true;
  };

  const renderBarra = () => (
    <View style={styles.barra}>
      {Array.from({ length: STEP_TOTALI }).map((_, i) => (
        <View key={i} style={[styles.barraSeg, i < step && styles.barraSegAttivo]} />
      ))}
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case 1: return (
        <View style={styles.stepContainer}>
          {renderBarra()}
          <Text style={styles.titolo}>Qual è la tua email?</Text>
          <Text style={styles.sottotitolo}>Usata per accedere al tuo account</Text>
          <View style={styles.inputCard}>
            <Ionicons name="mail-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
            <TextInput style={styles.inputField} placeholder="mario.rossi@gmail.com" placeholderTextColor={TESTO3}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} />
          </View>
          <Text style={styles.hint}>Non condivideremo mai la tua email</Text>
        </View>
      );

      case 2: return (
        <View style={styles.stepContainer}>
          {renderBarra()}
          <Text style={styles.titolo}>Crea una password</Text>
          <Text style={styles.sottotitolo}>Minimo 6 caratteri, un numero e un carattere speciale</Text>
          <View style={styles.inputCard}>
            <Ionicons name="lock-closed-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
            <TextInput style={[styles.inputField, { flex: 1 }]} placeholder="••••••••" placeholderTextColor={TESTO3}
              secureTextEntry={!mostraPassword} value={password} onChangeText={setPassword} />
            <TouchableOpacity onPress={() => setMostraPassword(!mostraPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={mostraPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={TESTO3} />
            </TouchableOpacity>
          </View>
          <View style={styles.checkList}>
            <View style={styles.checkItem}>
              <Ionicons name={password.length >= 6 ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={password.length >= 6 ? '#34C759' : TESTO3} />
              <Text style={[styles.checkText, password.length >= 6 && { color: TESTO2 }]}>Almeno 6 caratteri</Text>
            </View>
            <View style={styles.checkItem}>
              <Ionicons name={/\d/.test(password) ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={/\d/.test(password) ? '#34C759' : TESTO3} />
              <Text style={[styles.checkText, /\d/.test(password) && { color: TESTO2 }]}>Contiene un numero</Text>
            </View>
            <View style={styles.checkItem}>
              <Ionicons name={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? '#34C759' : TESTO3} />
              <Text style={[styles.checkText, /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) && { color: TESTO2 }]}>Contiene un carattere speciale (!@#$...)</Text>
            </View>
          </View>
        </View>
      );

      case 3: return (
        <View style={styles.stepContainer}>
          {renderBarra()}
          <Text style={styles.titolo}>Come ti chiami?</Text>
          <Text style={styles.sottotitolo}>Il tuo nome sarà visibile agli altri utenti</Text>
          <View style={styles.inputCard}>
            <Ionicons name="person-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
            <TextInput style={styles.inputField} placeholder="Mario Rossi" placeholderTextColor={TESTO3}
              autoCapitalize="words" value={nome} onChangeText={setNome} />
          </View>
        </View>
      );

      case 4: return (
        <View style={[styles.stepContainer, { flex: 1 }]}>
          {renderBarra()}
          <Text style={styles.titolo}>La tua università</Text>
          <Text style={styles.sottotitolo}>Troveremo i libri più vicini a te</Text>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={16} color={TESTO3} />
            <TextInput style={styles.searchInput} placeholder="Cerca università o città..." placeholderTextColor={TESTO3}
              value={ricercaUni} onChangeText={setRicercaUni} />
            {ricercaUni.length > 0 && (
              <TouchableOpacity onPress={() => setRicercaUni('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color={TESTO3} />
              </TouchableOpacity>
            )}
          </View>
          <ScrollView style={{ flex: 1, marginTop: 10 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.listaCard}>
              {universitaFiltrate.length === 0
                ? <View style={styles.emptyRow}><Text style={styles.emptyText}>{listaUniversita.length === 0 ? 'Caricamento...' : 'Nessun risultato'}</Text></View>
                : universitaFiltrate.map((item, index) => (
                  <TouchableOpacity key={item.id}
                    style={[styles.listaItem, index < universitaFiltrate.length - 1 && styles.listaItemBorder, universitaId === item.id && styles.listaItemAttivo]}
                    onPress={() => { setUniversitaId(item.id); setUniversitaNome(item.nome); setFacoltaId(''); setFacoltaNome(''); }}
                    activeOpacity={0.7}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.listaItemTesto, universitaId === item.id && styles.listaItemTestoAttivo]}>{item.nome}</Text>
                      {item.citta && <Text style={styles.listaItemSub}>{item.citta}</Text>}
                    </View>
                    {universitaId === item.id && <Ionicons name="checkmark-circle-sharp" size={20} color={BLU} />}
                  </TouchableOpacity>
                ))
              }
              <TouchableOpacity style={[styles.listaItem, styles.nonPresenteRow]} onPress={() => mostraDialogRichiesta('universita')} activeOpacity={0.7}>
                <Ionicons name="add-circle-outline" size={18} color={BLU} style={{ marginRight: 10 }} />
                <Text style={styles.nonPresenteTesto}>La mia università non è presente</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      );

      case 5: return (
        <View style={[styles.stepContainer, { flex: 1 }]}>
          {renderBarra()}
          <Text style={styles.titolo}>Cosa studi?</Text>
          <Text style={styles.sottotitolo}>Ti mostriamo i libri più utili per te</Text>
          {universitaNome ? (
            <View style={styles.recapUni}>
              <Ionicons name="business-outline" size={14} color={BLU} />
              <Text style={styles.recapUniTesto} numberOfLines={1}>{universitaNome}</Text>
            </View>
          ) : null}
          <Text style={styles.label}>Facoltà</Text>
          {!universitaId ? (
            <View style={styles.warningBox}>
              <Ionicons name="information-circle-outline" size={16} color={TESTO2} />
              <Text style={styles.warningText}>Torna indietro e seleziona prima la tua università.</Text>
            </View>
          ) : (
            <>
              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={16} color={TESTO3} />
                <TextInput style={styles.searchInput} placeholder="Cerca facoltà..." placeholderTextColor={TESTO3}
                  value={ricercaFac} onChangeText={setRicercaFac} />
                {ricercaFac.length > 0 && (
                  <TouchableOpacity onPress={() => setRicercaFac('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={16} color={TESTO3} />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView style={{ maxHeight: 210, marginTop: 10 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <View style={styles.listaCard}>
                  {facoltaFiltrate.length === 0
                    ? <View style={styles.emptyRow}><Text style={styles.emptyText}>Nessuna facoltà trovata</Text></View>
                    : facoltaFiltrate.map((item, index) => (
                      <TouchableOpacity key={item.id}
                        style={[styles.listaItem, index < facoltaFiltrate.length - 1 && styles.listaItemBorder, facoltaId === item.id && styles.listaItemAttivo]}
                        onPress={() => { setFacoltaId(item.id); setFacoltaNome(item.nome); }}
                        activeOpacity={0.7}>
                        <Text style={[styles.listaItemTesto, facoltaId === item.id && styles.listaItemTestoAttivo]}>{item.nome}</Text>
                        {facoltaId === item.id && <Ionicons name="checkmark-circle-sharp" size={20} color={BLU} />}
                      </TouchableOpacity>
                    ))
                  }
                  <TouchableOpacity style={[styles.listaItem, styles.nonPresenteRow]} onPress={() => mostraDialogRichiesta('facolta')} activeOpacity={0.7}>
                    <Ionicons name="add-circle-outline" size={18} color={BLU} style={{ marginRight: 10 }} />
                    <Text style={styles.nonPresenteTesto}>La mia facoltà non è presente</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </>
          )}
          <Text style={[styles.label, { marginTop: 20 }]}>Anno di corso</Text>
          <View style={styles.anniRow}>
            {ANNI.map((a) => (
              <TouchableOpacity key={a} style={[styles.annoBadge, anno === a && styles.annoBadgeAttivo]} onPress={() => setAnno(a)} activeOpacity={0.7}>
                <Text style={[styles.annoText, anno === a && styles.annoTextAttivo]}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: SFONDO }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <TouchableOpacity onPress={indietro} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={22} color={BLU} />
          <Text style={styles.backText}>Indietro</Text>
        </TouchableOpacity>
        <Text style={styles.headerStep}>{step} di {STEP_TOTALI}</Text>
        <View style={{ width: 70 }} />
      </View>

      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {renderStep()}
        </ScrollView>
      </Animated.View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btnAvanti, !abilitaAvanti() && styles.btnAvantiDisabled]}
          onPress={avanti}
          disabled={!abilitaAvanti() || loading}
          activeOpacity={0.85}
        >
          <Text style={styles.btnAvantiText}>
            {loading ? 'Creazione account...' : step === STEP_TOTALI ? 'Inizia ad usare UniBooks' : 'Continua'}
          </Text>
          {!loading && step < STEP_TOTALI && <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 56 : 24, paddingBottom: 12,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 70 },
  backText: { fontSize: 16, color: BLU },
  headerStep: { fontSize: 13, color: TESTO2, fontWeight: '500' },
  stepContainer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  footer: { padding: 20, paddingBottom: Platform.OS === 'ios' ? 36 : 20 },

  barra: { flexDirection: 'row', gap: 5, marginBottom: 32 },
  barraSeg: { flex: 1, height: 3, backgroundColor: 'rgba(60,60,67,0.12)', borderRadius: 2 },
  barraSegAttivo: { backgroundColor: BLU },

  titolo: { fontSize: 28, fontWeight: '700', color: TESTO, marginBottom: 6, letterSpacing: 0.3 },
  sottotitolo: { fontSize: 15, color: TESTO2, marginBottom: 28, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: '600', color: TESTO2, marginBottom: 10, letterSpacing: 0.2 },
  hint: { fontSize: 12, color: TESTO3, marginTop: 10 },

  inputCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: CARD, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  inputField: { flex: 1, fontSize: 16, color: TESTO },

  checkList: { marginTop: 16, gap: 10 },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkText: { fontSize: 14, color: TESTO3 },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: CARD, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 11,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  searchInput: { flex: 1, fontSize: 15, color: TESTO },

  listaCard: {
    backgroundColor: CARD, borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  listaItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  listaItemBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(60,60,67,0.12)' },
  listaItemAttivo: { backgroundColor: BLU_LIGHT },
  listaItemTesto: { fontSize: 15, color: TESTO, flex: 1 },
  listaItemTestoAttivo: { color: BLU, fontWeight: '500' },
  listaItemSub: { fontSize: 12, color: TESTO3, marginTop: 2 },
  emptyRow: { padding: 20, alignItems: 'center' },
  emptyText: { color: TESTO3, fontSize: 14 },

  nonPresenteRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(60,60,67,0.12)' },
  nonPresenteTesto: { fontSize: 15, color: BLU },

  recapUni: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: BLU_LIGHT, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 9, marginBottom: 20,
  },
  recapUniTesto: { fontSize: 13, color: BLU, fontWeight: '600', flex: 1 },

  warningBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: CARD, borderRadius: 12, padding: 14, marginBottom: 16,
  },
  warningText: { fontSize: 14, color: TESTO2, flex: 1, lineHeight: 20 },

  anniRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  annoBadge: {
    borderWidth: 1.5, borderColor: 'rgba(60,60,67,0.18)',
    borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10,
    backgroundColor: CARD,
  },
  annoBadgeAttivo: { backgroundColor: BLU, borderColor: BLU },
  annoText: { fontSize: 14, color: TESTO2, fontWeight: '500' },
  annoTextAttivo: { color: '#FFFFFF' },

  btnAvanti: {
    backgroundColor: BLU, borderRadius: 16,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: BLU, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  btnAvantiDisabled: { backgroundColor: 'rgba(60,60,67,0.15)', shadowOpacity: 0 },
  btnAvantiText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
