import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Prepara la base de datos local antes de mostrar las pantallas.
 * SQLiteProvider ejecuta esta función una vez cuando abre cazador-sabores.db.
 */
export async function initDatabase(db: SQLiteDatabase) {
  // WAL mejora el rendimiento de lectura y escritura de la base de datos.
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS registros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      calificacion INTEGER NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
      comentarios TEXT NOT NULL,
      fotoBase64 TEXT NOT NULL,
      fecha TEXT NOT NULL
    );
  `);
}

/** Representa una fila de la tabla registros. */
export type Registro = {
  id: number;
  titulo: string;
  calificacion: number;
  comentarios: string;
  fotoBase64: string;
  fecha: string;
};
