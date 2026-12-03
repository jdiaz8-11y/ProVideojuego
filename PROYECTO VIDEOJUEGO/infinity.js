// ============================================
// CONFIGURACION INICIAL (igual que en la lectura)
// ============================================
kaboom({
  global: true,
  fullscreen: true,
  scale: 2,
  debug: true,
  crisp: true,            // pixeles nitidos (pixel art)
  clearColor: [0, 0, 0.05, 1],
});


// CARGA DE SPRITES (como en la lectura)
// Pack: Space Background Pack, por Ansimuz (CC0)
// Los archivos estan en la carpeta imagenes/

loadSprite("fondo", IMG_FONDO);
loadSprite("estrellas", IMG_ESTRELLAS);


// FRASES FILOSOFICAS 

const frases = [
  "Pienso, luego existo... pero quien piensa en el vacio?",
  "Somos polvo de estrellas que se pregunta por que",
  "Mirar el infinito es mirarse a uno mismo",
  "El universo no tiene sentido... lo ponemos nosotros",
];



let velocidadFondo = 8;   // velocidad de las estrellas del fondo

function crearFondo() {
  velocidadFondo = 8;

  // Una sola escala para cubrir la pantalla sin deformar la imagen
  // (las imagenes originales miden 272 x 160)
  const escala = Math.max(width() / 272, height() / 160);
  const ancho = 272 * escala;
  const margenY = (height() - 160 * escala) / 2;

  // Capa 1: nebulosa
  add([
    sprite("fondo"),
    pos(width() / 2, height() / 2),
    origin("center"),
    scale(escala),
  ]);

  // Capa 2: velo oscuro
  add([
    rect(width(), height()),
    pos(0, 0),
    color(0, 0, 0, 0.35),
  ]);

  // Capa 3: dos copias de las estrellas, una al lado de la otra,
  // para que al salir una por la izquierda entre la otra
  for (let i = 0; i < 2; i++) {
    add([
      sprite("estrellas"),
      pos(i * ancho, margenY),
      scale(escala),
      "capaEstrellas",
    ]);
  }

  action("capaEstrellas", (capa) => {
    capa.move(-velocidadFondo, 0);
    if (capa.pos.x <= -ancho) {
      capa.pos.x += ancho * 2;
    }
  });
}


// ESCENA 1: PANTALLA DE INICIO

