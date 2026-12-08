import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../App';
import type { Registro } from '../database/db';

type Props = NativeStackScreenProps<RootStackParamList, 'Lista'>;

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ListaScreen({ navigation }: Props) {
  const db = useSQLiteContext();
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [porEliminar, setPorEliminar] = useState<Registro | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState(false);

  const cargarRegistros = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await db.getAllAsync<Registro>(
        'SELECT id, titulo, calificacion, comentarios, fotoBase64, fecha FROM registros ORDER BY id DESC',
      );
      setRegistros(rows);
    } catch {
      setError('No se pudieron cargar tus experiencias.');
    } finally {
      setLoading(false);
    }
  }, [db]);

  // La lista se actualiza cada vez que se vuelve desde el formulario.
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      void cargarRegistros();
    });

    void cargarRegistros();
    return unsubscribe;
  }, [cargarRegistros, navigation]);

  function editRegistro(item: Registro) {
    navigation.navigate('Formulario', {
      id: item.id,
      tituloActual: item.titulo,
      calificacionActual: item.calificacion,
      comentariosActuales: item.comentarios,
      fotoActual: item.fotoBase64,
    });
  }

  async function eliminarRegistro(id: number) {
    if (eliminando) return;
    setEliminando(true);
    setErrorEliminar(false);
    try {
      await db.runAsync('DELETE FROM registros WHERE id = ?', id);
      setRegistros((actuales) => actuales.filter((registro) => registro.id !== id));
      await cargarRegistros();
      setPorEliminar(null);
    } catch {
      setErrorEliminar(true);
    } finally {
      setEliminando(false);
    }
  }

  function confirmDelete(item: Registro) {
    setErrorEliminar(false);
    setPorEliminar(item);
  }

  if (porEliminar) {
    return (
      <SafeAreaView style={[styles.container, styles.confirmacion]}>
        <Ionicons name="trash-outline" size={56} color="#A63C12" />
        <Text accessibilityRole="header" style={styles.title}>¿Eliminar este platillo?</Text>
        <Text style={styles.subtitle}>«{porEliminar.titulo}» se quitará de tu catálogo.</Text>
        {errorEliminar && <Text accessibilityRole="alert" style={styles.counter}>No se pudo eliminar. Inténtalo nuevamente.</Text>}
        <View style={styles.confirmacionAcciones}>
          <Pressable accessibilityRole="button" disabled={eliminando} style={styles.cancelar} onPress={() => setPorEliminar(null)}>
            <Text style={styles.cancelarTexto}>Cancelar</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={eliminando} style={styles.eliminar} onPress={() => void eliminarRegistro(porEliminar.id)}>
            <Text style={styles.eliminarTexto}>{eliminando ? 'Eliminando…' : 'Eliminar'}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <FlatList
        data={registros}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={[styles.content, registros.length === 0 && styles.emptyContent]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.eyebrow}>MI CATÁLOGO OFFLINE</Text>
            <Text style={[styles.title, styles.heroTitle]}>Sabores encontrados</Text>
            <Text style={[styles.subtitle, styles.heroSubtitle]}>Tus platos favoritos, guardados en este teléfono.</Text>
            {!loading && !error && (
              <Text style={styles.counter}>Total de platillos registrados: {registros.length}</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            {loading ? (
              <ActivityIndicator size="large" color="#A63C12" />
            ) : (
              <>
                <Ionicons name={error ? 'alert-circle-outline' : 'restaurant-outline'} size={54} color="#C56A3A" />
                <Text style={styles.emptyTitle}>{error ?? 'Aún no has guardado ningún sabor'}</Text>
                <Text style={styles.emptyText}>{error ? 'Vuelve a abrir la pantalla para intentarlo.' : 'Pulsa + para registrar tu primera experiencia.'}</Text>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Image
              accessibilityLabel={`Fotografía de ${item.titulo}`}
              source={{ uri: `data:image/jpeg;base64,${item.fotoBase64}` }}
              style={styles.photo}
            />
            <View style={styles.cardBody}>
              <View style={styles.cardHeading}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.titulo}</Text>
                <Text style={styles.rating}>{'★'.repeat(item.calificacion)}</Text>
              </View>
              <Text style={styles.comments}>{item.comentarios}</Text>
              <Text style={styles.date}>Registrado el: {formatDate(item.fecha)}</Text>
              <View style={styles.actions}>
                <Pressable
                  style={styles.iconButton}
                  onPress={() => editRegistro(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${item.titulo}`}
                >
                  <Ionicons name="pencil-outline" size={24} color="#24543D" />
                </Pressable>
                <Pressable
                  style={[styles.iconButton, styles.deleteButton]}
                  onPress={() => confirmDelete(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Eliminar ${item.titulo}`}
                >
                  <Ionicons name="trash-outline" size={24} color="#B42318" />
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />

      <Pressable
        style={styles.fab}
        onPress={() => navigation.navigate('Formulario')}
        accessibilityRole="button"
        accessibilityLabel="Registrar un nuevo sabor"
      >
        <Ionicons name="add" size={34} color="#FFFFFF" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F0' },
  content: { padding: 20, paddingBottom: 110 },
  emptyContent: { flexGrow: 1 },
  header: { marginBottom: 24, backgroundColor: '#152E24', borderRadius: 26, padding: 22, alignItems: 'flex-start' },
  heroTitle: { color: '#FFFFFF', fontSize: 34 },
  heroSubtitle: { color: '#D3DFD4' },
  confirmacion: { justifyContent: 'center', alignItems: 'center', padding: 28, gap: 12 },
  confirmacionAcciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 12 },
  cancelar: { backgroundColor: '#E3EDDD', padding: 16, borderRadius: 28 },
  cancelarTexto: { color: '#24543D', fontSize: 16, fontWeight: '700' },
  eliminar: { backgroundColor: '#A42D23', padding: 16, borderRadius: 28 },
  eliminarTexto: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  eyebrow: { color: '#D7EF8A', fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  title: { color: '#172B22', fontSize: 31, fontWeight: '900', marginTop: 7 },
  subtitle: { color: '#506357', fontSize: 15, lineHeight: 22, marginTop: 7 },
  counter: { color: '#172B22', backgroundColor: '#D7EF8A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, fontSize: 14, fontWeight: '700', marginTop: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, marginBottom: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#DEE6D9', elevation: 2, shadowColor: '#152E24', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  photo: { width: '100%', height: 220, backgroundColor: '#E3EDDD' },
  cardBody: { padding: 18 },
  cardHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  cardTitle: { flex: 1, color: '#172B22', fontSize: 22, fontWeight: '800' },
  rating: { color: '#A83B14', backgroundColor: '#FFF0D8', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, fontSize: 14, letterSpacing: 1 },
  comments: { color: '#506357', fontSize: 15, lineHeight: 22, marginTop: 10 },
  date: { color: '#506357', fontSize: 12, marginTop: 12 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, borderTopWidth: 1, borderTopColor: '#DEE6D9', marginTop: 16, paddingTop: 12 },
  iconButton: { width: 48, height: 48, borderRadius: 18, backgroundColor: '#E3EDDD', alignItems: 'center', justifyContent: 'center' },
  deleteButton: { backgroundColor: '#FEE4E2' },
  emptyState: { flex: 1, minHeight: 330, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  emptyTitle: { color: '#4A3327', fontSize: 19, fontWeight: '800', textAlign: 'center', marginTop: 14 },
  emptyText: { color: '#817063', textAlign: 'center', lineHeight: 22, marginTop: 8 },
  fab: { position: 'absolute', right: 22, bottom: 24, width: 64, height: 64, borderRadius: 24, backgroundColor: '#A83B14', alignItems: 'center', justifyContent: 'center', elevation: 7, shadowColor: '#152E24', shadowOpacity: 0.28, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});
