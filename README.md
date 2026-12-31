# Inicio

Tu día de un vistazo: lo que toca hoy, los recordatorios y un resumen de *Semestre*, *Finanzas*, *Gym* y *Biblioteca*.
Funciona en el PC (sirve como página de inicio del navegador) y en el celular (instalable), con tema automático, claro, oscuro o **negro** (OLED).

**Versión 0.24.0 · Fase 1 (panel) + Fase 2 (acciones rápidas, buscador y notificaciones)**

**Novedades de la 0.24.0 · Taller y Hoy**
- Página nueva **Taller** (`taller.html`): tu mesa de proyectos. Cada pieza es un proyecto (grandes los 3 activos, medianas las que tienen algo pendiente, chicas las que están al día), con tres formas de ordenarla. Debajo, *Te toca*: los pendientes que el revisor nocturno detecta solo (ramas de más, Actions que fallan, secretos que faltan, etiquetas de programas nativos) y los que anotas tú, con botón de hecho y deshacer y el comando listo para copiar. También el estado del EliteDesk, del revisor y de la central, tus repos día a día, la **revisión de la semana** (elige tus 3 activos) y el **modo zen** (tecla Z: solo tres cosas para hoy).
- Taller guarda cifrado en su propio repo `taller-datos` (base local `taller`, configuración `taller:sync`). Lo llena el revisor del repo privado `taller` cada noche y el ayudante del EliteDesk cada 15 minutos. Lo que marcas, anotas o cambias aquí lo respeta el revisor.
- Tarjetas nuevas: **Taller** (pendientes, activos y cómo está el EliteDesk) y **Tu foco de hoy**, que lee la app *Hoy* (lo que elegiste, si ya lo registraste y si te falta elegir mañana). Aparecen solas cuando abres esas apps una vez en el dispositivo.

**Novedades de la 0.23.0 · Pizarras**
- La tarjeta de *Notas* muestra tus **pizarras** más recientes (Notas 0.5.0 en adelante) con su miniatura; tocar una la abre en Notas. Las pizarras también se marcan en *Recientes*, se cuentan aparte y el buscador encuentra lo que escribiste en ellas.
- Las miniaturas se leen de este dispositivo (la base `notas-pizarras` que crea Notas): si en este equipo todavía no abriste Notas después de crear una pizarra en otro, aparece sin imagen hasta que Notas sincronice.

**Novedades de la 0.22.0 · Sobrio y movimiento**
- Estilo nuevo **Sobrio** en Ajustes → *Estilo* (claro, oscuro y negro): letra Plus Jakarta Sans guardada dentro de la app (funciona sin internet) y el resumen de apps en tarjetas de color pastel. Con Sobrio aparece la fila *Tono* con 12 colores; el tono es el mismo en todas tus apps de este equipo.
- Fila **Movimiento** en Ajustes: *Según el sistema*, *Completo*, *Suave* (solo fundidos) o *Apagado*. Vale para todas tus apps de este equipo.
- Efectos: la portada entra escalonada, las tarjetas aparecen al bajar, las cifras del resumen y de la cuenta regresiva cuentan al llegar (nunca con los montos ocultos), las barras y el anillo de «Tu día» se llenan, las tarjetas se levantan al pasar el cursor, los diálogos y avisos entran suaves, el check se dibuja al marcar una tarea, el cambio de estilo o modo se extiende en círculo desde el botón, la barra de arriba se encoge al bajar y aparece un botón para volver arriba.
- Viene de la base común `diseno-apps` 1.0.0 (archivos `css/temas.css`, `css/fuentes-sobrio.css`, `css/movimiento.css`, `js/apariencia.js`, `js/movimiento.js` y `fuentes/`): no se editan aquí.

**Novedades de la 0.21.0 · Predio**
- Tarjeta de **Predio**: cuántas buenas ofertas de apartamentos hay en tus zonas y rangos, las tres mejores de compra (abren el aviso en Predio) y cuántos guardaste. Si el revisor encontró buenas ofertas que aún no miras, o si Fincaraíz bloqueó la lectura, sale en *Recordatorios*.
- Se lee como las demás apps: abre Predio una vez en este dispositivo.

