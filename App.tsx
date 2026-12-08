import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from './src/database/db';
import FormularioScreen from './src/screens/FormularioScreen';
import ListaScreen from './src/screens/ListaScreen';

export type RootStackParamList = {
  Lista: undefined;
  Formulario:
    | {
        id: number;
        tituloActual: string;
        calificacionActual: number;
        comentariosActuales: string;
        fotoActual: string;
      }
    | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#24543D',
    background: '#F5F7F0',
    card: '#FFFFFF',
    text: '#172B22',
    border: '#DEE6D9',
    notification: '#A83B14',
  },
};

function DatabaseGate() {
  const db = useSQLiteContext();
  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function prepareDatabase() {
      try {
        await initDatabase(db);
        if (mounted) setDatabaseReady(true);
      } catch {
        if (mounted) setDatabaseError('No se pudo preparar la base de datos local.');
      }
    }

    void prepareDatabase();
    return () => {
      mounted = false;
    };
  }, [db]);

  if (databaseError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>No pudimos iniciar Cazador de Sabores</Text>
        <Text style={styles.errorText}>{databaseError}</Text>
      </View>
    );
  }

  if (!databaseReady) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#A63C12" />
        <Text style={styles.loadingText}>Preparando tu catálogo…</Text>
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Lista"
        screenOptions={{
          headerStyle: { backgroundColor: '#152E24' },
          headerTintColor: '#FFFFFF',
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#F5F7F0' },
        }}
      >
        <Stack.Screen
          name="Lista"
          component={ListaScreen}
          options={{ title: 'Cazador de Sabores' }}
        />
        <Stack.Screen
          name="Formulario"
          component={FormularioScreen}
          options={({ route }) => ({
            title: route.params?.id != null ? 'Editando Platillo' : 'Nuevo Platillo',
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="cazador-sabores.db">
        <DatabaseGate />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { color: '#756354', marginTop: 14, fontSize: 16 },
  errorTitle: { color: '#8D2E13', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  errorText: { color: '#756354', marginTop: 10, textAlign: 'center', lineHeight: 22 },
});
