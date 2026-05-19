import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

const TERMINI = `TERMINI E CONDIZIONI D'USO — UniBooks

Ultimo aggiornamento: aprile 2026

1. ACCETTAZIONE DEI TERMINI
Utilizzando UniBooks accetti i presenti Termini e Condizioni. Se non li accetti, ti preghiamo di non utilizzare l'app.

2. DESCRIZIONE DEL SERVIZIO
UniBooks è una piattaforma che consente agli studenti universitari di comprare e vendere libri usati tra loro. UniBooks agisce esclusivamente come intermediario e non è parte delle transazioni tra utenti.

3. ACCOUNT UTENTE
Per utilizzare UniBooks devi registrarti con un'email valida. Sei responsabile della sicurezza del tuo account e di tutte le attività che avvengono sotto il tuo profilo.

4. COMPORTAMENTO DEGLI UTENTI
Gli utenti si impegnano a non pubblicare contenuti falsi, offensivi o illegali. UniBooks si riserva il diritto di rimuovere annunci e sospendere account che violino queste regole.

5. TRANSAZIONI
UniBooks non garantisce il completamento delle transazioni né la qualità dei libri venduti. Gli utenti sono responsabili di verificare lo stato dei libri prima dell'acquisto.

6. LIMITAZIONE DI RESPONSABILITÀ
UniBooks non è responsabile per danni diretti o indiretti derivanti dall'uso della piattaforma o dalle transazioni tra utenti.

7. MODIFICHE AI TERMINI
UniBooks si riserva il diritto di modificare i presenti termini in qualsiasi momento. Gli utenti saranno notificati delle modifiche significative.

8. CONTATTI
Per qualsiasi domanda: support@unibooks.it`;

const PRIVACY = `PRIVACY POLICY — UniBooks

Ultimo aggiornamento: aprile 2026

1. TITOLARE DEL TRATTAMENTO
UniBooks è il titolare del trattamento dei dati personali degli utenti registrati sulla piattaforma.

2. DATI RACCOLTI
Raccogliamo i seguenti dati:
- Nome, email
- Università, facoltà, anno di corso
- Foto profilo (opzionale)
- Annunci pubblicati e messaggi scambiati sulla piattaforma

3. FINALITÀ DEL TRATTAMENTO
I dati vengono utilizzati per:
- Gestire il tuo account e la tua esperienza sulla piattaforma
- Consentire le comunicazioni tra utenti
- Migliorare il servizio

4. CONSERVAZIONE DEI DATI
I tuoi dati vengono conservati fino all'eliminazione del tuo account. Dopo l'eliminazione, i dati vengono cancellati entro 30 giorni.

5. CONDIVISIONE CON TERZI
Non vendiamo né condividiamo i tuoi dati personali con terze parti, ad eccezione dei fornitori tecnici necessari al funzionamento del servizio (es. Supabase per il database).

6. DIRITTI DELL'UTENTE
Hai il diritto di accedere, modificare o eliminare i tuoi dati in qualsiasi momento dalle impostazioni dell'app.

7. COOKIE E TRACCIAMENTO
UniBooks non utilizza cookie di profilazione né sistemi di tracciamento pubblicitario.

8. CONTATTI
Per esercitare i tuoi diritti o per domande sulla privacy: privacy@unibooks.it`;

