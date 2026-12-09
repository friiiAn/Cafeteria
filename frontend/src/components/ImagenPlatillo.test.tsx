import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ImagenPlatillo } from "./ImagenPlatillo";

describe("ImagenPlatillo", () => {
  it("renderiza la imagen png por defecto con el nombre como alt", () => {
    render(<ImagenPlatillo nombre="Café de olla" />);
    const img = screen.getByRole("img", { name: "Café de olla" });
    expect(img).toHaveAttribute("src", "/images/platillos/cafe-de-olla.png");
  });

  it("intenta la extensión jpg si png falla", () => {
    render(<ImagenPlatillo nombre="Café de olla" />);
    const img = screen.getByRole("img", { name: "Café de olla" });
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", "/images/platillos/cafe-de-olla.jpg");
  });

  it("muestra el placeholder con ícono de categoría si ninguna imagen existe", () => {
    render(<ImagenPlatillo nombre="Café de olla" categoria="Bebida" />);
    const img = screen.getByRole("img", { name: "Café de olla" });
    fireEvent.error(img);
    fireEvent.error(img);
    const placeholder = screen.getByRole("img", { name: "Café de olla" });
    expect(placeholder.tagName).toBe("DIV");
    expect(placeholder).toHaveTextContent("☕");
  });

  it("usa el ícono de comida por defecto", () => {
    render(<ImagenPlatillo nombre="Gordita de chicharrón" />);
    const img = screen.getByRole("img", { name: "Gordita de chicharrón" });
    fireEvent.error(img);
    fireEvent.error(img);
    expect(screen.getByRole("img", { name: "Gordita de chicharrón" })).toHaveTextContent(
      "🍽",
    );
  });
});
