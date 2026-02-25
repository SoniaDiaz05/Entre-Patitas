# 🐾 Entre Patitas — Tienda Online de Productos para Mascotas

Sitio web completo para la tienda ficticia "Entre Patas", desarrollado con HTML5, CSS3 y JavaScript vanilla (ES6+).

## 🚀 Cómo usar

Sirve los archivos con cualquier servidor HTTP local. **No abrir con `file://`** (el fetch de componentes requiere HTTP):

```bash
# Python
python -m http.server 8000

# Node.js (npx)
npx serve .

# VS Code: usar la extensión Live Server
```

Luego abre `http://localhost:8000` en el navegador.

## 📁 Estructura

```
entre-patitas/
├── index.html               # Página principal
├── pages/
│   ├── productos.html       # Catálogo con filtros
│   ├── nosotros.html        # Historia, misión, equipo
│   └── contacto.html        # Formulario + FAQ
├── components/
│   ├── header.html          # Nav + modales carrito y auth
│   └── footer.html          # Footer corporativo
├── assets/
│   ├── css/main.css         # Todos los estilos (BEM, variables CSS)
│   └── js/main.js           # Módulos JS (Cart, Auth, UI, Carousel, Products)
└── README.md
```

## ✨ Funcionalidades

- **Carrusel** automático con swipe táctil, dots y flechas
- **Carrito** persistente con localStorage (por usuario o como invitado)
- **Autenticación** simulada con localStorage/sessionStorage
- **Filtros de productos** dinámicos por categoría
- **Modal de carrito** con control de cantidades y total
- **Modal de login/registro** con validación
- **Responsive** mobile-first
- **Accesibilidad**: aria-labels, roles, focus visible, semántica HTML5

## 🎨 Diseño

- Colores: Naranja (`#f97316`) y Verde agua (`#14b8a6`)
- Fuentes: Baloo 2 (display) + Nunito (cuerpo) — Google Fonts
- Patrón BEM para nomenclatura CSS
- Variables CSS para theming consistente

## 🔧 Tecnologías

- HTML5 semántico
- CSS3 con custom properties y media queries
- JavaScript ES6+ (módulos IIFE, fetch, localStorage, sessionStorage)
- Sin frameworks ni librerías externas

## © 2025 Entre Patitas. Todos los derechos reservados.
