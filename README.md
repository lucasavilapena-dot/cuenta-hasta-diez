# Cuenta hasta diez

**Santa Olvido cerró en 1984. El escondite no terminó.**

Juego de terror cooperativo en 3D y en español, para el navegador. De una a cuatro personas.

## ▶ [Jugar ahora](https://lucasavilapena-dot.github.io/cuenta-hasta-diez/)

[![Cuenta hasta diez](portada.jpg)](https://lucasavilapena-dot.github.io/cuenta-hasta-diez/)

Se juega en el ordenador o en el móvil, sin instalar nada ni crear cuenta. Pesa unos 40 MB, así que la primera carga puede tardar un poco. Mejor con auriculares y a oscuras.

> **Aviso:** terror intenso, con sustos fuertes, gritos, luces que parpadean y violencia contra menores contada, no mostrada. No es para niños ni para personas con epilepsia fotosensible. Al entrar y en Ajustes se pueden reducir los destellos.

| | | |
|---|---|---|
| ![Amparo cuenta en el árbol](capturas/cuenta.jpg) | ![La Madre Amparo](capturas/amparo.jpg) | ![El equipo](capturas/equipo.jpg) |

## De qué va

Cuatro supervivientes vuelven al orfanato donde la Madre Amparo sigue jugando al escondite con los niños que nunca salieron.

- **Encontrad tres fusibles** y devolved la luz al edificio.
- **Buscad los cuatro objetos** de los niños y dejadlos al pie del árbol.
- **Escondeos** en armarios y debajo de las camas, y aguantad la respiración cuando pase.
- **Sacad a quien atrape** del cuarto oscuro. Si caéis todos, se acaba.
- **Decidid el final.** Hay más de uno.

## Jugar con otra persona

1. Una persona pulsa **Crear sala y sacar un código**.
2. Le pasa las cuatro letras a las demás.
3. Las demás abren el mismo enlace, pulsan **Tengo un código** y las escriben. Ya estáis en el mismo equipo.

Si una red bloquea las conexiones directas (pasa en algunos colegios y oficinas), la sala puede no abrirse. Prueba con otra red o con los datos del móvil.

## Controles

| Acción | Teclado y ratón | Móvil |
|---|---|---|
| Andar | WASD | Palanca de la izquierda |
| Mirar | Ratón | Arrastra por la derecha |
| Usar, coger, esconderse | E | Usar |
| Linterna | F | Luz |
| Correr | Mayús | Empuja la palanca a fondo |
| Agacharse | C | Agachar |
| Aguantar la respiración | Espacio | Aire |
| Gritar un aviso | 1 a 5 | Avisar |
| Plano | M | Plano |

## Privacidad

El juego no tiene servidor propio ni guarda datos tuyos: los ajustes se quedan en tu navegador. El micrófono es opcional y solo mide si haces ruido; el sonido no se graba ni se envía.

En una sala, los navegadores se conectan entre sí con PeerJS, que usa un servidor público para ponerlos en contacto, y se envían el nombre que escribas y lo que hace tu personaje. Como en cualquier conexión directa, quien esté en tu sala podría ver tu dirección IP. Las letras se cargan desde Google Fonts.

## Archivos

- `index.html` y `css/`: la página.
- `js/`: el juego. `sim.js` es Amparo y las reglas, `net.js` las salas, `map.js` y `world.js` el edificio, `sustos.js` los sustos.
- `assets/`: modelos, texturas y sonidos.
- `lib/`: three.js y PeerJS.

No hay que compilar nada. Para probarlo en tu ordenador: `python3 -m http.server` dentro de la carpeta y abre `http://localhost:8000`.

Las licencias de terceros están en [LICENCIAS.txt](LICENCIAS.txt).