**Novedades de la 0.20.0 · Paideia**
- Tarjeta de **Paideia**: el siguiente paso de tus rutas activas (abre la ruta), cuántas tarjetas tienes para repasar hoy y cuánto estudiaste hoy y esta semana. Sin metas ni rachas, como en Paideia. Si hay repaso pendiente, sale en *Hoy* como tarea sin hora. El buscador de Inicio encuentra tus rutas, recursos y conceptos del glosario.
- Se lee como las demás apps: abre Paideia web una vez en este dispositivo (la app de escritorio y la de Android guardan aparte; si en este navegador conectaste Paideia web, baja lo último del repo cifrado).
- Acceso directo a Paideia en los accesos de fábrica (solo en un dispositivo que empieza de cero; en los demás, agrégalo con *Editar*).

**Novedades de la 0.19.0 · Viñeta**
- Tarjeta de **Viñeta**: capítulos nuevos por leer en tus series, próximos tomos y lo que leíste esta semana.

**Novedades de la 0.18.1:** en el buscador, los resultados de Tesis, Instrumentos, Saber y Dictamen abren justo la sección, ficha o norma que encontraste (antes abrían solo la portada de la app).

**Novedades de la 0.18.0 · Saber**
- Tarjeta de **Saber**: cuántas preguntas del Saber Pro te tocan hoy en el repaso, tu porcentaje de aciertos, los días seguidos practicando y tu último simulacro. Si hay repaso pendiente, sale también en *Recordatorios*. El buscador de Inicio encuentra las fichas del normograma (Ley 1090, Ley 1616, Ley 1098, Res. 8430, Res. 2764 y Res. 1995).
- Se lee como las demás apps: abre Saber una vez en este dispositivo.

**Novedades de la 0.17.0 · Instrumentos**
- Tarjeta de **Instrumentos**: tus pruebas favoritas (★), las que agregaste y cuántas validaciones colombianas nuevas trajo la búsqueda semanal. Si hay por revisar, sale también en *Recordatorios*. El buscador de Inicio encuentra las pruebas del catálogo.
- Se lee como las demás apps: abre Instrumentos una vez en este dispositivo.

**Novedades de la 0.16.0 · Dictamen**
- Tarjeta de **Dictamen**: los dictámenes periciales en elaboración, cuántos requisitos del art. 226 les faltan y la próxima entrega. Las entregas de los próximos 3 días salen en *Recordatorios*. Por privacidad solo muestra el nombre corto o el radicado, nunca el nombre de la persona evaluada.
- Se lee como las demás apps: abre Dictamen una vez en este dispositivo.

**Novedades de la 0.15.0 · Rumbo**
- Tarjeta de **Rumbo**: cuántas novedades trajo el radar de empleo y convocatorias, cuántas ofertas guardaste y tus próximas fechas de becas y maestrías. Lo que vence en una semana sale también en *Recordatorios*.
- Se lee como las demás apps: abre Rumbo una vez en este dispositivo.

**Novedades de la 0.14.0 · Ruta del egresado**
- La tarjeta de **Finanzas** muestra el siguiente paso de tu ruta del egresado (pestaña *Profesión* de Finanzas 0.14.0) y cuántos llevas, con su fecha. Si la fecha está a una semana o ya pasó, sale en *Recordatorios*.
- Solo aparece si pusiste tu fecha de grado en Finanzas y no ocultaste la pestaña *Profesión*.

**Novedades de la 0.13.0 · Pulso**
- Tarjeta de **Pulso**: cuántos avisos respondiste hoy, tu ánimo de hoy y de la semana y qué parte de los avisos respondiste en 7 días. Si hay un aviso abierto, sale arriba (y en *Recordatorios*) y lo abre directo.
- Se lee como las demás apps: abre Pulso una vez en este dispositivo.

