/*
 * Copia local de lo que se consultó (IndexedDB de este navegador) para poder verlo sin internet. Es solo lectura: los
 * cambios necesitan conexión. Se borra al cerrar sesión. Nunca guarda ingreso, contraseñas ni pantallas de administración.
 */
const BD = 'crm-offline';
const TABLA = 'respuestas';
/** Solo estas consultas se guardan. */
const GUARDABLES = ['/usuarios/me', '/crm/', '/cotizaciones', '/presupuestos', '/recursos-equipo', '/folletos', '/tarjetas', '/servicios', '/panel/'];
export const sePuedeGuardar = (path: string) => GUARDABLES.some((p) => path.startsWith(p)) && !/\/(archivo|pdf)(\?|$)/.test(path) && !path.startsWith('/usuarios/me/sesiones');

export const EVENTO_COPIA = 'crm:copia-local';

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}
async function operar<T>(modo: IDBTransactionMode, fn: (t: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') return undefined;
  try {
    const bd = await abrir();
    return await new Promise<T>((ok, mal) => {
      const tx = bd.transaction(TABLA, modo);
      const r = fn(tx.objectStore(TABLA));
      tx.oncomplete = () => { bd.close(); ok(r.result); };
      tx.onerror = tx.onabort = () => { bd.close(); mal(tx.error); };
    });
  } catch { return undefined; } // sin espacio o navegación privada: la app sigue funcionando en línea
}

export interface Copia<T> { datos: T; guardado: number }
export const guardarCopia = (clave: string, datos: unknown) => operar('readwrite', (t) => t.put({ datos, guardado: Date.now() }, clave));
export const leerCopia = <T>(clave: string) => operar('readonly', (t) => t.get(clave) as IDBRequest<Copia<T> | undefined>);
export const borrarCopias = () => operar('readwrite', (t) => t.clear());
