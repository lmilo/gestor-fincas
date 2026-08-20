# Gestor de Fincas — De tres llaves a muchas cuentas

Plan para convertir el sistema de un club cerrado de tres cuentas que ven todo,
en uno donde cualquiera se registra pero solo ve **sus** paseos y aquellos donde
lo invitaron a colaborar.

> Estado: **terminado**. Las 10 fases quedaron construidas y verificadas el 2026-08-20.

---

## 1. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Modelo de acceso | **Registro abierto, paseos privados.** Cualquiera crea cuenta; la privacidad la da el paseo, no el registro |
| Fincas | **Privadas.** Ves las que agregaste y las que están en un paseo donde tienes acceso |
| Precios de tiendas | **Globales, con procedencia visible.** Cada captura guarda quién la hizo y de dónde vino |
| Permisos del colaborador | **Iguales al dueño**, incluido borrar el paseo e invitar a más gente |
| Correo | **Se monta ahora.** Reusando el patrón de `gestion-glosas`: Mailpit en desarrollo, API de Brevo en producción |
| Huéspedes | **Sin cambios.** Siguen entrando por link público, sin cuenta, y solo se anotan a sí mismos |

### La consecuencia de abrir el registro

Con registro cerrado había dos capas: para llegar a datos ajenos había que
*primero* conseguir una cuenta. Con registro abierto, **la guarda de autorización
es lo único que protege los datos**. Cualquiera crea una cuenta en treinta
segundos y queda a un número de URL de distancia de un paseo que no es suyo.

Por eso la fase 1 no es "invitaciones", es la guarda, y viene con tests que
recorren **todos** los endpoints con un usuario ajeno. Si se me olvida uno, ese
uno queda expuesto a internet.

### Dos consecuencias de que los colaboradores sean iguales al dueño

**Cualquiera puede borrar el paseo.** Lo mitigo con borrado suave: el paseo se
marca como eliminado y se puede restaurar durante 30 días. No te quita el permiso
que pediste, pero evita que un clic accidental sea definitivo.

**Cualquiera puede quitar colaboradores.** Con una salvaguarda: **al creador no
se lo puede sacar**. Si no, dos personas pueden echarse mutuamente y el paseo
queda sin nadie.

---

## 2. Modelo de datos

### Tablas nuevas

**`paseo_colaboradores`** — quién tiene acceso a qué paseo
`id`, `paseo_id`, `usuario_id`, `invitado_por`, `aceptado_en`, `created_at`
· `unique(paseo_id, usuario_id)`
· El creador **no** va aquí: es dueño por `paseos.creado_por`. Así no se lo puede
  quitar por accidente ni por decisión de otro.

**`invitaciones`** — invitación a colaborar en un paseo
`id`, `token` (único, 32 hex), `paseo_id`, `email_destino`, `creado_por`,
`expira_en`, `usado_por`, `usado_en`, `revocada_en`, `created_at`
· De un solo uso y con caducidad de 7 días.
· `email_destino` obligatorio: como se manda por correo, ya sabemos a quién va.
  Y permite avisar «esta invitación es para otro correo» si la abre alguien más.

**`tokens_cuenta`** — verificar el correo y recuperar la contraseña
`id`, `token` (único), `usuario_id`, `tipo` (`verificacion` | `reseteo`),
`expira_en`, `usado_en`, `created_at`
· Una sola tabla para los dos casos porque la mecánica es idéntica: un token que
  caduca, se usa una vez y desaparece. Separarlas serían dos tablas iguales.

### Cambios en tablas existentes

**`usuarios`**
`+ email_verificado_en` (nullable) — sin verificar no hay sesión

**`paseos`**
`+ eliminado_en` (nullable) — borrado suave, restaurable 30 días

**`fincas`**
`+ creado_por` (fk usuarios) — necesario para que sean privadas

**`precios`**
`+ ignorado` (boolean, default false) — para descartar una captura falsa sin
borrar el histórico. El precio vigente pasa a ser *la captura más reciente no
ignorada*.

> `precios` ya tiene `registrado_por`, `origen`, `url_origen` y `capturado_en`.
> La decisión de "procedencia visible" es casi toda trabajo de interfaz: los
> datos ya se están guardando desde el primer día.

---

## 3. La guarda de autorización

Hoy hay **22 endpoints que reciben un `paseoId` y ninguno comprueba de quién es
el paseo**. `creado_por` se escribe al crear y nunca se vuelve a leer.

Un solo helper nuevo:

