import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ImagenPlatillo } from "./ImagenPlatillo";

describe("ImagenPlatillo", () => {
  it("renderiza la imagen webp con el nombre como alt", () => {
    render(<ImagenPlatillo nombre="Café de olla" />);
    const img = screen.getByRole("img", { name: "Café de olla" });
    expect(img).toHaveAttribute("src", "/images/platillos/cafe-de-olla.webp");
  });

  it("muestra el placeholder con ícono de categoría si la imagen no existe", () => {
    render(<ImagenPlatillo nombre="Café de olla" categoria="Bebida" />);
    const img = screen.getByRole("img", { name: "Café de olla" });
    fireEvent.error(img);
    const placeholder = screen.getByRole("img", { name: "Café de olla" });
    expect(placeholder.tagName).toBe("DIV");
    expect(placeholder).toHaveTextContent("☕");
  });

  it("usa el ícono de comida por defecto", () => {
    render(<ImagenPlatillo nombre="Gordita de chicharrón" />);
    const img = screen.getByRole("img", { name: "Gordita de chicharrón" });
    fireEvent.error(img);
    expect(
      screen.getByRole("img", { name: "Gordita de chicharrón" }),
    ).toHaveTextContent("🍽");
  });
});
