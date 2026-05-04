# Supplier Hub Frontend

Aplicacion web ligera para gestionar el directorio de proveedores.

## Incluye

- Menu con vista de inicio y vista de directorio.
- Pagina de proveedores organizada en `app/suppliers/page.js`.
- Tabla de proveedores con campos clave: nombre, pais, categorias, tarifa y estado.
- Filtros por pais y categoria sin recargar la pagina.
- Formulario de alta contra `POST /suppliers` con manejo de errores de API.
- Actualizacion de tarifa por fila contra `PATCH /suppliers/{id}/rate`.
- Cambio de estado (activar/suspender) por fila contra `PATCH /suppliers/{id}/status`.
- Badge visual para distinguir proveedores activos vs suspendidos.

## Uso rapido

1. Levanta la API FastAPI en `services/api` (por ejemplo en `http://localhost:8000`).
2. Abre `index.html` en navegador o sirvelo con un servidor estatico.
3. En la UI, confirma la URL base de la API y pulsa "Guardar".

## Configuracion de URL de API

- Puedes fijar la URL de la API en [env.js](env.js) editando la variable `window.SUPPLIER_API_BASE_URL`.
- Si no defines valor en [env.js](env.js), la app intenta resolver automaticamente:
	- En local: `http://localhost:8000`
	- En Codespaces con dominio `app.github.dev`: cambia el puerto del host actual a `8000`.
- Tambien puedes sobreescribir temporalmente por query param:
	- `?apiBaseUrl=https://tu-url-de-api`

## Notas

- La moneda se ajusta automaticamente segun pais (`Colombia -> COP`, `USA -> USD`).
- El filtrado se hace en cliente sobre el listado cargado.
