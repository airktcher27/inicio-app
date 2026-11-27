# Inicio

Tu día de un vistazo: lo que toca hoy, los recordatorios y un resumen de *Semestre*, *Finanzas*, *Gym* y *Biblioteca*.
Funciona en el PC (sirve como página de inicio del navegador) y en el celular (instalable), con tema automático, claro, oscuro o **negro** (OLED).

**Versión 0.1.0 · Fase 1 (panel)**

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
js/tarjetas/         semestre.js · finanzas.js · gym.js · biblioteca.js (resumen, agenda y recordatorios de cada app)
js/comun/            el módulo común de sincronización (idéntico en todas las apps)
```

Para la Fase 2 quedan: acciones rápidas (añadir o marcar tareas, gasto rápido, comida y peso), buscador global y notificaciones.