scene("inicio", () => {
  crearFondo();

  // Titulo
  add([
    text("EL SILENCIO", 24),
    pos(width() / 2, height() / 2 - 60),
    origin("center"),
  ]);
  add([
    text("DE LAS ESTRELLAS", 14),
    pos(width() / 2, height() / 2 - 35),
    origin("center"),
    color(0.6, 0.7, 1),
  ]);

  // Frase filosofica que cambia cada 4 segundos
  const frase = add([
    text(frases[0], 8),
    pos(width() / 2, height() / 2),
    origin("center"),
    color(0.8, 0.8, 0.8),
  ]);

  let indice = 0;
  loop(4, () => {
    indice = (indice + 1) % frases.length;
    frase.text = frases[indice];
  });

  // Aviso parpadeante
  const aviso = add([
    text("Presiona ESPACIO para comenzar", 8),
    pos(width() / 2, height() / 2 + 45),
    origin("center"),
  ]);

  let visible = true;
  loop(0.6, () => {
    visible = !visible;
    if (visible) {
      aviso.text = "Presiona ESPACIO para comenzar";
    } else {
      aviso.text = " ";
    }
  });

  // Opcion de creditos
  add([
    text("C = Creditos", 6),
    pos(width() / 2, height() - 20),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  // Teclas
  keyPress("space", () => {
    go("intro");
  });
  keyPress("c", () => {
    go("creditos");
  });
});

// ============================================
// ESCENA 2: CREDITOS EN MOVIMIENTO
// ============================================
scene("creditos", () => {
  crearFondo();

  const lineas = [
    "EL SILENCIO DE LAS ESTRELLAS",
    "",
    "Un viaje por el espacio",
    "y por las preguntas del ser",
    "",
    "- DISENO Y PROGRAMACION -",
    "Tu nombre aqui",
    "",
    "- HISTORIA -",
    "Tu nombre aqui",
    "",
    "- HERRAMIENTAS -",
    "HTML5, CSS3 y JavaScript",
    "Kaboom.js",
    "",
    "- FONDOS -",
    "Space Background Pack",
    "por Ansimuz (CC0)",
    "",
    "- ASIGNATURA -",
    "Computacion Grafica",
    "Universidad Tecnologica de Pereira",
    "",
    "Gracias por jugar",
  ];

  // Cada linea empieza debajo de la pantalla
  for (let i = 0; i < lineas.length; i++) {
    add([
      text(lineas[i], 8),
      pos(width() / 2, height() + i * 20),
      origin("center"),
      "credito",
    ]);
  }

  // Todas las lineas suben con move()
  action("credito", (linea) => {
    linea.move(0, -30);
  });

  // Cuando pasa suficiente tiempo, regresa al inicio
  let tiempo = 0;
  action(() => {
    tiempo += dt();
    if (tiempo > 30) {
      go("inicio");
    }
  });

  add([
    text("ESC = Volver", 6),
    pos(width() / 2, height() - 10),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  keyPress("escape", () => {
    go("inicio");
  });
});

// ============================================
// ESCENA 3: INTRODUCCION NARRADA (suspenso)
// Cada "momento" muestra unas lineas de texto, escritas
// letra por letra, y despues pasa al siguiente.
// Los momentos con lineas vacias [] son silencios dramaticos.
// "velocidad" controla que tan rapido pasan las estrellas.
// ============================================
scene("intro", () => {
  // Fondo por capas. Sus estrellas aceleran y frenan con la historia
  // (velocidadFondo cambia en cada momento).
  crearFondo();

  // ---------- La historia ----------
  // lineas: textos a mostrar | tamano: tamano de letra
  // color: [r, g, b] | duracion: segundos | velocidad: estrellas
  const momentos = [
    {
      lineas: ["Una tripulacion volvia a la Tierra", "tras una mision de exploracion exitosa..."],
      tamano: 8, color: [0.7, 0.8, 1], duracion: 6, velocidad: 15,
    },
    { lineas: [], tamano: 8, color: [1, 1, 1], duracion: 2, velocidad: 15 },
    {
      lineas: ["De repente..."],
      tamano: 8, color: [1, 1, 1], duracion: 3.5, velocidad: 15,
    },
    {
      lineas: ["Se siente una fuerza de atraccion inmensa"],
      tamano: 8, color: [1, 1, 1], duracion: 4.5, velocidad: 60,
    },
    {
      lineas: ["Dicha fuerza resulto ser....."],
      tamano: 8, color: [0.8, 0.8, 0.8], duracion: 4, velocidad: 100,
    },
    { lineas: [], tamano: 8, color: [1, 1, 1], duracion: 2.5, velocidad: 100 },
    {
      lineas: ["UN AGUJERO DE GUSANO"],
      tamano: 18, color: [1, 0.2, 0.2], duracion: 4, velocidad: 250,
    },
    {
      lineas: ["A pesar de los esfuerzos de la nave por escapar,", "terminaron siendo absorbidos..."],
      tamano: 8, color: [1, 1, 1], duracion: 5.5, velocidad: 200,
    },
    {
      lineas: ["Fueron llevados a un plano existencial", "con mundos desconocidos..."],
      tamano: 8, color: [0.7, 0.8, 1], duracion: 5.5, velocidad: 40,
    },
    {
      lineas: ["pero, sorpresivamente,", "el radar aun podia leerlos."],
      tamano: 8, color: [0.5, 1, 0.7], duracion: 5, velocidad: 30,
    },
    {
      lineas: ["Todavia tenian la oportunidad", "de volver a su dimension."],
      tamano: 8, color: [0.5, 1, 0.7], duracion: 5, velocidad: 30,
    },
    {
      lineas: ["Pero para lograrlo tendrian que cruzar", "dimensiones CAOTICAS"],
      tamano: 8, color: [1, 0.5, 0.2], duracion: 5.5, velocidad: 80,
    },
    {
      lineas: ["Y su caos ira aumentando conforme mas", "se acerquen a su destino..."],
      tamano: 8, color: [1, 0.3, 0.2], duracion: 5.5, velocidad: 150,
    },
    {
      lineas: ["La pregunta es....."],
      tamano: 10, color: [0.8, 0.8, 0.8], duracion: 4, velocidad: 20,
    },
    { lineas: [], tamano: 8, color: [1, 1, 1], duracion: 2.5, velocidad: 10 },
    {
      lineas: ["PODRAN LOGRARLO?"],
      tamano: 16, color: [1, 1, 1], duracion: 5, velocidad: 10,
    },
  ];

  // ---------- Control de los momentos ----------
  let paso = -1;            // momento actual (-1 = aun no empieza)
  let tiempo = 0;           // segundos del momento actual
  let textos = [];          // objetos de texto en pantalla
  let completas = [];       // el texto completo de cada linea

  function mostrarMomento(numero) {
    // Quitamos los textos del momento anterior
    for (let i = 0; i < textos.length; i++) {
      destroy(textos[i]);
    }
    textos = [];
    completas = [];

    const m = momentos[numero];
    velocidadFondo = m.velocidad;
    const espacio = m.tamano + 8;

    for (let i = 0; i < m.lineas.length; i++) {
      const y = height() / 2 - ((m.lineas.length - 1) * espacio) / 2 + i * espacio;
      // Empieza con una sola letra y luego "se escribe"
      const t = add([
        text(m.lineas[i].substring(0, 1), m.tamano),
        pos(width() / 2, y),
        origin("center"),
        color(m.color[0], m.color[1], m.color[2]),
      ]);
      textos.push(t);
      completas.push(m.lineas[i]);
    }
  }

  action(() => {
    tiempo += dt();

    // Cuando se acaba el momento, pasamos al siguiente
    if (paso === -1 || tiempo > momentos[paso].duracion) {
      paso++;
      tiempo = 0;

      if (paso >= momentos.length) {
        go("juego");
        return;
      }
      mostrarMomento(paso);
    }

    // Efecto de maquina de escribir: 25 letras por segundo
    const letras = Math.floor(tiempo * 25) + 1;
    for (let i = 0; i < textos.length; i++) {
      textos[i].text = completas[i].substring(0, letras);
    }
  });

  add([
    text("ESC = Saltar", 6),
    pos(width() / 2, height() - 10),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  keyPress("escape", () => {
    go("juego");
  });
});

// ============================================
// ESCENA 4: CINEMATICA
// Una nave viaja por el espacio, sufre turbulencia,
// cae en un agujero de gusano y llega a otra dimension.
//
// Se divide en fases controladas con una variable:
//   1 = viaje tranquilo
//   2 = turbulencia
//   3 = la nave entra al agujero de gusano
//   4 = tunel (viaje por el agujero)
//   5 = llegada a otra dimension
// ============================================
scene("cinematica", () => {
  let tiempo = 0;        // segundos de la fase actual
  let fase = 1;
  let velocidad = 60;    // velocidad de las estrellas hacia la izquierda

  // ---------- Estrellas (se mueven hacia la izquierda) ----------
  for (let i = 0; i < 70; i++) {
    add([
      rect(2, 2),
      pos(rand(0, width()), rand(0, height())),
      color(1, 1, 1),
      "estrella",
    ]);
  }

  action("estrella", (estrella) => {
    estrella.move(-velocidad, 0);
    if (estrella.pos.x < 0) {
      estrella.pos.x = width();
    }
  });

  // ---------- La nave (hecha con rectangulos) ----------
  let navX = width() * 0.15;
  let navY = height() / 2;

  const casco = add([
    rect(40, 14),
    pos(navX, navY),
    origin("center"),
    color(0.7, 0.7, 0.8),
  ]);
  const cabina = add([
    rect(14, 8),
    pos(navX + 8, navY - 8),
    origin("center"),
    color(0.3, 0.6, 1),
  ]);
  const fuego = add([
    rect(12, 6),
    pos(navX - 26, navY),
    origin("center"),
    color(1, 0.6, 0.1),
  ]);

  // ---------- Textos ----------
  const subtitulo = add([
    text("Una nave viaja en calma por el espacio sideral...", 8),
    pos(width() / 2, height() - 30),
    origin("center"),
  ]);

  add([
    text("ESC = Saltar", 6),
    pos(width() / 2, height() - 10),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  // ---------- Luz roja de alerta (fase 2) ----------
  let luz = null;
  loop(0.3, () => {
    if (fase === 2) {
      if (luz === null) {
        luz = add([
          rect(width(), height()),
          pos(0, 0),
          color(1, 0, 0, 0.2),
        ]);
      } else {
        destroy(luz);
        luz = null;
      }
    }
  });

  // ---------- Tunel (fase 4) ----------
  // Cada 0.1 segundos se dibuja un cuadrado mas pequeno
  // encima del anterior, como si cayeramos al centro.
  let tamano = width() + height();
  let contador = 0;
  const colores = [
    [0.4, 0, 0.6],
    [0.1, 0.1, 0.5],
    [0.7, 0.3, 1],
    [0, 0, 0.1],
  ];

  loop(0.1, () => {
    if (fase === 4) {
      const c = colores[contador % 4];
      add([
        rect(tamano, tamano),
        pos(width() / 2, height() / 2),
        origin("center"),
        color(c[0], c[1], c[2]),
      ]);
      contador++;
      tamano -= 40;

      // Cuando el tunel termina, pasamos a la fase final
      if (tamano < 20) {
        fase = 5;
        tiempo = 0;

        add([
          rect(width(), height()),
          pos(0, 0),
          color(1, 1, 1),
        ]);
        add([
          text("OTRA DIMENSION", 20),
          pos(width() / 2, height() / 2 - 10),
          origin("center"),
          color(0.1, 0.1, 0.3),
        ]);
        add([
          text("Si cambia el espacio, cambia tambien quien lo piensa?", 8),
          pos(width() / 2, height() / 2 + 20),
          origin("center"),
          color(0.2, 0.2, 0.4),
        ]);
      }
    }
  });

  // ---------- Control de las fases ----------
  const agujeroX = width() * 0.8;

  action(() => {
    tiempo += dt();

    if (fase === 1) {
      // Viaje tranquilo: la nave avanza muy despacio
      navX += 15 * dt();

      if (tiempo > 6) {
        fase = 2;
        tiempo = 0;
        velocidad = 250;
        subtitulo.text = "TURBULENCIA!!";
      }
    } else if (fase === 2) {
      // Turbulencia: la nave tiembla hacia arriba y abajo
      navX += 15 * dt();
      navY = height() / 2 + rand(-5, 5);

      if (tiempo > 4) {
        fase = 3;
        tiempo = 0;
        velocidad = 150;
        navY = height() / 2;
        subtitulo.text = "Un agujero de gusano... no hay escapatoria";

        // Quitamos la luz roja
        if (luz !== null) {
          destroy(luz);
          luz = null;
        }

        // Dibujamos el agujero de gusano con cuadrados
        const anillos = [
          [70, 0.3, 0, 0.5],
          [55, 0.5, 0.2, 0.9],
          [40, 0.2, 0.1, 0.7],
          [25, 0.6, 0.4, 1],
          [10, 0, 0, 0],
        ];
        for (let i = 0; i < anillos.length; i++) {
          const a = anillos[i];
          add([
            rect(a[0], a[0]),
            pos(agujeroX, height() / 2),
            origin("center"),
            color(a[1], a[2], a[3]),
          ]);
        }
      }
    } else if (fase === 3) {
      // La nave es atraida hacia el agujero
      navX += 90 * dt();
      navY = height() / 2 + rand(-2, 2);

      if (navX > agujeroX) {
        // La nave desaparece dentro del agujero
        destroy(casco);
        destroy(cabina);
        destroy(fuego);
        fase = 4;
        tiempo = 0;
      }
    } else if (fase === 5) {
      // Despues de 3 segundos pasamos al juego
      if (tiempo > 3) {
        go("juego");
      }
    }

    // Mantener las partes de la nave juntas (solo fases 1 a 3)
    if (fase <= 3) {
      casco.pos.x = navX;
      casco.pos.y = navY;
      cabina.pos.x = navX + 8;
      cabina.pos.y = navY - 8;
      fuego.pos.x = navX - 26 - rand(0, 4);
      fuego.pos.y = navY;
    }
  });

  keyPress("escape", () => {
    go("nivel1");
  });
});

// ============================================
// ESCENA 5: JUEGO (por ahora solo un marcador)
// Aqui construiremos el mapa, el jugador, etc.
// ============================================
scene("juego", () => {
  crearFondo();

  add([
    text("Lo averiguaremos....", 10),
    pos(width() / 2, height() / 2),
    origin("center"),
  ]);

  add([
    text("ESC = Volver al inicio", 6),
    pos(width() / 2, height() - 20),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  keyPress("escape", () => {
    go("nivel1");
  });
});

// ============================================
// ARRANQUE: en esta version de Kaboom se usa start()
// para indicar con que escena empieza el juego
// ============================================
