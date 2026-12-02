# Recta Viva, aula virtual de la función lineal

Aula virtual de matemáticas para el grado noveno de la Institución Educativa Palmasoriana, Planeta Rica, Córdoba. Está hecha en HTML5, CSS y JavaScript, con funciones de Netlify, Netlify Database (Postgres administrado) y Netlify Blobs para los archivos.

## Qué incluye

* **5 sesiones cargadas** según el cronograma de la propuesta: Qué cambia y qué se mantiene; La pendiente como razón de cambio; Graficar la recta paso a paso; Modelar mi entorno; Reto Recta Viva y portafolio. Cada una tiene objetivo, momentos de inicio, desarrollo, cierre y trabajo autónomo.
* **Recursos interactivos**: videos de YouTube que solo se descargan al reproducirlos, guías en PDF, laboratorio de GeoGebra, tabla dinámica, explorador de la pendiente, pendiente con 2 puntos, graficador paso a paso, práctica de puntos de corte, modelador del recibo, comparador de planes, ejercicios con pistas, reto por niveles, encuestas y entregas con foto, PDF o audio.
* **Estudiantes**: se registran con su correo de Google o con cualquier correo y una clave, usando el código de la clase. El docente también puede agregarlos pegando una lista.
* **Panel docente**: crear, editar, ordenar, ocultar y eliminar sesiones con un editor de bloques; gestionar estudiantes; revisar entregas con valoración (Superior, Alto, Básico, Bajo) y retroalimentación; enviar avisos; ver el avance, el acierto y los resultados de las encuestas; descargar el seguimiento en CSV.
* **Notificaciones**: campana dentro del aula y correo electrónico cuando hay una sesión nueva, una retroalimentación, un aviso o una entrega.
* **Identidad institucional**: escudo, colores (verde institucional, verde bandera, amarillo y blanco), lema y situaciones del entorno de Planeta Rica.

## Probarlo sin publicar (modo demostración)

Si el aula se abre sin servidor de Netlify, funciona en modo demostración y guarda los datos solo en el navegador. Desde la carpeta del proyecto:

```
python3 -m http.server 8080 --directory public
```

Abre http://localhost:8080 y usa los botones Entrar como docente o Entrar como estudiante. La clave de ambos es rectaviva y el código de la clase es RECTAVIVA901.

## Publicar en Netlify

El aula necesita que Netlify instale los paquetes, por eso **no sirve arrastrar la carpeta** al panel de Netlify. Usa una de estas 2 opciones.

**Opción A, con GitHub (recomendada)**

1. Sube esta carpeta a un repositorio de GitHub.
2. En Netlify elige Add new project, Import an existing project y selecciona el repositorio. Netlify lee la configuración del archivo netlify.toml y sabe qué carpeta publicar y dónde están las funciones.
3. Antes del primer despliegue agrega las variables de entorno (ver la tabla).
4. Despliega. Netlify crea la base de datos al detectar su paquete de base de datos y aplica las migraciones que trae el proyecto. En el registro del despliegue verás que la base de datos quedó lista.

**Opción B, con la terminal**

```
npm install
npx netlify login
npx netlify init
npx netlify deploy --prod
```

### Variables de entorno

Se escriben en Netlify, en Project configuration, Environment variables. El archivo .env.example tiene la lista.

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| SESSION_SECRET | Sí | Firma las sesiones. Escribe un texto al azar de al menos 32 caracteres. |
| DOCENTE_EMAILS | Sí | Correos que entran como docente, separados por coma. |
| GOOGLE_CLIENT_ID | No | Activa el botón Continuar con Google. |
| BREVO_API_KEY o RESEND_API_KEY | No | Activa el envío de correos. |
| CORREO_REMITENTE | Con correo | Correo verificado en el proveedor desde el que salen los avisos. |
| NOMBRE_REMITENTE | No | Nombre que ven los estudiantes en el correo. |
| URL_SITIO | No | Dirección pública del aula para los enlaces de los correos. |

