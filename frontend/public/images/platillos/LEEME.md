# Imágenes de platillos

Coloca aquí las fotos/ilustraciones de los platillos. El frontend las busca
automáticamente por el **nombre del platillo** convertido a *slug*.

## Convención de nombres

1. Toma el nombre tal como está en la app (ej. `Gordita de chicharrón`).
2. Minúsculas.
3. Quita acentos (`ó` → `o`, `é` → `e`, …).
4. Espacios y cualquier carácter no alfanumérico → guion (`-`).
5. Guarda **siempre como `.webp`**.

| Nombre en la app          | Archivo esperado              |
| ------------------------- | ----------------------------- |
| Gordita de chicharrón     | `gordita-de-chicharron.webp`  |
| Café de olla              | `cafe-de-olla.webp`           |
| Quesadilla de queso       | `quesadilla-de-queso.webp`    |
| Agua de horchata          | `agua-de-horchata.webp`       |

Si el archivo no existe, se muestra un placeholder con el ícono de la
categoría (☕ bebidas, 🍽 comida).

## Recomendaciones

- Ancho ~800 px, peso ≤ 200 KB (Render y el repo lo agradecen).
- Relación de aspecto horizontal (4:3 o 16:10) para el banner del menú.
- Haz `commit` de las imágenes: Render solo sirve lo que está en el repo.
