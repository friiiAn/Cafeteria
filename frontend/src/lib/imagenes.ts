/**
 * Resolución de imágenes de platillos por convención de nombre.
 *
 * La imagen vive en `frontend/public/images/platillos/{slug}.webp` y se
 * sirve como archivo estático (local y en Render). No hay columna de imagen
 * en la base de datos: el nombre del platillo es la llave.
 */

export const CARPETA_IMAGENES_PLATILLOS = "/images/platillos";

/** Extensión única soportada para imágenes de platillos. */
export const EXTENSION_IMAGEN = "webp";

/**
 * Convierte el nombre de un platillo a slug de archivo:
 * minúsculas, sin acentos, no-alfanumérico → guion.
 *
 * "Gordita de chicharrón" → "gordita-de-chicharron"
 */
export function slugPlatillo(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Ruta pública de la imagen de un platillo. */
export function imagenDePlatillo(nombre: string): string {
  return `${CARPETA_IMAGENES_PLATILLOS}/${slugPlatillo(nombre)}.${EXTENSION_IMAGEN}`;
}
