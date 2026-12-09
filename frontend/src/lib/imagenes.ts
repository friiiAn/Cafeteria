/**
 * Resolución de imágenes de platillos por convención de nombre.
 *
 * La imagen vive en `frontend/public/images/platillos/{slug}.{ext}` y se
 * sirve como archivo estático (local y en Render). No hay columna de imagen
 * en la base de datos: el nombre del platillo es la llave.
 */

export const CARPETA_IMAGENES_PLATILLOS = "/images/platillos";

/** Variantes de extensión que se intentan, en orden. */
export const EXTENSIONES_IMAGEN = ["png", "jpg"] as const;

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

/** Ruta pública de la imagen de un platillo para una extensión dada. */
export function imagenDePlatillo(
  nombre: string,
  extension: (typeof EXTENSIONES_IMAGEN)[number] = "png",
): string {
  return `${CARPETA_IMAGENES_PLATILLOS}/${slugPlatillo(nombre)}.${extension}`;
}

/**
 * Cadena de intentos para un platillo: la extención preferida seguida de las
 * demás. Se consume desde `ImagenPlatillo` con `onError`.
 */
export function candidatosDeImagen(nombre: string): string[] {
  return EXTENSIONES_IMAGEN.map((ext) => imagenDePlatillo(nombre, ext));
}
