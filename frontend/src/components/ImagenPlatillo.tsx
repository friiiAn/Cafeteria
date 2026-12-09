import { useState } from "react";
import { candidatosDeImagen } from "../lib/imagenes";
import { cn } from "../lib/utils";

interface ImagenPlatilloProps {
  nombre: string;
  categoria?: string | null;
  className?: string;
}

function iconoCategoria(categoria?: string | null): string {
  return (categoria ?? "").toLowerCase().includes("beb") ? "☕" : "🍽";
}

/**
 * Imagen de un platillo por convención de nombre (`/images/platillos/{slug}`).
 * Intenta `.png` y luego `.jpg`; si ninguna existe, muestra un placeholder
 * con el ícono de la categoría para que la tarjeta nunca se vea rota.
 */
export function ImagenPlatillo({
  nombre,
  categoria,
  className,
}: ImagenPlatilloProps) {
  const [estado, setEstado] = useState(() => ({ nombre, intento: 0 }));
  if (estado.nombre !== nombre) {
    setEstado({ nombre, intento: 0 });
  }

  const candidatos = candidatosDeImagen(nombre);

  if (estado.intento >= candidatos.length) {
    return (
      <div
        role="img"
        aria-label={nombre}
        className={cn(
          "flex items-center justify-center bg-surface-container text-on-surface-variant",
          className,
        )}
      >
        <span aria-hidden="true" className="text-2xl">
          {iconoCategoria(categoria)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={candidatos[estado.intento]}
      alt={nombre}
      loading="lazy"
      onError={() =>
        setEstado((actual) =>
          actual.nombre === nombre
            ? { ...actual, intento: actual.intento + 1 }
            : actual,
        )
      }
      className={cn("object-cover", className)}
    />
  );
}