export default function Impostazioni() {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitolo, setModalTitolo] = useState('');
  const [modalTesto, setModalTesto] = useState('');

  const [notifiche, setNotifiche] = useState({
    messaggi: true,
    offerte_ricevute: true,
    offerte_accettate: true,
    libro_venduto: true,
    nuovi_libri_uni: false,
  });

  useEffect(() => {
    const caricaNotifiche = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('utenti')
        .select('notifiche_messaggi, notifiche_offerte_ricevute, notifiche_offerte_accettate, notifiche_libro_venduto, notifiche_nuovi_libri_uni')
        .eq('id', user.id)
        .single();
      if (data) {
        setNotifiche({
          messaggi: data.notifiche_messaggi,
          offerte_ricevute: data.notifiche_offerte_ricevute,
          offerte_accettate: data.notifiche_offerte_accettate,
          libro_venduto: data.notifiche_libro_venduto,
          nuovi_libri_uni: data.notifiche_nuovi_libri_uni,
        });
      }
    };
    caricaNotifiche();
  }, []);

  const aggiornaNotifica = async (chiave: keyof typeof notifiche, valore: boolean) => {
    setNotifiche(prev => ({ ...prev, [chiave]: valore }));
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('utenti').update({ [`notifiche_${chiave}`]: valore }).eq('id', user.id);
  };

  const apriModal = (titolo: string, testo: string) => {
    setModalTitolo(titolo);
    setModalTesto(testo);
    setModalVisible(true);
  };

  const logout = async () => {
    Alert.alert(
      'Esci dall\'account',
      'Sei sicuro di voler uscire?',
      [
        { text: 'Annulla', style: 'cancel' },
        { text: 'Esci', style: 'destructive', onPress: async () => { await supabase.auth.signOut(); } }
      ]
    );
  };

  const eliminaAccount = () => {
    Alert.alert(
      'Elimina account',
      'Sei sicuro? Questa azione è irreversibile e cancellerà tutti i tuoi dati.',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina',
          style: 'destructive',
          onPress: async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch(
              'https://amsjwaihvivqtiaehwja.supabase.co/functions/v1/smooth-endpoint',
              { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } }
            );
            const errorText = await response.text();
            console.log('Status:', response.status, 'Body:', errorText);
            if (response.ok) {
              await supabase.auth.signOut();
            } else {
              Alert.alert('Errore', 'Impossibile eliminare l\'account. Riprova.');
            }
          }
        }
      ]
    );
  };

  const cambiaPassword = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email);
    if (error) {
      Alert.alert('Errore', 'Impossibile inviare l\'email. Riprova.');
    } else {
      Alert.alert('Email inviata', `Controlla la tua casella di posta su ${user.email} per reimpostare la password.`);
    }
  };

  const renderSezione = (titolo: string) => (
    <Text style={styles.sezioneTitle}>{titolo}</Text>
  );

  const renderVoce = (icona: string, titolo: string, onPress: () => void, colore?: string) => (
    <TouchableOpacity style={styles.voce} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.voceSinistra}>
        <View style={[styles.iconaWrap, { backgroundColor: colore ? '#FFEBEE' : '#E8F0FE' }]}>
          <Ionicons name={icona as any} size={16} color={colore || '#1565C0'} />
        </View>
        <Text style={[styles.voceTitolo, colore ? { color: colore } : {}]}>{titolo}</Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color="#C7C7CC" />
    </TouchableOpacity>
  );

  const renderToggle = (icona: string, titolo: string, chiave: keyof typeof notifiche) => (
    <View style={styles.voce}>
      <View style={styles.voceSinistra}>
        <View style={styles.iconaWrap}>
          <Ionicons name={icona as any} size={16} color="#1565C0" />
        </View>
        <Text style={styles.voceTitolo}>{titolo}</Text>
      </View>
      <Switch
        value={notifiche[chiave]}
        onValueChange={(val) => aggiornaNotifica(chiave, val)}
        trackColor={{ false: '#E5E5EA', true: '#90CAF9' }}
        thumbColor={notifiche[chiave] ? '#1565C0' : '#FFFFFF'}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Impostazioni</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        {renderSezione('Account')}
        <View style={styles.gruppo}>
          {renderVoce('lock-closed-outline', 'Cambia password', cambiaPassword)}
          {renderVoce('trash-outline', 'Elimina account', eliminaAccount, '#FF3B30')}
        </View>

        {renderSezione('Notifiche')}
        <View style={styles.gruppo}>
          {renderToggle('chatbubble-outline', 'Messaggi', 'messaggi')}
          {renderToggle('pricetag-outline', 'Offerte ricevute', 'offerte_ricevute')}
          {renderToggle('checkmark-circle-outline', 'Offerte accettate/rifiutate', 'offerte_accettate')}
          {renderToggle('bag-check-outline', 'Libro venduto', 'libro_venduto')}
          {renderToggle('book-outline', 'Nuovi libri nella tua università', 'nuovi_libri_uni')}
        </View>

        {renderSezione('Legale')}
        <View style={styles.gruppo}>
          {renderVoce('document-text-outline', 'Termini e condizioni', () => apriModal('Termini e condizioni', TERMINI))}
          {renderVoce('shield-outline', 'Privacy policy', () => apriModal('Privacy policy', PRIVACY))}
        </View>

        {renderSezione('App')}
        <View style={styles.gruppo}>
          {renderVoce('information-circle-outline', 'Versione app', () => Alert.alert('UniBooks', 'Versione 1.0.0'))}
        </View>

        <TouchableOpacity style={styles.btnLogout} onPress={logout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={18} color="#FF3B30" />
          <Text style={styles.btnLogoutText}>Esci dall&apos;account</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* Modal Termini / Privacy */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitolo}>{modalTitolo}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color="#1C1C1E" />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Text style={styles.modalTesto}>{modalTesto}</Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  header: {
    backgroundColor: '#1565C0',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  sezioneTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 20,
    marginBottom: 6,
    paddingHorizontal: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gruppo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
  },
  voce: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  voceSinistra: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconaWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F0FE',
  },
  voceTitolo: { fontSize: 15, color: '#1C1C1E' },
  btnLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 15,
    marginTop: 20,
  },
  btnLogoutText: { color: '#FF3B30', fontSize: 15, fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  modalTitolo: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  modalTesto: { fontSize: 14, color: '#3A3A3C', lineHeight: 22 },
});
