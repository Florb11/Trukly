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

Trukly es un proyecto de tesis orientado a la gestión de flotas de camiones. Su objetivo es centralizar la planificación de viajes, el registro de salidas y regresos, el control de cargas y el seguimiento del mantenimiento. La información se comparte entre administración, operadores logísticos, choferes y mecánicos, con herramientas y permisos específicos para cada rol.

El proyecto reúne tres aplicaciones: una **API REST en Flask**, un **frontend web en React** y un **frontend móvil independiente**, también en React, que puede instalarse como PWA. Ambos frontends utilizan la misma API y la misma base de datos.

**Contenido:** [Funcionalidades](#funcionalidades) · [Roles](#roles-y-acceso) · [Arquitectura](#arquitectura) · [Demostración](#demostración) · [Móvil y QR](#aplicación-móvil-y-controles-qr) · [Validación](#validación-del-sistema) · [Publicación](#publicación)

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

### Decisiones de diseño

La organización MVC se complementa con servicios para compartir reglas entre la web y el móvil. Los patrones de diseño aplicados tienen responsabilidades concretas:

| Patrón | Aplicación en Trukly |
| --- | --- |
| Singleton | Comparte una única instancia de SQLAlchemy entre los módulos del backend. |
| Composite | Permite combinar validaciones simples en reglas más completas para los datos de cada operación. |
| Observer | Desacopla la emisión de eventos de la creación de las notificaciones asociadas. |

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

## Demostración

La presentación permite recorrer el funcionamiento del sistema desde los distintos perfiles: crear y asignar un viaje, aceptarlo como chofer, registrar sus controles y consultar su evolución. El circuito de mantenimiento permite mostrar cómo se reporta una falla, se asigna un mecánico y se registra la reparación.

Las cuentas de demostración se identifican por rol:

| Rol | Correo |
| --- | --- |
| Administrador | `admin1@trukly.com` |
| Chofer | `chofer1@trukly.com` |
| Operador logístico | `operador1@trukly.com` |
| Mecánico | `mecanico1@trukly.com` |

Cada cuenta accede a las funciones correspondientes a su rol. La aprobación de usuarios y los permisos de operación se controlan desde el backend.

## Aplicación móvil y controles QR

La PWA cuenta con una interfaz adaptada al celular, su propio manifest, iconos y service worker. Comparte la información con la web: los choferes consultan viajes y movimientos, los operadores gestionan reportes y los mecánicos registran reparaciones.

Para registrar un movimiento, el chofer escanea el QR de empresa y selecciona un viaje habilitado, o utiliza un código que identifica un viaje específico. Antes de confirmar la salida o el regreso, el backend verifica la asignación y las condiciones del viaje. La pantalla también ofrece ingreso manual del identificador como alternativa a la cámara.

El [QR de empresa](frontend-mobile/public/qr-empresa.png) forma parte de los recursos del proyecto. Los controles quedan asociados al viaje y permiten consultar su trazabilidad y sus horas reales de operación.

La aplicación conserva recursos de interfaz mediante su service worker; las operaciones de viajes, controles y reportes necesitan conexión con la API. La lectura con cámara y las notificaciones push dependen de los permisos y la compatibilidad del navegador.

## Validación del sistema

La validación combina pruebas automatizadas, controles de código y compilación de las interfaces. Las verificaciones abarcan las reglas de negocio y el comportamiento de los componentes de la aplicación.

| Área | Herramientas | Aspectos verificados |
| --- | --- | --- |
| Backend | unittest | Permisos, autenticación, disponibilidad de camiones, viajes y controles QR, cargas, reportes, notificaciones, fechas y estadísticas. |
| Frontend web | Ejecutor de pruebas de Node.js | Flujos de autenticación, validaciones de formularios, formatos de fechas, orden cronológico y paginación. |
| Frontend móvil | Ejecutor de pruebas de Node.js | Paginación de avisos y navegación entre páginas de notificaciones. |
| Ambas interfaces | ESLint y Vite | Análisis del código y generación de las compilaciones de producción. |

Las pruebas de integración incluyen bases SQLite en memoria y servicios externos simulados, lo que permite comprobar los escenarios con datos de prueba.

## Publicación

La solución separa la publicación del backend y de las dos interfaces:

| Componente | Plataforma | Responsabilidad |
| --- | --- | --- |
| API REST | Railway | Ejecutar el backend Flask, aplicar las reglas de negocio y conectar con la base de datos. |
| Aplicación web | Vercel | Presentar los paneles y las herramientas de gestión de cada rol. |
| Aplicación móvil | Vercel | Publicar la PWA y sus recursos para el acceso desde el celular. |

Firebase aporta la autenticación y las notificaciones push del móvil. Ambas interfaces utilizan la misma API y base de datos para mantener una visión compartida de viajes, reportes y usuarios.

## Autoría

Desarrollado por **Juan Del Pozo** y **Florencia Bergman**.
