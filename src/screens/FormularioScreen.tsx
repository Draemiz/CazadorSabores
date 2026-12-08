import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform,
  Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Formulario'>;

export default function FormularioScreen({ navigation, route }: Props) {
  // Reemplaza useRoutines de GymPro por la conexión local de SQLite.
  const db = useSQLiteContext();
  const idEdicion = route.params?.id;
  const tituloActual = route.params?.tituloActual ?? '';
  const calificacionActual = route.params?.calificacionActual?.toString() ?? '';
  const comentariosActuales = route.params?.comentariosActuales ?? '';
  const fotoActual = route.params?.fotoActual ?? '';

  const [titulo, setTitulo] = useState(tituloActual);
  const [calificacion, setCalificacion] = useState(calificacionActual);
  const [comentarios, setComentarios] = useState(comentariosActuales);
  const [fotoBase64, setFotoBase64] = useState(fotoActual);
  const [saving, setSaving] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const ocupado = saving || takingPhoto || pickingPhoto;

  // Permite reutilizar la pantalla si cambian los parámetros de navegación.
  useEffect(() => {
    setTitulo(tituloActual);
    setCalificacion(calificacionActual);
    setComentarios(comentariosActuales);
    setFotoBase64(fotoActual);
  }, [idEdicion, tituloActual, calificacionActual, comentariosActuales, fotoActual]);

  // Misma captura de cámara utilizada en AddRoutineScreen.
  async function takePhoto() {
    if (ocupado) return;
    setTakingPhoto(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso de cámara', 'Permite el acceso a la cámara en los ajustes de tu teléfono.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'], base64: true, quality: 0.3,
      });
      if (result.canceled) return;
      const photo = result.assets[0]?.base64;
      if (!photo) throw new Error('No se pudo obtener la fotografía.');
      if (photo.length > 8_000_000) throw new Error('La foto es demasiado grande. Intenta tomar otra.');
      setFotoBase64(photo);
    } catch (error) {
      Alert.alert('Cámara', error instanceof Error ? error.message : 'No se pudo abrir la cámara.');
    } finally {
      setTakingPhoto(false);
    }
  }

  async function pickFromGallery() {
    if (ocupado) return;
    setPickingPhoto(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso de galería', 'Permite el acceso a tus fotografías en los ajustes del teléfono.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        base64: true,
        quality: 0.3,
      });
      if (result.canceled) return;
      const photo = result.assets[0]?.base64;
      if (!photo) throw new Error('No se pudo leer la fotografía seleccionada.');
      if (photo.length > 8_000_000) throw new Error('La foto es demasiado grande. Elige otra imagen.');
      setFotoBase64(photo);
    } catch (error) {
      Alert.alert('Galería', error instanceof Error ? error.message : 'No se pudo abrir la galería.');
    } finally {
      setPickingPhoto(false);
    }
  }

  async function handleSave() {
    if (ocupado || guardado) return;
    if (!titulo.trim() || !calificacion.trim() || !comentarios.trim() || !fotoBase64) {
      Alert.alert('Faltan datos', 'Completa título, calificación, comentarios y fotografía.');
      return;
    }
    // Para esta adaptación usamos una escala de 1 a 5.
    const numeroCalificacion = Number(calificacion);
    if (!Number.isInteger(numeroCalificacion) || numeroCalificacion < 1 || numeroCalificacion > 5) {
      Alert.alert('Calificación inválida', 'Escribe un número entero entre 1 y 5.');
      return;
    }

    setSaving(true);
    try {
      // Reemplaza updateRoutine y addRoutine por UPDATE e INSERT.
      if (idEdicion != null) {
        const resultado = await db.runAsync(
          `UPDATE registros SET titulo = ?, calificacion = ?, comentarios = ?, fotoBase64 = ? WHERE id = ?`,
          titulo.trim(), numeroCalificacion, comentarios.trim(), fotoBase64, idEdicion,
        );
        if (resultado.changes === 0) {
          Alert.alert('Registro no encontrado', 'Este registro ya no existe. Vuelve a la lista.');
          return;
        }
      } else {
        await db.runAsync(
          `INSERT INTO registros (titulo, calificacion, comentarios, fotoBase64, fecha) VALUES (?, ?, ?, ?, ?)`,
          titulo.trim(), numeroCalificacion, comentarios.trim(), fotoBase64, new Date().toISOString(),
        );
      }
    } catch {
      Alert.alert('No se pudo guardar', 'Tus cambios siguen en el formulario. Inténtalo nuevamente.');
      return;
    } finally {
      setSaving(false);
    }

    setGuardado(true);
  }

  if (guardado) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <ScrollView contentContainerStyle={styles.successContent}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={62} color="#FFFFFF" />
          </View>
          <Text accessibilityRole="header" style={[styles.title, styles.successText]}>
            {idEdicion == null ? '¡Tu platillo se agregó con éxito!' : '¡Tu platillo se actualizó con éxito!'}
          </Text>
          <Text style={[styles.subtitle, styles.successText]}>
            «{titulo.trim()}» quedó guardado en tu catálogo. ¡Sigue disfrutando y descubriendo nuevos sabores!
          </Text>
          <Pressable accessibilityRole="button" style={styles.button} onPress={() => navigation.goBack()}>
            <Text style={styles.buttonText}>Volver al catálogo</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.eyebrow}>CAZADOR DE SABORES</Text>
          <Text style={styles.title}>{idEdicion != null ? 'Editando Platillo' : 'Nuevo Platillo'}</Text>
          <Text style={styles.subtitle}>Guarda la foto y los detalles de tu descubrimiento gastronómico.</Text>

          <Text style={styles.label}>Título</Text>
          <TextInput style={styles.input} accessibilityLabel="Título de la comida" value={titulo} onChangeText={setTitulo} editable={!ocupado} placeholder="Ej. Hamburguesa artesanal" placeholderTextColor="#817469" maxLength={80} />

          <Text style={styles.label}>Calificación de 1 a 5</Text>
          <TextInput style={styles.input} accessibilityLabel="Calificación de 1 a 5" value={calificacion} onChangeText={setCalificacion} editable={!ocupado} placeholder="Ej. 5" placeholderTextColor="#817469" keyboardType="number-pad" maxLength={2} />

          <Text style={styles.label}>Comentarios</Text>
          <TextInput style={[styles.input, styles.comments]} accessibilityLabel="Comentarios de la comida" value={comentarios} onChangeText={setComentarios} editable={!ocupado} placeholder="¿Qué te pareció la comida?" placeholderTextColor="#817469" multiline textAlignVertical="top" maxLength={1000} />

          <Text style={styles.label}>Fotografía</Text>
          {fotoBase64 ? (
            <Image accessibilityLabel="Foto de la comida" source={{ uri: `data:image/jpeg;base64,${fotoBase64}` }} style={styles.photo} />
          ) : <Text style={styles.subtitle}>Toma una foto o elige una imagen de tu galería.</Text>}

          <View style={styles.photoActions}>
            <Pressable style={[styles.photoButton, ocupado && styles.disabled]} disabled={ocupado} onPress={takePhoto} accessibilityRole="button" accessibilityLabel="Tomar fotografía con la cámara">
              {takingPhoto ? <ActivityIndicator color="#A63C12" /> : <>
                <Ionicons name="camera-outline" size={27} color="#A63C12" />
                <Text style={styles.photoButtonText}>Cámara</Text>
              </>}
            </Pressable>
            <Pressable style={[styles.photoButton, ocupado && styles.disabled]} disabled={ocupado} onPress={pickFromGallery} accessibilityRole="button" accessibilityLabel="Elegir fotografía de la galería">
              {pickingPhoto ? <ActivityIndicator color="#A63C12" /> : <>
                <Ionicons name="images-outline" size={27} color="#A63C12" />
                <Text style={styles.photoButtonText}>Galería</Text>
              </>}
            </Pressable>
          </View>

          <Pressable style={[styles.button, ocupado && styles.disabled]} disabled={ocupado} onPress={handleSave} accessibilityRole="button" accessibilityLabel={idEdicion != null ? 'Guardar cambios' : 'Guardar registro'}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : (
              <>
                <Ionicons name="save-outline" size={22} color="#FFFFFF" />
                <Text style={styles.buttonText}>{idEdicion != null ? 'Guardar cambios' : 'Guardar platillo'}</Text>
              </>
            )}
          </Pressable>
          {saving && <Text style={styles.subtitle} accessibilityLiveRegion="polite">Guardando…</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F0' },
  successContent: { flexGrow: 1, justifyContent: 'center', padding: 28 },
  successIcon: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 108,
    height: 108,
    borderRadius: 54,
    marginBottom: 24,
    backgroundColor: '#24543D',
    borderWidth: 8,
    borderColor: '#D7EF8A',
  },
  successText: { textAlign: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  content: { padding: 24, paddingBottom: 40 },
  eyebrow: { color: '#24543D', fontSize: 12, fontWeight: '800', letterSpacing: 2, marginBottom: 10 },
  title: { color: '#172B22', fontSize: 32, fontWeight: '800' },
  subtitle: { color: '#506357', marginTop: 8, marginBottom: 16, lineHeight: 22 },
  label: { color: '#172B22', fontWeight: '700', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#FFFFFF', color: '#172B22', borderRadius: 18, padding: 16, fontSize: 16, borderWidth: 1, borderColor: '#CBD9CB' },
  comments: { minHeight: 120 },
  photo: { width: '100%', height: 220, borderRadius: 24 },
  photoActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  photoButton: { flex: 1, minHeight: 76, backgroundColor: '#FFF0D8', padding: 12, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 5 },
  photoButtonText: { color: '#A83B14', fontWeight: '700' },
  button: { backgroundColor: '#A83B14', padding: 18, borderRadius: 28, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 28 },
  disabled: { opacity: 0.5 },
});