**Novedades de la 0.12.0 · Tesis**
- Tarjeta de **Tesis**: el proyecto en el que estás, cuántas palabras llevas de la meta, cuántas secciones están listas, los comentarios abiertos y la sección con la que te toca seguir (abre el borrador ahí).
- Si Claude dejó comentarios en tu borrador, sale en *Recordatorios*. El buscador también encuentra tus proyectos y secciones.
- Se lee como las demás apps: abre Tesis una vez en este dispositivo.

**Novedades de la 0.11.0 · Alacena**
- Tarjeta de **Alacena**: lo que vence en los próximos 3 días, cuántas recetas puedes cocinar ya (primero las que usan lo que vence) y cuántas cosas hay en la lista de mercado. Cada receta abre la app en esa receta.
- Lo vencido o lo que vence hoy sale en *Recordatorios*. El buscador también encuentra lo de tu despensa y las recetas.
- Se lee como las demás apps: abre Alacena una vez en este dispositivo.

**Novedades de la 0.10.0 · Tu PC y Mis apps**
- Tarjeta **Tu PC**: el semáforo de tus equipos (verde, amarillo o rojo) que publica el programa **Semáforo**: GPU, internet, Syncthing, disco, respaldos y programas abiertos. Lo que esté en rojo sale también en *Recordatorios*.
  Para verla: en el PC, Semáforo → Ajustes → Tarjeta «Tu PC» en Inicio → **Copiar**; aquí, tarjeta Tu PC → **Enlazar** y pega el código. Llega cifrado por ntfy, como Umbral.
  Si un equipo no publica nada en 75 minutos, la tarjeta dice que está apagado o sin internet.
- Tarjeta **Mis apps**: lo que el revisor de **Vigía** encontró sobre tus apps: cuáles están en línea, cuál se cayó y qué GitHub Actions fallaron o se atrasaron (como la del Periódico). También sale en *Recordatorios*. Se lee como las demás apps: abre Vigía una vez en este dispositivo.

**Novedades de la 0.7.1 · Portada mejor repartida:** la cuenta regresiva y las acciones a la izquierda, «Hoy» a la derecha a la misma altura (con un estado vacío centrado y un botón para agregar una tarea), y el resumen de las apps en una sola fila pareja a todo el ancho.

**Novedades de la 0.7.0 · Viaje**
- Tarjeta de **Viaje**: antes de salir, la cuenta regresiva, lo próximo y lo que falta por definir (transportes, noches sin hospedaje).
  Durante el viaje: el día (p. ej. *Día 3 de 20*), lo de hoy y dónde duermes esta noche.
- Lo del viaje de hoy sale en *Hoy*; a 15 días o menos de salir, lo que falta sale en *Recordatorios*. El buscador también encuentra el plan.
- En el resumen de arriba aparece Viaje solo cuando hay un viaje próximo o en curso.

**Novedades de la 0.6.0 · Notas**
- Tarjeta de **Notas**: recordatorios pendientes (vencidos en rojo) y las notas que tocaste hace poco; cada fila abre la nota.
- Los recordatorios de hoy salen en *Hoy* y los vencidos en *Recordatorios*. El buscador también encuentra notas.

**Novedades de la 0.5.0 · estilos Gatitos y Tinta**
- Dos estilos nuevos en Ajustes → *Estilo*, cada uno con modo claro, oscuro y negro:
  - **Gatitos**: azul tinta, durazno y blanco, letras redondeadas (Fredoka y Nunito).
  - **Tinta**: blanco y negro, tarjetas blancas con contorno grueso y títulos en mayúsculas (Montserrat y Nunito).
- En los dos, la barra de arriba termina en **gotas de tinta** y un gato se asoma sobre la tarjeta principal; otro aparece al final de la página.
- Los gatos vienen de una colección de ilustraciones de uso libre (están en la carpeta de gatos, con su LEEME).
- Sereno, Daylight y Panel siguen igual.

