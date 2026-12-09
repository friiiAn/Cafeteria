import { useState } from "react";
import { imagenDePlatillo } from "../lib/imagenes";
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
 * Imagen de un platillo por convención de nombre
 * (`/images/platillos/{slug}.webp`). Si el archivo no existe, muestra un
 * placeholder con el ícono de la categoría para que la tarjeta nunca se vea
 * rota.
 */
export function ImagenPlatillo({
  nombre,
  categoria,
  className,
}: ImagenPlatilloProps) {
  const [fallo, setFallo] = useState<string | null>(null);

  if (fallo === nombre) {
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
      key={nombre}
      src={imagenDePlatillo(nombre)}
      alt={nombre}
      loading="lazy"
      onError={() => setFallo(nombre)}
      className={cn("object-cover", className)}
    />
  );
}
