import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { supabase } from '../supabase';
import { fs } from '../theme';

const BLU = '#1565C0';
const BLU_LIGHT = '#E8F0FE';
const SFONDO = '#F2F2F7';
const TESTO = '#000000';
const TESTO2 = '#6E6E73';
const TESTO3 = '#AEAEB2';

// Step: 'login' | 'otp_email' | 'otp_codice' | 'nuova_password'
type Step = 'login' | 'otp_email' | 'otp_codice' | 'nuova_password';

export default function Login() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('login');

  // Login
  const [mostraPassword, setMostraPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Reset password
  const [emailReset, setEmailReset] = useState('');
  const [codiceOtp, setCodiceOtp] = useState('');
  const [nuovaPassword, setNuovaPassword] = useState('');
  const [mostraNuovaPassword, setMostraNuovaPassword] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!email || !password) { Alert.alert('Attenzione', 'Inserisci email e password'); return; }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      Alert.alert('Errore', error.message.includes('Invalid login credentials')
        ? 'Email o password non corretti.' : error.message);
    } else {
      router.push('/');
    }
  };

  // ── Step 1: Invia OTP all'email ────────────────────────────────────────────
  const inviaOtp = async () => {
    if (!emailReset.trim() || !emailReset.includes('@')) {
      Alert.alert('Email non valida', 'Inserisci un\'email valida.');
      return;
    }
    setLoadingOtp(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: emailReset.trim(),
      options: { shouldCreateUser: false },
    });
    setLoadingOtp(false);
    if (error) {
      Alert.alert('Errore', error.message);
    } else {
      setStep('otp_codice');
    }
  };

  // ── Step 2: Verifica codice OTP ────────────────────────────────────────────
  const verificaOtp = async () => {
    if (codiceOtp.trim().length < 6) {
      Alert.alert('Codice non valido', 'Inserisci il codice a 6 cifre ricevuto via email.');
      return;
    }
    setLoadingOtp(true);
    const { error } = await supabase.auth.verifyOtp({
      email: emailReset.trim(),
      token: codiceOtp.trim(),
      type: 'magiclink',
    });
    setLoadingOtp(false);
    if (error) {
      Alert.alert('Codice errato', 'Il codice inserito non è corretto o è scaduto. Riprova.');
    } else {
      setStep('nuova_password');
    }
  };

  // ── Step 3: Imposta nuova password ─────────────────────────────────────────
  const impostaNuovaPassword = async () => {
    if (nuovaPassword.length < 6) {
      Alert.alert('Password troppo corta', 'La password deve essere di almeno 6 caratteri.');
      return;
    }
    setLoadingOtp(true);
    const { error } = await supabase.auth.updateUser({ password: nuovaPassword });
    setLoadingOtp(false);
    if (error) {
      Alert.alert('Errore', error.message);
    } else {
      Alert.alert('✅ Password aggiornata', 'La tua password è stata cambiata. Ora puoi accedere.', [
        { text: 'OK', onPress: () => { setStep('login'); setCodiceOtp(''); setNuovaPassword(''); setEmailReset(''); } }
      ]);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

      {/* Logo — sempre visibile */}
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Ionicons name="book-outline" size={44} color={BLU} />
        </View>
        <Text style={styles.logoTitolo}>UniBooks</Text>
        <Text style={styles.logoSottotitolo}>Compra e vendi libri universitari</Text>
      </View>

      {/* ── STEP: Login ──────────────────────────────────────────────────────── */}
      {step === 'login' && (
        <>
          <View style={styles.form}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputCard}>
              <Ionicons name="mail-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
              <TextInput style={styles.inputField} placeholder="mario.rossi@gmail.com"
                placeholderTextColor={TESTO3} keyboardType="email-address"
                autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputCard}>
              <Ionicons name="lock-closed-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
              <TextInput style={[styles.inputField, { flex: 1 }]} placeholder="••••••••"
                placeholderTextColor={TESTO3} secureTextEntry={!mostraPassword}
                value={password} onChangeText={setPassword} onSubmitEditing={handleLogin} />
              <TouchableOpacity onPress={() => setMostraPassword(!mostraPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name={mostraPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={TESTO3} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => { setEmailReset(email); setStep('otp_email'); }} activeOpacity={0.7}>
              <Text style={styles.dimenticato}>Password dimenticata?</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottoni}>
            <TouchableOpacity style={[styles.btnPrimario, loading && { opacity: 0.7 }]}
              onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.btnPrimarioText}>{loading ? 'Accesso in corso...' : 'Accedi'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnSecondario} onPress={() => router.push('/registrazione')} activeOpacity={0.7}>
              <Text style={styles.btnSecondarioText}>
                Non hai un account? <Text style={{ fontWeight: '600', color: BLU }}>Registrati</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* ── STEP: Inserisci email per OTP ─────────────────────────────────── */}
      {step === 'otp_email' && (
        <>
          <View style={styles.form}>
            <TouchableOpacity style={styles.backRow} onPress={() => setStep('login')} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={18} color={BLU} />
              <Text style={styles.backText}>Torna al login</Text>
            </TouchableOpacity>
            <Text style={styles.stepTitolo}>Reimposta password</Text>
            <Text style={styles.stepSottotitolo}>
              Inserisci la tua email. Ti invieremo un codice a 6 cifre per verificare la tua identità.
            </Text>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputCard}>
              <Ionicons name="mail-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
              <TextInput style={styles.inputField} placeholder="mario.rossi@gmail.com"
                placeholderTextColor={TESTO3} keyboardType="email-address"
                autoCapitalize="none" autoCorrect={false}
                value={emailReset} onChangeText={setEmailReset} />
            </View>
          </View>
          <View style={styles.bottoni}>
            <TouchableOpacity style={[styles.btnPrimario, loadingOtp && { opacity: 0.7 }]}
              onPress={inviaOtp} disabled={loadingOtp} activeOpacity={0.85}>
              <Text style={styles.btnPrimarioText}>{loadingOtp ? 'Invio in corso...' : 'Invia codice'}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* ── STEP: Inserisci codice OTP ────────────────────────────────────── */}
      {step === 'otp_codice' && (
        <>
          <View style={styles.form}>
            <TouchableOpacity style={styles.backRow} onPress={() => setStep('otp_email')} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={18} color={BLU} />
              <Text style={styles.backText}>Indietro</Text>
            </TouchableOpacity>
            <Text style={styles.stepTitolo}>Controlla la tua email</Text>
            <Text style={styles.stepSottotitolo}>
              Abbiamo inviato un codice a 6 cifre a {emailReset}. Inseriscilo qui sotto.
            </Text>
            <Text style={styles.label}>Codice di verifica</Text>
            <View style={styles.inputCard}>
              <Ionicons name="key-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
              <TextInput style={styles.inputField} placeholder="123456"
                placeholderTextColor={TESTO3} keyboardType="number-pad"
                maxLength={6} value={codiceOtp} onChangeText={setCodiceOtp} />
            </View>
            <TouchableOpacity onPress={inviaOtp} activeOpacity={0.7}>
              <Text style={styles.dimenticato}>Non hai ricevuto il codice? Reinvia</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.bottoni}>
            <TouchableOpacity style={[styles.btnPrimario, loadingOtp && { opacity: 0.7 }]}
              onPress={verificaOtp} disabled={loadingOtp} activeOpacity={0.85}>
              <Text style={styles.btnPrimarioText}>{loadingOtp ? 'Verifica in corso...' : 'Verifica codice'}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* ── STEP: Nuova password ──────────────────────────────────────────── */}
      {step === 'nuova_password' && (
        <>
          <View style={styles.form}>
            <Text style={styles.stepTitolo}>Nuova password</Text>
            <Text style={styles.stepSottotitolo}>Scegli una nuova password sicura per il tuo account.</Text>
            <Text style={styles.label}>Nuova password</Text>
            <View style={styles.inputCard}>
              <Ionicons name="lock-closed-outline" size={18} color={TESTO3} style={{ marginRight: 10 }} />
              <TextInput style={[styles.inputField, { flex: 1 }]} placeholder="••••••••"
                placeholderTextColor={TESTO3} secureTextEntry={!mostraNuovaPassword}
                value={nuovaPassword} onChangeText={setNuovaPassword} />
              <TouchableOpacity onPress={() => setMostraNuovaPassword(!mostraNuovaPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name={mostraNuovaPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={TESTO3} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.bottoni}>
            <TouchableOpacity style={[styles.btnPrimario, loadingOtp && { opacity: 0.7 }]}
              onPress={impostaNuovaPassword} disabled={loadingOtp} activeOpacity={0.85}>
              <Text style={styles.btnPrimarioText}>{loadingOtp ? 'Salvataggio...' : 'Salva nuova password'}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: SFONDO, paddingHorizontal: 24, justifyContent: 'center' },
  logoContainer: { alignItems: 'center', marginBottom: 36 },
  logo: {
    width: 84, height: 84, backgroundColor: BLU_LIGHT, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
    shadowColor: BLU, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 4,
  },
  logoTitolo: { fontSize: 32, fontWeight: '700', color: BLU, marginBottom: 4, letterSpacing: 0.3 },
  logoSottotitolo: { fontSize: 15, color: TESTO2, textAlign: 'center' },

  form: { marginBottom: 28 },
  label: { fontSize: 13, fontWeight: '600', color: TESTO2, marginBottom: 8, marginTop: 16 },
  inputCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  inputField: { flex: 1, fontSize: 16, color: TESTO },
  dimenticato: { fontSize: 14, color: BLU, textAlign: 'right', marginTop: 12, fontWeight: '500' },

  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  backText: { fontSize: 15, color: BLU },
  stepTitolo: { fontSize: 24, fontWeight: '700', color: TESTO, marginBottom: 8 },
  stepSottotitolo: { fontSize: 14, color: TESTO2, lineHeight: 21 },

  bottoni: { gap: 12 },
  btnPrimario: {
    backgroundColor: BLU, borderRadius: 16, paddingVertical: 16, alignItems: 'center',
    shadowColor: BLU, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  btnPrimarioText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  btnSecondario: { padding: 10, alignItems: 'center' },
  btnSecondarioText: { color: TESTO2, fontSize: 15 },
});
