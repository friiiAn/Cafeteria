# Imágenes de platillos

Coloca aquí las fotos/ilustraciones de los platillos. El frontend las busca
automáticamente por el **nombre del platillo** convertido a *slug*.

## Convención de nombres

1. Toma el nombre tal como está en la app (ej. `Gordita de chicharrón`).
2. Minúsculas.
3. Quita acentos (`ó` → `o`, `é` → `e`, …).
4. Espacios y cualquier carácter no alfanumérico → guion (`-`).
5. Guarda como `.png` o `.jpg`.

| Nombre en la app          | Archivo esperado               |
| ------------------------- | ------------------------------ |
| Gordita de chicharrón     | `gordita-de-chicharron.png`    |
| Café de olla              | `cafe-de-olla.png`             |
| Quesadilla de queso       | `quesadilla-de-queso.jpg`      |
| Agua de horchata          | `agua-de-horchata.png`         |

Si el archivo no existe, se intenta la otra extensión (`.png` → `.jpg`) y
finalmente se muestra un placeholder con el ícono de la categoría.

## Recomendaciones

- Ancho ~800 px, peso ≤ 200 KB (Render y el repo lo agradecen).
- Relación de aspecto horizontal (4:3 o 16:10) para el banner del menú.
- Haz `commit` de las imágenes: Render solo sirve lo que está en el repo.
