# TODO — Vercel + Notificaciones Nativa Web Push (+30 min)

Esta carpeta ya tiene TODO listo para que las notificaciones te lleguen al teléfono **con el ícono y nombre de TODO** y botones **Sí, la hice ✓ / No todavía**, sin instalar ntfy ni Telegram.

## Paso 1: Subir la carpeta a Vercel (gratis)
1. Descomprimí este archivo `.zip` (te queda la carpeta `todo-vercel-push`).
2. En **Vercel**, creá un proyecto nuevo y subí esta carpeta (arrastrándola o subiéndola a un repo de GitHub conectado a Vercel).

## Paso 2: Pegar tu clave privada en Vercel (solo una vez)
En tu proyecto de Vercel andá a **Settings → Environment Variables** y agregá:
- **Name**: `VAPID_PRIVATE_KEY`
- **Value**: `U2MYHPcHOAbgJrsKkH4AxnsKtrb3BtFDTz51J42vtmk`

*(La clave pública ya está puesta en el código.)*
Guardá y tocá **Redeploy** en Vercel.

## Paso 3: Activar las notificaciones en tu celular
1. Abrí tu link de Vercel en el celular y agregalo a la pantalla de inicio (**Compartir → Agregar a pantalla de inicio** en iPhone/iPad, o **Instalar app** en Android Chrome).
2. Abrí la app **TODO** instalada en tu celular (modo **Celular**).
3. Tocá el ícono de **campana (🔔)** arriba a la derecha y aceptá **Permitir notificaciones**.

## Paso 4: Activar el chequeo automático cada 5 minutos (gratis en cron-job.org)
1. Entrá a **https://cron-job.org** y creá una cuenta gratuita.
2. Tocá **Create Cronjob**.
3. En **URL**, poné: `https://TU-LINK-DE-VERCEL.vercel.app/api/check-reminders`
4. En **Execution schedule**, elegí **Every 5 minutes**.
5. Guardá (**Create**).

¡Listo! Desde ese momento, cada vez que pasen **30 minutos** después de la hora de una actividad o hábito sin marcarlo como hecho, tu teléfono va a recibir una notificación real de **TODO** con los botones **“Sí, la hice ✓”** y **“No todavía”**. Al tocar **“Sí, la hice ✓”**, se marca solo en tu iPad y tu celular.