**Novedades de la 0.4.0 · nueva organización**
- Arriba: la fecha y el saludo, el buscador y una **tarjeta destacada** con la cuenta regresiva más cercana
  (las demás quedan como fichas debajo). Sin cuentas regresivas, muestra cómo va tu día con un anillo de avance.
- **Acciones rápidas** a la vista (Tarea, Gasto, Comida, Peso); el botón ＋ y la tecla N siguen funcionando.
- **Resumen de tus apps** en tarjetas pequeñas (neto, PAPA, calorías, libros); al tocarlas bajas a su tarjeta completa.
- **Hoy** como línea de tiempo: hora, círculo para marcar las tareas como hechas y el avance del día.
- Cada estilo trae su detalle: hoja en Sereno, sol y montañas en Daylight, puntos y números en Panel.

**Novedades de la 0.3.0**
- **Tres estilos** del sistema de diseño común (Ajustes → Estilo): **Sereno** (crema y verde matcha, títulos con serifa),
  **Daylight** (lavanda, azul marino y amarillo) y **Panel** (carbón, naranja y números de puntos). El estilo se sincroniza entre dispositivos.
- Cada estilo en **modo** automático, claro, oscuro o negro (por dispositivo, como antes).
- Los colores, fuentes y radios salen de `css/temas.css`, el mismo módulo que usarán las demás apps. Reemplaza a las paletas.

**Novedades de la 0.2.0**
- **Acciones rápidas** (botón ＋ abajo a la derecha, o la tecla **N** en el PC):
  - **Tarea** para Semestre, con la fecha escrita en palabras como en la app (“mañana”, “viernes 3pm”, “15 dic”), lista o materia y prioridad.
  - **Gasto o ingreso** para Finanzas: monto, cuenta, categoría, fecha y nota. Recuerda la última cuenta y categoría.
  - **Comida** para Gym: un alimento con sus gramos o una de tus comidas guardadas, con las calorías y la proteína antes de anotarla.
  - **Peso** de hoy para Gym (si ya había uno hoy, lo reemplaza).
  - **Marcar tareas como hechas** tocando el círculo en la tarjeta de Semestre, con *Deshacer*.
