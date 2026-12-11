# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `C`       | Cambiar skin de la nave |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |
| Estrella Fugaz | 150 |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad**: aparece aleatoriamente al destruir asteroides; al recogerlo duplica la velocidad de la nave por 5 segundos, con estela/ghost y brillo de velocidad
- Power-up **Triple Disparo**: aparece aleatoriamente al destruir asteroides; durante 5 segundos la nave dispara 3 balas paralelas por tiro, con brillo magenta e indicador en el HUD
- Power-up **Escudo**: aparece aleatoriamente al destruir asteroides normales; al recogerlo activa un escudo por 8 segundos (visible como burbuja alrededor de la nave y en el HUD). Absorbe 1 impacto (colisión con asteroide, o proyectil enemigo si se agrega en el futuro), consume el escudo y otorga una breve invencibilidad
- Asteroide especial **Estrella Fugaz**: cruza el campo a gran velocidad con estela dorada y desaparece a los 7 segundos; al destruirla otorga 150 puntos y suelta un power-up garantizado (velocidad, triple disparo o escudo)
- Skins de nave seleccionables con `C` (5 estilos), con guardado local en el navegador