### Primer ingreso del docente

Entra al aula, toca Crear cuenta y regístrate con un correo que esté en DOCENTE_EMAILS (no necesitas el código de la clase). Verás el enlace Panel docente. También puedes entrar con Google si ese correo es de Google.

### Ingreso con Google

1. En Google Cloud Console crea un proyecto y luego, en APIs y servicios, Credenciales, un ID de cliente OAuth de tipo Aplicación web.
2. En Orígenes autorizados de JavaScript agrega la dirección del aula, por ejemplo https://rectaviva.netlify.app
3. Copia el ID de cliente en la variable GOOGLE_CLIENT_ID y vuelve a desplegar.

### Correos con Brevo (gratuito hasta 300 correos al día)

1. Crea una cuenta en brevo.com y verifica el correo remitente en Senders.
2. Crea una clave en SMTP y API, API Keys, y cópiala en BREVO_API_KEY.
3. Escribe el correo verificado en CORREO_REMITENTE y vuelve a desplegar.

Con Resend el proceso es igual, pero exige un dominio propio verificado. Sin proveedor de correo el aula funciona igual y los avisos llegan solo a la campana.

## Cómo se cuida la base de datos para que Netlify no se caiga

* Las sesiones y la configuración se sirven desde la caché de la red de Netlify. La base de datos solo se consulta cuando el docente guarda un cambio, y en ese momento se purga la caché.
* Cada navegador guarda una copia de las sesiones. No hay consultas automáticas repetidas: solo se actualiza al volver a la pestaña después de 10 minutos.
* Los comentarios se cargan solo cuando el estudiante llega al muro de la clase, y quedan en memoria 2 minutos.
* Límites de solicitudes por persona: 15 por minuto para el ingreso, 120 por minuto para el aula y 300 por minuto para el contenido público. Además, máximo 4 comentarios por minuto.
* Las cuentas se bloquean 15 minutos después de 5 claves equivocadas.
* Los archivos se guardan en Netlify Blobs, no en la base de datos. Máximo 5 MB por archivo, y las fotos grandes del celular se reducen antes de enviarlas.
* Las inserciones masivas (notificaciones y listas de estudiantes) se hacen en una sola consulta, y los correos salen en lotes después de responder al usuario.

## Estructura

```
public/                      Sitio que ve el usuario
  index.html                 Página única del aula
  css/estilos.css            Estilos con la identidad institucional
  js/app.js                  Rutas, ingreso, inicio, sesiones y perfil
  js/editor.js               Panel docente y editor de bloques
  js/widgets.js              Bloques interactivos
  js/api.js                  Conexión con el servidor, caché y modo demostración
  js/semilla.js              Contenido inicial de las 5 sesiones
  img/  pdf/                 Escudo, ilustraciones y guías
netlify/functions/           auth.mjs (ingreso), publico.mjs (contenido en caché), api.mjs (aula y docente)
netlify/lib/                 Base de datos, seguridad y correo
netlify/database/migrations/ 0001 crea las tablas y 0002 carga las 5 sesiones
scripts/                     Generadores de la migración inicial y de los PDF
```

## Cambiar el contenido

Lo normal es hacerlo desde el Panel docente, en Sesiones. La migración 0002 solo carga el contenido la primera vez. Si cambias el archivo semilla.js antes del primer despliegue, regenera la migración con:

```
npm run semilla
```

Las guías en PDF se regeneran con npm run pdfs (necesita Python con reportlab).

## Nota sobre la escritura

En todos los textos que ve el usuario se evitaron guiones, puntos medios y comillas inclinadas. En las expresiones matemáticas se usa el signo menos (−), que es un símbolo distinto del guion. El código fuente sí contiene guiones donde el lenguaje lo exige, por ejemplo en las propiedades de CSS y en los nombres de los paquetes.
