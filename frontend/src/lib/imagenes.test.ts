import { describe, expect, it } from "vitest";
import {
  candidatosDeImagen,
  imagenDePlatillo,
  slugPlatillo,
} from "./imagenes";

describe("slugPlatillo", () => {
  it("convierte espacios a guiones y pasa a minúsculas", () => {
    expect(slugPlatillo("Gordita de chicharrón")).toBe("gordita-de-chicharron");
  });

  it("quita acentos", () => {
    expect(slugPlatillo("Café de olla")).toBe("cafe-de-olla");
    expect(slugPlatillo("Jugo de naranja")).toBe("jugo-de-naranja");
  });

  it("reemplaza caracteres no alfanuméricos por un solo guion", () => {
    expect(slugPlatillo("Pan  con huevo!")).toBe("pan-con-huevo");
    expect(slugPlatillo("Torta de jamón y queso")).toBe("torta-de-jamon-y-queso");
  });

  it("recorta guiones sobrantes", () => {
    expect(slugPlatillo("  Agua de horchata  ")).toBe("agua-de-horchata");
  });

  it("maneja strings vacíos", () => {
    expect(slugPlatillo("")).toBe("");
  });
});

describe("imagenDePlatillo", () => {
  it("usa png por defecto dentro de la carpeta pública", () => {
    expect(imagenDePlatillo("Café de olla")).toBe(
      "/images/platillos/cafe-de-olla.png",
    );
  });

  it("acepta otra extensión", () => {
    expect(imagenDePlatillo("Café de olla", "jpg")).toBe(
      "/images/platillos/cafe-de-olla.jpg",
    );
  });
});

describe("candidatosDeImagen", () => {
  it("devuelve png primero y jpg como respaldo", () => {
    expect(candidatosDeImagen("Café de olla")).toEqual([
      "/images/platillos/cafe-de-olla.png",
      "/images/platillos/cafe-de-olla.jpg",
    ]);
  });
});
