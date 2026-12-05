<div align="center">
  <img src="frontend/src/assets/logo-trukly.png" alt="Logo de Trukly" width="100" />

  <h1>Trukly</h1>
  <p><strong>Gestión de flotas, viajes y mantenimiento en una misma plataforma.</strong></p>
  <p>Una aplicación web para coordinar la operación y una PWA para acompañarla desde el celular.</p>

  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white" alt="Flask 3.1" />
  <img src="https://img.shields.io/badge/MySQL-MariaDB-4479A1?logo=mysql&logoColor=white" alt="MySQL / MariaDB" />
  <img src="https://img.shields.io/badge/Firebase-Authentication-DD2C00?logo=firebase&logoColor=white" alt="Firebase Authentication" />
</div>

---

Trukly permite organizar el trabajo de una flota de camiones: asignar viajes, registrar salidas y regresos, controlar cargas y dar seguimiento a las fallas de cada unidad. La información se comparte entre administración, operadores logísticos, choferes y mecánicos, con herramientas y permisos específicos para cada rol.

El proyecto reúne tres aplicaciones: una **API REST en Flask**, un **frontend web en React** y un **frontend móvil independiente**, también en React, que puede instalarse como PWA. Ambos frontends utilizan la misma API y la misma base de datos.

**En esta guía:** [Funcionalidades](#funcionalidades) · [Roles](#roles-y-acceso) · [Arquitectura](#arquitectura) · [Instalación](#instalación-local) · [Móvil y QR](#aplicación-móvil-y-controles-qr) · [Pruebas](#pruebas-y-verificaciones) · [Despliegue](#despliegue)

## Funcionalidades

| Área | Qué permite hacer |
| --- | --- |
| Viajes | Crear y asignar recorridos, aceptar asignaciones, consultar estados, cancelar con motivo y revisar el historial de cambios. |
| Controles y horas | Registrar la salida y el regreso mediante QR y consultar las horas reales de viaje a partir de esos movimientos. |
| Cargas | Asociar mercadería a un viaje y registrar descripción, tipo, peso, bultos y remito. |
| Flota | Administrar camiones, su identificación, capacidad y disponibilidad para la operación. |
| Fallas y mantenimiento | Reportar novedades de una unidad, asignar un mecánico y registrar el resultado de una reparación. |
| Estadísticas | Consultar indicadores mensuales, actividad, horas por chofer y exportaciones de estadísticas en PDF, según el rol. |
| Notificaciones | Recibir avisos de la operación y del vencimiento de licencias; gestionar su lectura y, en móvil, activar notificaciones push. |
| Cuentas y perfiles | Gestionar solicitudes de acceso, datos personales, licencia, foto de perfil y métodos de inicio de sesión. |

## Roles y acceso

| Rol | Responsabilidades principales | Acceso |
| --- | --- | --- |
| Administrador | Administrar usuarios, aprobar solicitudes y supervisar camiones, viajes, reportes, mantenimiento y estadísticas generales. | Web |
| Operador logístico | Coordinar viajes y cargas, consultar disponibilidad y gestionar reportes de falla y asignaciones de mecánicos. | Web; gestión de reportes en móvil |
| Chofer | Aceptar viajes, registrar controles QR, consultar movimientos y reportar fallas durante un viaje en curso. | Web y móvil |
| Mecánico | Consultar los reportes asignados, registrar reparaciones y dar seguimiento al mantenimiento. | Web y móvil |

Los usuarios cuentan con perfil y notificaciones. Las solicitudes de registro de choferes quedan pendientes de aprobación; tener una cuenta de Firebase no concede acceso por sí solo. El backend comprueba el estado de la cuenta y sus permisos antes de autorizar las operaciones.

### El recorrido de un viaje

1. **Asignación.** Se crea el viaje con origen, destino, fechas, chofer, camión y, cuando corresponde, su carga.
2. **Aceptación.** El chofer acepta la asignación desde Mis viajes.
3. **Salida.** Al confirmar el control QR de salida, el viaje pasa a estar en curso y comienza el cómputo de horas.
4. **Seguimiento.** El equipo consulta el estado del viaje; el chofer puede registrar una falla de la unidad si surge un inconveniente.
5. **Regreso.** El control QR de regreso finaliza el viaje y permite calcular su duración real.

El flujo habitual es `pendiente → aceptado → en curso → finalizado`. La cancelación se gestiona por separado, con las validaciones correspondientes al estado del viaje.

**Aceptar un viaje no inicia el conteo de horas.** Las fechas planificadas se manejan como fechas de calendario; los eventos se guardan en UTC y se muestran en la zona operativa `America/Argentina/Buenos_Aires`.

## Arquitectura

```mermaid
flowchart LR
    Web["Frontend web · React"] --> API["API REST · Flask"]
    Movil["Frontend móvil · React PWA"] --> API
    Web --> Auth["Firebase Authentication"]
    Movil --> Auth
    API --> Auth
    API --> BD[("MySQL / MariaDB")]
```

Los frontends presentan la información y envían las operaciones a la API mediante JSON. Firebase valida la identidad; el backend la relaciona con un usuario de Trukly y emite un JWT para acceder a las rutas protegidas. La sesión de la API tiene una duración configurada de 60 minutos.

El backend organiza el código por responsabilidades:

- **Rutas:** definen los endpoints y conectan las solicitudes con los controladores.
- **Controladores:** reciben los datos, aplican validaciones y coordinan cada operación.
- **Servicios y clases de dominio:** implementan reglas de viajes, disponibilidad, cargas, mantenimiento, autenticación y notificaciones.
- **Modelos:** representan las tablas y relaciones mediante SQLAlchemy.

La base sigue una organización MVC, ampliada con servicios. Incluye un Singleton para compartir la instancia de SQLAlchemy, validaciones componibles con el patrón Composite y una implementación de Observer para desacoplar eventos y notificaciones.

Los endpoints se pueden consultar en [backend/routes](backend/routes). Por ejemplo, los viajes del chofer se obtienen desde `/api/choferes/mis-viajes` y su centro de avisos desde `/api/notificaciones`.

### Tecnologías

| Componente | Tecnologías |
| --- | --- |
| Interfaces web y móvil | React 19, React Router 7, Vite 8 y React Icons |
| Estilos web | CSS y Bootstrap 5 |
| Backend | Python, Flask 3.1, Flask-CORS y Gunicorn para despliegues Linux |
| Persistencia | SQLAlchemy 2, Flask-SQLAlchemy, PyMySQL y MySQL / MariaDB |
| Identidad y permisos | Firebase Authentication, Firebase Admin SDK, Flask-JWT-Extended y bcrypt para credenciales locales heredadas |
| Ubicaciones y mapas | Geoapify, Leaflet y React Leaflet en el frontend web |
| Integraciones | Firebase Cloud Messaging para push móvil, Resend para el formulario de contacto y pdfmake para exportaciones web |
| Verificaciones | unittest en Python, el ejecutor de pruebas de Node.js y ESLint |

### Estructura del repositorio

```text
Trukly/
├── backend/
│   ├── app.py                 # Entrada de la API y configuración de Flask
│   ├── controllers/           # Coordinación de operaciones por módulo
│   ├── database/
│   │   ├── Script.sql         # Esquema inicial y datos de demostración
│   │   └── migrations/        # Actualizaciones de esquemas existentes
│   ├── models/                # Modelos SQLAlchemy
│   ├── routes/                # Endpoints de la API
│   ├── services/              # Servicios y reglas de negocio compartidas
│   ├── src/                   # Clases de dominio y Observer
│   ├── tests/                 # Pruebas del backend
│   └── utils/                 # Autorización, validación, fechas y registro de logs
├── frontend/
│   ├── public/                # Recursos públicos
│   ├── src/                   # Páginas, componentes, contexto, hooks y utilidades
│   └── tests/                 # Pruebas del frontend web
├── frontend-mobile/
│   ├── public/                # Manifest, service worker, iconos y QR de empresa
│   ├── src/                   # Interfaz y lógica de la PWA
│   ├── tests/                 # Pruebas del frontend móvil
│   └── .env.example           # Ejemplo de configuración del cliente
└── README.md
```

## Instalación local

### Requisitos

- **Python 3.11 o posterior**, con pip y soporte para entornos virtuales.
- **Node.js 22.13 o posterior de la rama 22, o Node.js 24**, con npm. Node 18 no es compatible con las dependencias actuales.
- **MySQL o MariaDB** y una herramienta para administrar la base, como phpMyAdmin o MySQL Workbench.
- Un **proyecto de Firebase** para configurar la autenticación y las credenciales del servidor.

Los comandos siguientes parten de la raíz del repositorio y utilizan terminales separadas para cada aplicación.

### 1. Preparar la base de datos

Para un entorno de demostración nuevo, importar [backend/database/Script.sql](backend/database/Script.sql) desde el administrador de MySQL / MariaDB. El archivo crea la base `trukly`, las tablas y los registros de ejemplo.

> **El script inicial elimina y vuelve a crear la base `trukly`.** Utilizarlo únicamente en un entorno nuevo o descartable, nunca para actualizar una base con información que se deba conservar.

La tabla de dispositivos push se agrega mediante [2026_10_14_push_dispositivo.sql](backend/database/migrations/2026_10_14_push_dispositivo.sql), seleccionando previamente la base `trukly`.

Para actualizar una instalación existente, revisar las migraciones de [backend/database/migrations](backend/database/migrations). Los scripts Python ofrecen una comprobación sin cambios por defecto y requieren `--apply` para aplicar sus modificaciones. La migración de métodos de acceso consulta Firebase al aplicarse.

<details>
<summary>Compatibilidad de nombres de tablas</summary>

El script inicial declara nombres como `usuario` y `viaje`, mientras que los modelos usan `Usuario` y `Viaje`. En servidores MySQL donde los nombres de tablas distinguen mayúsculas y minúsculas, como algunas instalaciones Linux, se debe adaptar la importación a los nombres de los modelos. La migración de dispositivos push también referencia `Usuario`.

</details>

### 2. Configurar el backend

Crear y activar el entorno virtual:

```bash
cd backend
python -m venv venv
```

En Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

En macOS o Linux:

```bash
source venv/bin/activate
```

Con el entorno activo, instalar las dependencias:

```bash
python -m pip install -r requirements.txt
```

Crear `backend/.env` con los datos de la base y una clave propia para firmar las sesiones:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=tu_usuario
DB_PASSWORD=tu_password
DB_NAME=trukly
SECRET_KEY=reemplazar_por_una_clave_larga_y_aleatoria
FIREBASE_CREDENTIALS_PATH=C:/credenciales/trukly-service-account.json
```

`FIREBASE_CREDENTIALS_PATH` debe apuntar a una cuenta de servicio del mismo proyecto Firebase utilizado por los frontends. Como alternativa, el backend acepta el contenido JSON en `FIREBASE_SERVICE_ACCOUNT_JSON` o una ruta en `GOOGLE_APPLICATION_CREDENTIALS`. Las credenciales del servidor se mantienen fuera del repositorio.

Iniciar la API desde `backend/`:

```bash
python app.py
```

La dirección local es **http://localhost:5000**. La ruta `/api/test` permite comprobar que la API responde y `/api/db-test` verifica su conexión con la base de datos.

### 3. Configurar los frontends

Habilitar los proveedores de **correo y contraseña** y **Google** en Firebase Authentication, y agregar los dominios utilizados por las aplicaciones a sus dominios autorizados.

Crear `frontend/.env` y `frontend-mobile/.env` con la configuración de la aplicación web de Firebase. Se puede tomar como referencia [frontend-mobile/.env.example](frontend-mobile/.env.example):

```dotenv
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=tu_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu_proyecto
VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id
```

Las variables `VITE_` forman parte del cliente y se incorporan durante la compilación. La cuenta de servicio de Firebase pertenece exclusivamente al backend. Reiniciar Vite después de modificar un archivo `.env`.

Iniciar el frontend web en otra terminal, desde la raíz:

```bash
cd frontend
npm ci
npm run dev -- --port 5173
```

Iniciar el frontend móvil en una tercera terminal, también desde la raíz:

```bash
cd frontend-mobile
npm ci
npm run dev -- --port 5174
```

| Aplicación | Dirección local |
| --- | --- |
| API | http://localhost:5000 |
| Web | http://localhost:5173 |
| Móvil | http://localhost:5174 |

### 4. Configurar las integraciones necesarias

| Función | Configuración |
| --- | --- |
| Búsqueda de ubicaciones y recorridos | Agregar `VITE_GEOAPIFY_API_KEY` al archivo `frontend/.env`. |
| Notificaciones push del móvil | Configurar Firebase Cloud Messaging y agregar su clave pública web en `VITE_FIREBASE_VAPID_KEY` dentro de `frontend-mobile/.env`. Requiere soporte del navegador y permiso de notificaciones. |
| Formulario de contacto | Agregar `RESEND_API_KEY`, `RESEND_FROM` y `MAIL_TO` al archivo `backend/.env`. |

### Cuentas de demostración

El script inicial incluye las siguientes cuentas locales, con la contraseña de demostración `12345678a`:

| Rol | Usuario | Correo |
| --- | --- | --- |
| Administrador | `admin1` | `admin1@trukly.com` |
| Chofer | `chofer1` | `chofer1@trukly.com` |
| Operador logístico | `Operador1` | `operador1@trukly.com` |
| Mecánico | `Mecanico1` | `mecanico1@trukly.com` |

El acceso actual utiliza Firebase. Las cuentas locales heredadas se migran al iniciar sesión con credenciales válidas, por lo que también requieren configurar Firebase Admin. Una vez migradas, utilizan las credenciales de Firebase. Estas cuentas y su contraseña compartida se destinan al entorno de demostración.

## Aplicación móvil y controles QR

La PWA tiene su propio punto de entrada, compilación, manifest y service worker. Los choferes pueden consultar viajes y movimientos, confirmar controles y reportar fallas. Los operadores gestionan reportes y asignaciones de mecánicos; los mecánicos consultan sus reportes y registran reparaciones.

El lector admite estos formatos:

```text
TRUKLY:EMPRESA:PRINCIPAL
TRUKLY:VIAJE:24
24
https://mobile.example.com/escanear?viaje=24
```

El QR de empresa permite elegir un viaje habilitado. Los otros formatos identifican un viaje específico. En todos los casos, el backend verifica la asignación, el estado del viaje y las condiciones necesarias para registrar el movimiento. La pantalla también ofrece ingreso manual del ID cuando no se utiliza la cámara.

El QR de empresa se encuentra en [frontend-mobile/public/qr-empresa.png](frontend-mobile/public/qr-empresa.png). Para regenerarlo, ejecutar desde `frontend-mobile/`:

```bash
node generar-qr-empresa.mjs
```

La cámara requiere un contexto seguro, como HTTPS o localhost, y un navegador compatible con `BarcodeDetector`. Para probar desde un celular, `localhost` identifica al propio teléfono: se debe utilizar una API accesible desde el dispositivo y servir la PWA mediante HTTPS.

La aplicación conserva recursos de interfaz mediante su service worker; las operaciones de viajes, controles y reportes necesitan conexión con la API.

## Pruebas y verificaciones

### Backend

Desde `backend/`, con el entorno virtual activo y su configuración local preparada:

```bash
python -m unittest discover -s tests
```

La suite cubre permisos, autenticación, disponibilidad de camiones, flujo de viajes y QR, cargas, reportes, notificaciones, fechas y estadísticas. Incluye pruebas con SQLite en memoria y servicios externos simulados.

### Frontend web y móvil

Ejecutar estos comandos por separado desde `frontend/` y desde `frontend-mobile/`:

```bash
npm run lint
node --test tests/*.test.js
npm run build
```

La compilación genera una carpeta `dist/` dentro de cada frontend. Para revisar una compilación local, ejecutar `npm run preview` desde la aplicación correspondiente.

## Despliegue

Las tres aplicaciones se publican por separado y comparten la configuración de la API y de Firebase que corresponda al entorno.

### API en Railway

Utilizar `backend` como directorio del servicio, instalar `requirements.txt` y ejecutar la aplicación mediante Gunicorn en el entorno Linux de Railway:

```bash
gunicorn app:app --bind 0.0.0.0:$PORT
```

Configurar las variables de base de datos, `SECRET_KEY` y las credenciales de Firebase en el servicio. Para las fotos de perfil, prever almacenamiento persistente para `backend/uploads/perfiles`.

### Web y móvil en Vercel

Crear dos proyectos de Vercel conectados al repositorio:

| Configuración | Web | Móvil |
| --- | --- | --- |
| Root Directory | `frontend` | `frontend-mobile` |
| Framework | Vite | Vite |
| Build Command | `npm run build` | `npm run build` |
| Output Directory | `dist` | `dist` |

Definir `VITE_API_URL` con la dirección HTTPS del backend publicado y cargar las variables Firebase en ambos proyectos. Agregar Geoapify en el proyecto web y la clave VAPID en el móvil, según las funciones utilizadas. Los archivos `vercel.json` de cada frontend incluyen las reescrituras para sus rutas de React Router.

Agregar los dominios publicados a Firebase Authentication. Los cambios en variables `VITE_` requieren una nueva compilación. Las migraciones pendientes de una base existente se aplican antes de publicar el backend que las utiliza.

La dirección HTTPS de la PWA es también el punto de partida para generar un paquete Android mediante PWABuilder, si se requiere esa distribución.

## Autoría

Desarrollado por **Juan Del Pozo** y **Florencia Bergman**.