```ts
export async function exigirAccesoAPaseo(
  event: H3Event,
  paseoId: number
): Promise<{ usuario: SesionUsuario; esCreador: boolean }>
```

Reglas:

- Devuelve el usuario si es creador o colaborador aceptado del paseo.
- Si no lo es, lanza **404, no 403**. Un 403 confirma que ese paseo existe, y eso
  ya es información que no le debemos a un extraño.
- Un paseo con `eliminado_en` responde 404 salvo en los endpoints de papelera.
- `esCreador` se usa solo para la salvaguarda de no poder sacar al creador.

### Los otros recursos

| Recurso | Regla |
|---|---|
| `fincas` (catálogo) | ves las tuyas y las que están en un paseo donde tienes acceso |
| `productos`, `tiendas` | globales, cualquiera con sesión |
| `precios` | lectura global; escribir exige sesión y queda con tu nombre |
| `huespedes`, `vehiculos`, `items`, `paseo_fincas` | heredan el acceso de su paseo |

---

## 4. Flujos

### Registro

```
1. Formulario abierto: nombre, correo, contraseña
2. Se crea el usuario con email_verificado_en = null
3. Sale un correo con el link de verificación (24 h)
4. Sin verificar NO hay sesión: la pantalla de entrada lo dice y ofrece reenviar
5. Al verificar, se abre sesión y se entra
```

Verificación obligatoria antes de la primera sesión. Con registro abierto es lo
único que evita que la tabla de usuarios se llene de correos inventados.

### Invitación a colaborar

```
1. Dueño o colaborador → escribe el correo del invitado
2. Se crea la invitación y sale un correo con el link
3. El invitado abre /invitacion/[token] — pantalla pública:
   «Camilo te invitó a colaborar en Semana Santa»
   · si ya tiene cuenta y sesión  → botón Aceptar
   · si tiene cuenta sin sesión   → entra y vuelve al link
   · si no tiene cuenta           → se registra, verifica y vuelve al link
4. Al aceptar entra en paseo_colaboradores y la invitación queda usada
```

El token se guarda en la sesión mientras la persona se registra, para no perder
la invitación en el camino de ida y vuelta al correo.

### Recuperar contraseña

Formulario con el correo → token de 1 h → pantalla de contraseña nueva. Siempre
responde «si el correo existe, ya salió el mensaje», sin confirmar si existe:
decirlo sería una forma de averiguar quién está registrado.

---

## 5. Pantallas nuevas

| Ruta | Qué es |
|---|---|
| `/registro` | Crear cuenta |
| `/verificar/[token]` | Confirmar el correo |
| `/recuperar` y `/recuperar/[token]` | Pedir y poner contraseña nueva |
| `/invitacion/[token]` | Aceptar una invitación (pública) |
| `/paseos/[id]/equipo` | Colaboradores: quién está, quién falta por aceptar, invitar, quitar |
| `/cuenta` | Nombre, correo, cambiar contraseña |
| `/paseos/papelera` | Paseos eliminados, restaurables 30 días |

Todas siguen los tokens y el lenguaje visual de `_branding/`. No hay dirección
nueva de diseño en este plan.

---

## 6. Fases

| # | Fase | Entrega |
|---|---|---|
| 1 | ~~**Guarda de autorización**~~ ✅ | `exigirAccesoAPaseo` en los 22 endpoints + tabla `paseo_colaboradores` + tests que recorran todos los endpoints con un usuario ajeno exigiendo 404 |
| 2 | ~~**Paseos filtrados**~~ ✅ | El listado muestra solo los tuyos y los que te compartieron. Sin esto, la pantalla de paseos muestra los de todo el mundo |
| 3 | ~~**Correo**~~ ✅ | `mailer.ts` con las dos vías (SMTP y Brevo), Mailpit en `docker-compose`, plantillas HTML con la marca |
| 4 | ~~**Cuentas**~~ ✅ | Registro abierto, verificación obligatoria, recuperar contraseña, `/cuenta` |
| 5 | ~~**Invitaciones**~~ ✅ | Crear, listar, aceptar, revocar, caducar + la pantalla `/paseos/[id]/equipo` |
| 6 | ~~**Fincas privadas**~~ ✅ | `creado_por` + filtro de visibilidad + migración de las existentes |
| 7 | ~~**Precios con procedencia**~~ ✅ | Mostrar quién capturó cada precio, marcar uno como ignorado |
| 8 | ~~**Borrado suave**~~ ✅ | `eliminado_en`, papelera, restaurar |
| 9 | ~~**Límites de abuso**~~ ✅ | Freno por IP en registro, login y recuperación. Con registro abierto, sin esto el sistema queda expuesto a llenarse de basura |
| 10 | ~~**Migración y cierre**~~ ✅ | Seed nuevo (una cuenta, no tres), migrar datos existentes, tests, README |

