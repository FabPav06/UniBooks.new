import { Ionicons } from '@expo/vector-icons';
import { fs } from '../theme';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../supabase';

export default function ModificaProfilo() {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [universita, setUniversita] = useState('');
  const [facolta, setFacolta] = useState('');
  const [anno, setAnno] = useState('');
  const [loading, setLoading] = useState(true);
  const [fotoProfilo, setFotoProfilo] = useState<string | null>(null);
  const [fotoProfiloUrl, setFotoProfiloUrl] = useState<string | null>(null);

  const ANNI = ['1°', '2°', '3°', '4°', '5°', 'Magistrale'];

  useEffect(() => {
    caricaProfilo();
  }, []);

  const caricaProfilo = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('utenti')
      .select('*')
      .eq('id', user.id)
      .single();

    if (data) {
      setNome(data.nome || '');
      setUniversita(data.universita || '');
      setFacolta(data.facolta || '');
      setAnno(data.anno || '');
      setFotoProfiloUrl(data.foto_url || null);
    }
    setLoading(false);
  };

  const sceglieFotoProfilo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permesso negato', 'Serve il permesso per accedere alle foto');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) {
      setFotoProfilo(result.assets[0].uri);
    }
  };

  const salva = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let fotoUrl = fotoProfiloUrl;

    if (fotoProfilo) {
      const ext = fotoProfilo.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${user.id}/profilo_${Date.now()}.${ext}`;
      const formData = new FormData();
      formData.append('file', {
        uri: fotoProfilo,
        name: fileName,
        type: `image/${ext}`,
      } as any);

      const { error: uploadError } = await supabase.storage
        .from('profili')
        .upload(fileName, formData, { contentType: 'multipart/form-data', upsert: true });

      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('profili').getPublicUrl(fileName);
        fotoUrl = urlData.publicUrl;
      }
    }

    const { error } = await supabase
      .from('utenti')
      .update({ nome, universita, facolta, anno, foto_url: fotoUrl })
      .eq('id', user.id);

    if (error) {
      Alert.alert('Errore', error.message);
    } else {
      Alert.alert('Salvato! 🎉', 'Profilo aggiornato correttamente', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  };

  const iniziali = nome
    ? nome.split(' ').map(n => n[0]).join('').toUpperCase()
    : '?';

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modifica profilo</Text>
        <TouchableOpacity onPress={salva}>
          <Text style={styles.headerSalva}>Salva</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 12, gap: 10 }}>

        {/* Foto profilo */}
        <View style={styles.fotoContainer}>
          <TouchableOpacity onPress={sceglieFotoProfilo}>
            {fotoProfilo ? (
              <Image source={{ uri: fotoProfilo }} style={styles.avatarFoto} />
            ) : fotoProfiloUrl ? (
              <Image source={{ uri: fotoProfiloUrl }} style={styles.avatarFoto} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{iniziali}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={sceglieFotoProfilo}>
            <Text style={styles.cambiaFoto}>Cambia foto profilo</Text>
          </TouchableOpacity>
        </View>

        {/* Dati personali */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Dati personali</Text>
          <Text style={styles.label}>Nome e cognome</Text>
          <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholderTextColor="#aaa" placeholder="Il tuo nome" />
        </View>

        {/* Università */}
        <View style={styles.sezione}>
          <Text style={styles.sezioneTitle}>Università</Text>
          <Text style={styles.label}>Università</Text>
          <TextInput style={styles.input} value={universita} onChangeText={setUniversita} placeholderTextColor="#aaa" placeholder="Es. Politecnico di Milano" />
          <Text style={styles.label}>Facoltà</Text>
          <TextInput style={styles.input} value={facolta} onChangeText={setFacolta} placeholderTextColor="#aaa" placeholder="Es. Ingegneria Informatica" />
          <Text style={styles.label}>Anno di corso</Text>
          <View style={styles.anniRow}>
            {ANNI.map((a) => (
              <TouchableOpacity
                key={a}
                style={[styles.annoBadge, anno === a && styles.annoBadgeAttivo]}
                onPress={() => setAnno(a)}
              >
                <Text style={[styles.annoText, anno === a && styles.annoTextAttivo]}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 20 }} />

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  header: { backgroundColor: '#1565C0', paddingTop: 60, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: '#fff', fontSize: fs.xl3, fontWeight: '500' },
  headerSalva: { color: '#fff', fontSize: fs.xl, fontWeight: '500' },
  fotoContainer: { alignItems: 'center', paddingVertical: 20 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1565C0', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  avatarFoto: { width: 80, height: 80, borderRadius: 40, marginBottom: 10 },
  avatarText: { color: '#fff', fontSize: fs.xl9, fontWeight: '500' },
  cambiaFoto: { color: '#1565C0', fontSize: fs.xl, fontWeight: '500' },
  sezione: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 0.5, borderColor: '#e0e0e0', padding: 14 },
  sezioneTitle: { fontSize: fs.md, fontWeight: '500', color: '#1a1a1a', marginBottom: 12 },
  label: { fontSize: fs.base, color: '#888', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 0.5, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, fontSize: fs.lg, color: '#1a1a1a' },
  anniRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  annoBadge: { borderWidth: 1, borderColor: '#1565C0', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  annoBadgeAttivo: { backgroundColor: '#1565C0' },
  annoText: { fontSize: fs.md, color: '#1565C0' },
  annoTextAttivo: { color: '#fff' },
});