- **Buscador global** (tecla **/** en el PC): tareas y materias, movimientos (también por monto: escribe `25500`), deudas y cuentas,
  alimentos, comidas guardadas y ejercicios, libros, accesos directos y cuentas regresivas. Flechas y Enter para moverte.
  Si **Eco** está abierto en el PC, abajo aparece «Por idea · Eco» con pasajes de tus lecturas, subrayados, clases y notas;
  al tocar uno se abre en el PDF, la clase o la nota. Chrome puede pedir una vez permiso para la red local: acéptalo.
- **Notificaciones** (Ajustes → Notificaciones): las tareas con recordatorio a su hora y un resumen del día con lo urgente,
  desde la hora que elijas. Como en Semestre, llegan con Inicio abierto o instalado: sin servidor no hay avisos con la página cerrada.

- **Saludo** con el día y la fecha, y **cuentas regresivas** a las fechas que elijas (tócalas para editarlas).
- **Hoy:** tus clases (con la que está pasando *ahora*), las tareas del día, pagos o cortes de tarjeta, deudas que vencen hoy y si ya entrenaste.
- **Recordatorios automáticos**, sacados de tus datos: tareas atrasadas, entregas y parciales cercanos, pago y corte de la tarjeta,
  deudas por vencer, presupuesto pasado, meta de ahorro del mes, entrenamientos que te faltan en la semana, comida sin anotar,
  apps sin sincronizar, contraseñas o tokens que fallan y repos que se acercan a 1 GB.
- **Tarjetas** de cada app: Semestre (tareas, entregas y parciales, promedio y PAPA), Finanzas (neto, gastos, presupuesto,
  tarjetas, deudas, cajita), Gym (semana, racha, calorías y proteína de hoy, peso) y Biblioteca (leyendo ahora, rutas, leídos del año).
- **Estado de tus apps:** si cada una está sincronizada, con cambios sin subir o con algún problema, y cuánto pesa su repo de datos.
- **Accesos directos** editables (ícono, nombre y dirección; *Editar* para ordenarlos, cambiarlos o agregar).
- **Ocultar montos** con el ojo de arriba (se recuerda en cada dispositivo).
- Elige qué tarjetas ver y en qué orden (Ajustes → Tarjetas).

## Cómo lee tus otras apps (sin tocarlas)

Todas tus apps viven en `airktcher27.github.io`, así que Inicio puede abrir lo que cada una ya guardó **en este dispositivo**
y bajar lo último de su repo de datos con la clave que esa app ya tiene guardada. No pide contraseñas ni tokens, y **nunca escribe**
en los datos de otra app: lo que baja de GitHub se mezcla solo en memoria para mostrarlo.

- En un dispositivo donde nunca abriste una app, su tarjeta dice que la abras una vez.
- Si cambias la contraseña o el token de una app, ábrela primero; Inicio te avisa en *Recordatorios*.
- Los cálculos (promedios, saldos, cortes de tarjeta, rutas…) son los de cada app: Inicio usa sus mismos archivos.
  Por eso, si actualizas una app, Inicio queda al día solo.
- Al abrir Inicio se muestra al instante lo guardado en el dispositivo; si pasaron más de 5 minutos, trae lo último de GitHub.
  El botón de arriba a la derecha lo hace cuando quieras.

## Cómo escriben las acciones rápidas

Es lo único en que Inicio toca otra app. Escribe en la base de esa app con **el mismo formato que usa la propia app**
y la sube a **su** repo con **su** token y la clave que esa app guardó en este dispositivo (sirve aunque cada app tenga un token distinto).
Usa el mismo motor de sincronización (`comun/`): baja lo último, mezcla registro por registro y sube.

- Si la app no está conectada o no tiene la contraseña en este dispositivo, el cambio queda guardado aquí y se sube la próxima vez que la abras.
- Por seguridad, si el archivo remoto se cifró con otra contraseña o tiene un formato viejo, Inicio **no sube nada**: lo hace la app al abrirla.

## Publicarla (una sola vez)

1. En GitHub crea el repo **público** `inicio-app` y sube todo el contenido de esta carpeta.
2. *Settings → Pages → Branch: main / (root)*. La app queda en `https://airktcher27.github.io/inicio-app/`.
3. (Opcional, para tener accesos y cuentas regresivas iguales en el PC y el celular) crea el repo **privado** `inicio-datos`
   y agrégalo a tu token fine-grained (*Repository access → Only select repositories*) con **Contents: Read and write**.
   En Inicio: *Conectar*. Si ya tienes otra app conectada, el usuario sale solo y puedes usar el mismo token.
   Puedes usar la misma contraseña de cifrado de tus otras apps.

**Como página de inicio del navegador en el PC:** pon `https://airktcher27.github.io/inicio-app/` como página de inicio
(y, si quieres, como página de pestaña nueva con una extensión). **En el celular:** ábrela en Chrome → *Agregar a la pantalla principal*.

## Estructura

```
index.html · css/estilos.css · sw.js · manifest.webmanifest · img/
js/app.js            arranque, tablero, ajustes, accesos y cuentas regresivas
js/nucleo.js         estado, fechas y montos
js/fuentes.js        lee la base local y el repo de cada app (solo lectura)
js/registros.js      lo propio de Inicio partido en registros
js/escritura.js      escribe y sube a otra app (acciones rápidas)
js/acciones.js       formularios de tarea, gasto, comida y peso
js/buscador.js       buscador global
js/eco.js            le pregunta a Eco (el buscador por significado del PC)
js/pc.js             tarjeta Tu PC: lee el estado cifrado que publica el Semáforo por ntfy
js/avisos.js         notificaciones
js/tarjetas/         una por app: semestre.js · paideia.js · finanzas.js · gym.js · biblioteca.js · notas.js · vineta.js · viaje.js · vigia.js… (resumen, agenda y recordatorios de cada app)
js/comun/            el módulo común de sincronización (idéntico en todas las apps)
```