El orden está por riesgo, no por comodidad: la fase 1 cierra el hueco que hoy
existe, y las fases 2 a 5 no tienen sentido antes de que ese hueco esté cerrado.

---

## 7. Migración de lo que ya existe

1. Las tres cuentas del seed pasan a ser usuarios normales, con el correo ya
   verificado (nadie va a verificar un `@gestor-fincas.local`).
2. Los paseos existentes ya tienen `creado_por`: ese usuario queda como dueño.
3. **Sembrar `paseo_colaboradores` con los otros dos en los paseos existentes**,
   o al desplegar pierden el acceso a lo que hoy ven.
4. Las fincas existentes toman como `creado_por` el creador del primer paseo que
   las usa, y las que no estén en ningún paseo quedan del primer usuario.
5. El seed nuevo crea **una** cuenta, no tres.

---

## 8. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Se me olvida un endpoint en la fase 1 | **Alto.** Ese endpoint queda expuesto a internet | Test que enumere las rutas y falle si alguna responde algo distinto de 404 a un usuario ajeno |
| Registro abierto se llena de cuentas basura | Medio | Verificación obligatoria de correo + freno por IP (fase 9) |
| El correo no llega (spam, Brevo caído) | Medio | Reenviar verificación, y el mensaje de error dice qué hacer. En desarrollo, Mailpit lo hace visible |
| Un colaborador borra el paseo | Medio | Borrado suave con 30 días de restauración |
| Dos colaboradores se quitan mutuamente | Bajo | Al creador no se lo puede sacar |
| Fincas duplicadas entre usuarios | Bajo | Es la consecuencia aceptada de que sean privadas. Nadie pierde datos |
| Un precio falso afecta a todos | Bajo | Procedencia visible + poder ignorar una captura |

---

## 9. Lo que este plan no hace

Roles diferenciados dentro de un paseo · organizaciones o equipos permanentes ·
inicio de sesión con Google · panel de administración del sistema · límites de
uso por cuenta · borrado de cuenta con exportación de datos · auditoría de quién
cambió qué.

Nada está bloqueado: el modelo deja lugar para todo.


---

## 10. Lo que apareció al construirlo

**Las cuentas viejas quedaron encerradas fuera.** Al agregar
`email_verificado_en` como nullable, los tres usuarios que ya existían pasaron a
tener `null`, y sin verificar no hay sesión: quedaron bloqueados siendo dueños de
sus propios paseos. Nadie va a confirmar un `@gestor-fincas.local`, así que el
seed ahora marca como verificadas las cuentas de ese dominio. Es la clase de
detalle que solo se ve al correr la migración contra datos reales.

**La puerta de atrás de las fincas privadas.** Filtrar el listado no alcanza: sin
comprobar nada más, cualquiera podía poner el id de una finca ajena en un paseo
propio y leerle el teléfono y las notas. Se cerró con `exigirAccesoAFinca` en el
POST de `paseo_fincas`, y hay un test que lo intenta explícitamente.

**El freno de abuso bloquea también los aciertos.** Diez claves malas y la IP
queda fuera 15 minutos, aunque la undécima sea la correcta. Es el comportamiento
que se busca contra fuerza bruta, y el costo es que alguien que se equivoca
mucho tiene que esperar. Vive en memoria, así que reiniciar el servidor lo
limpia: eso es una propiedad del diseño, no un descuido.

**El listado de paseos necesitaba dos joins a la misma tabla.** Uno filtra la
visibilidad y otro cuenta el equipo. Con un solo join, el conteo solo veía la
fila del propio usuario y todos los paseos mostraban "1 persona".

## 11. Lo que queda pendiente para producción

- **Desplegar.** Sigue viviendo en tu máquina. `NUXT_URL_PUBLICA` tiene que
  apuntar al dominio real, o los enlaces de los correos llevan a `localhost`.
- **Un proveedor de correo de verdad.** Mailpit es solo para desarrollo. En
  producción hace falta la clave de Brevo (o SMTP con credenciales).
- **Borrado definitivo de la papelera.** Los 30 días se muestran en pantalla,
  pero no hay nada que borre lo vencido: hace falta una tarea programada.
- **Borrar la cuenta.** No se puede. Con registro abierto, en algún momento
  alguien lo va a pedir.
