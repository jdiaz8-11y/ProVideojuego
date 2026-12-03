// ============================================
// NIVEL 2: NEBULOSA ROSADA
// Este archivo se carga DESPUES de nivel1.js, asi que puede usar
// crearFondoNivel() y crearParallaxNivel() que ya existen alli.
//
// Enemigos propios de este nivel:
//   - Slime tentaculado (enemigo menor)
//   - Espectro de agua (JEFE, mas grande)
//
// MECANICA DEL JEFE (distinta al nivel 1):
// El jefe tiene un ESCUDO y es invulnerable. Para romperlo hay que
// matar a todos los esbirros (slimes) que invoca. Cuando el escudo cae,
// el jefe queda VULNERABLE unos segundos: ahi hay que pegarle.
// Si se acaba el tiempo, el escudo vuelve y el jefe invoca MAS esbirros
// y dispara mas rapido. Y los esbirros no se van: si salen por la
// izquierda, reaparecen por la derecha.
// ============================================

// ---------- Sprites del nivel 2 ----------
// IMG_SLIME viene de imgSlime.js: 6 cuadros (sliceX: 6)
// IMG_JEFE2 viene de imgJefe2.js: 4 columnas x 3 filas = 12 cuadros
loadSprite("slime", IMG_SLIME, { sliceX: 6 });
loadSprite("jefe2", IMG_JEFE2, { sliceX: 4, sliceY: 3 });

// Fondo del nivel 2 (480 x 270). Viene de imgNebulosa2.js
loadSprite("nebulosaNivel2", IMG_NEBULOSA2);

// ---------- Tipos de enemigo del nivel 2 ----------
// ancho/alto: tamano de un cuadro | velocidad: pixeles por segundo
// disparo: segundos entre disparos | abanico: dispara varias balas a la vez
// vida: cuantos tiros aguanta | cuadros: cuantos cuadros tiene su animacion
// velAnim: que tan rapido cambia de cuadro
const TIPOS2 = {
  1: {   // slime (enemigo menor)
    sprite: "slime", ancho: 64, alto: 42,
    velocidad: 70, disparo: 2.5,
    bala: "balaVerde", velBala: 150, abanico: false,
    vida: 1,
    cuadros: 6, velAnim: 8,
  },
  2: {   // espectro de agua (jefe)
    sprite: "jefe2", ancho: 96, alto: 96,
    velocidad: 50, disparo: 1.8,
    bala: "balaAzul", velBala: 150, abanico: true,
    vida: 8,
    cuadros: 12, velAnim: 6,
  },
};

// ============================================
// ESCENA: NIVEL 2
// ============================================
scene("nivel2", () => {
  crearFondoNivel("nebulosaNivel2", 480, 270);
  crearParallaxNivel();

  // ---------- Las oleadas ----------
  // tiempo: segundo del nivel en que empieza | tipo: 1 o 2
  // cantidad: cuantas naves | separacion: segundos entre una y otra
  // patron: "recto" = avanza en linea recta hacia la izquierda
  //         "onda"  = avanza ondulando arriba y abajo
  //         "jefe"  = entra, se detiene y usa su escudo (ver arriba)
  // y: altura de la primera nave (0 = arriba, 1 = abajo)
  // yPaso: cuanto baja cada nave siguiente (para hacer columnas)
  // vel: multiplicador de velocidad | velFondo: velocidad del fondo
  const oleadas = [
    { tiempo: 3,  tipo: 1, cantidad: 4, separacion: 0.8, patron: "recto", y: 0.30, velFondo: 25 },
    { tiempo: 9,  tipo: 1, cantidad: 4, separacion: 0.8, patron: "recto", y: 0.70 },
    { tiempo: 15, tipo: 1, cantidad: 5, separacion: 0.7, patron: "onda",  y: 0.50, velFondo: 45 },
    { tiempo: 22, tipo: 1, cantidad: 3, separacion: 0,   patron: "recto", y: 0.25, yPaso: 0.25 },
    { tiempo: 28, tipo: 1, cantidad: 6, separacion: 0.6, patron: "onda",  y: 0.35, velFondo: 60, vel: 1.2 },
    // JEFE: un espectro de agua grande, en medio de la pantalla
    { tiempo: 38, tipo: 2, cantidad: 1, separacion: 0,   patron: "jefe",  y: 0.50, velFondo: 10 },
  ];

  // Convertimos las oleadas en una lista de apariciones, una por nave,
  // ordenadas por el momento en que deben aparecer.
  const apariciones = [];
  for (let o = 0; o < oleadas.length; o++) {
    const ol = oleadas[o];
    for (let i = 0; i < ol.cantidad; i++) {
      apariciones.push({
        t: ol.tiempo + i * ol.separacion,
        oleada: o,
        indice: i,
        primera: i === 0,
      });
    }
  }
  apariciones.sort((a, b) => a.t - b.t);

  // ---------- Estado del nivel ----------
  let tiempoNivel = 0;
  let siguiente = 0;       // siguiente aparicion pendiente
  let vivos = 0;           // enemigos que siguen en pantalla
  let terminado = false;

  // ---------- Estado de la pelea contra el jefe ----------
  let ronda = 1;           // cada vez que vuelve el escudo sube 1
  let esbirrosVivos = 0;   // esbirros que el jefe invoco y siguen vivos

  // ---------- HUD ----------
  const marcador = add([
    text("OLEADA 0/" + oleadas.length, 8),
    pos(10, 10),
    color(0.7, 0.8, 1),
  ]);

  // Segunda linea: informacion de la pelea contra el jefe
  const infoJefe = add([
    text(" ", 6),
    pos(10, 24),
    color(1, 0.85, 0.5),
  ]);

  add([
    text("R = Reiniciar   ESC = Volver", 6),
    pos(width() / 2, height() - 10),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  // Cartel de entrada (se quita a los 3 segundos)
  const cartel = [
    add([
      text("NIVEL 2", 20),
      pos(width() / 2, height() / 2 - 15),
      origin("center"),
    ]),
    add([
      text("NEBULOSA ROSADA", 10),
      pos(width() / 2, height() / 2 + 12),
      origin("center"),
      color(1, 0.7, 0.9),
    ]),
  ];
  let cartelVisible = true;

  // ---------- Crear un enemigo ----------
  // Devuelve el enemigo creado para poder moverlo despues si hace falta.
  function crearEnemigo(ol, indice) {
    const c = TIPOS2[ol.tipo];
    const yBase = height() * (ol.y + indice * (ol.yPaso || 0));

    const nuevo = add([
      sprite(c.sprite),
      pos(width() + c.ancho, yBase),   // empieza justo fuera, a la derecha
      origin("center"),
      "enemigo",
      {
        tipo: ol.tipo,
        patron: ol.patron,
        indice: indice,
        vida: c.vida,                      // tiros que le quedan
        vel: ol.vel || 1,
        base: yBase,
        t: 0,                              // tiempo de vida
        tDisparo: rand(0.8, c.disparo),    // para que no disparen todos a la vez
        etapa: "entrando",                 // solo para el jefe
        tParada: 0,
        paradaX: width() * 0.75,           // donde se detiene el jefe
        esbirro: ol.esbirro === true,      // true = lo invoco el jefe
        escudo: null,                      // aqui se guarda el dibujo del escudo
        tVulnerable: 0,                    // segundos que le quedan vulnerable
      },
    ]);
    vivos++;
    if (nuevo.esbirro) {
      esbirrosVivos++;
    }
    return nuevo;
  }

  // ---------- Quitar un enemigo (murio) ----------
  // Aqui se hacen todas las cuentas de una sola vez.
  function quitarEnemigo(e) {
    if (e.esbirro) {
      esbirrosVivos--;
    }
    destroy(e);
    vivos--;
  }

  // ---------- Disparo enemigo ----------
  function disparar(e) {
    const c = TIPOS2[e.tipo];
    let angulos = [0];
    if (c.abanico) {
      angulos = [-0.25, 0, 0.25];
      // El jefe, cuando sube de ronda, dispara 5 balas en vez de 3
      if (e.patron === "jefe" && ronda >= 3) {
        angulos = [-0.5, -0.25, 0, 0.25, 0.5];
      }
    }

    for (let i = 0; i < angulos.length; i++) {
      const a = angulos[i];
      add([
        sprite(c.bala),
        pos(e.pos.x - c.ancho / 2, e.pos.y),
        origin("center"),
        "balaEnemiga",
        {
          dx: -Math.cos(a) * c.velBala,
          dy: Math.sin(a) * c.velBala,
        },
      ]);
    }
  }

  // ---------- Invocar esbirros (los usa el jefe) ----------
  // En la ronda 1 salen 3 slimes, en la 2 salen 4, y asi sucesivamente.
  function invocarEsbirros() {
    const cuantos = 2 + ronda;
    for (let i = 0; i < cuantos; i++) {
      const s = crearEnemigo(
        { tipo: 1, patron: "onda", y: rand(0.25, 0.75), esbirro: true },
        0
      );
      // Los separamos hacia la derecha para que no salgan todos encimados
      s.pos.x += i * 55;
    }
  }

  // ---------- Poner el escudo al jefe ----------
  function ponerEscudo(e) {
    e.etapa = "escudo";
    e.escudo = add([
      rect(112, 112),
      pos(e.pos.x, e.pos.y),
      origin("center"),
      color(0.4, 0.7, 1, 0.35),
    ]);
    invocarEsbirros();
  }

  // ---------- Quitar el escudo al jefe ----------
  function quitarEscudo(e) {
    e.etapa = "vulnerable";
    destroy(e.escudo);
    e.escudo = null;
    // Cada ronda el jefe esta vulnerable menos tiempo (minimo 3 segundos)
    e.tVulnerable = 6 - ronda * 0.5;
    if (e.tVulnerable < 3) {
      e.tVulnerable = 3;
    }
  }

  // ---------- Recibir un tiro ----------
  // Cuando una bala del jugador toque a un enemigo, llama a esta
  // funcion:  recibirGolpe(enemigo)
  function recibirGolpe(e) {
    // Si es el jefe y tiene el escudo puesto, el tiro no hace nada
    if (e.patron === "jefe" && e.etapa !== "vulnerable") {
      return;
    }
    e.vida--;
    if (e.vida <= 0) {
      quitarEnemigo(e);
    }
  }

  // PRUEBA TEMPORAL: la tecla G le pega un tiro a un enemigo.
  // Borra esto cuando exista el jugador.
  let golpeDePrueba = false;
  keyPress("g", () => {
    golpeDePrueba = true;
  });

  // ---------- Comportamiento de los enemigos ----------
  action("enemigo", (e) => {
    const c = TIPOS2[e.tipo];
    e.t += dt();

    // (prueba temporal) la tecla G golpea al primer enemigo que se revise
    if (golpeDePrueba) {
      golpeDePrueba = false;
      recibirGolpe(e);
      if (e.vida <= 0) {
        return;   // ya murio, no hay nada mas que hacer con el
      }
    }

    // Animacion: pasa de un cuadro al siguiente y vuelve a empezar
    e.frame = Math.floor(e.t * c.velAnim) % c.cuadros;

    if (e.patron === "recto") {
      // Solo avanza hacia la izquierda
      e.move(-c.velocidad * e.vel, 0);
    } else if (e.patron === "onda") {
      // Avanza y ondula arriba y abajo
      e.move(-c.velocidad * e.vel, 0);
      e.pos.y = e.base + Math.sin(e.t * 2.5) * 70;
    } else if (e.patron === "jefe") {
      if (e.etapa === "entrando") {
        // Avanza hasta su posicion y se detiene
        e.move(-c.velocidad * 1.6, 0);
        if (e.pos.x <= e.paradaX) {
          ponerEscudo(e);   // empieza la pelea
        }
      } else {
        // Ya no avanza ni retrocede: solo sube y baja, para siempre.
        e.tParada += dt();
        e.pos.y = e.base + Math.sin(e.tParada * 1.5) * 60;

        if (e.etapa === "escudo") {
          // El escudo sigue al jefe
          e.escudo.pos.x = e.pos.x;
          e.escudo.pos.y = e.pos.y;
          infoJefe.text = "ESCUDO! Mata esbirros: " + esbirrosVivos;

          // Cuando ya no quedan esbirros, el escudo se rompe
          if (esbirrosVivos <= 0) {
            quitarEscudo(e);
          }
        } else if (e.etapa === "vulnerable") {
          e.tVulnerable -= dt();
          infoJefe.text = "VULNERABLE! Vida: " + e.vida + "  Tiempo: " + Math.ceil(e.tVulnerable);

          // Se acabo el tiempo: vuelve el escudo y todo se pone mas dificil
          if (e.tVulnerable <= 0) {
            ronda++;
            ponerEscudo(e);
          }
        }
      }
    }

    // Dispara solo cuando ya esta dentro de la pantalla
    if (e.pos.x < width() - 30 && e.pos.x > 40) {
      e.tDisparo -= dt();
      if (e.tDisparo <= 0) {
        disparar(e);
        e.tDisparo = c.disparo;
        // El jefe dispara mas rapido en cada ronda (minimo 0.7 segundos)
        if (e.patron === "jefe") {
          e.tDisparo = c.disparo - ronda * 0.25;
          if (e.tDisparo < 0.7) {
            e.tDisparo = 0.7;
          }
        }
      }
    }

    // Si sale por la izquierda...
    if (e.pos.x < -c.ancho) {
      if (e.esbirro) {
        // ...un esbirro no se escapa: reaparece por la derecha
        e.pos.x = width() + c.ancho;
      } else {
        quitarEnemigo(e);
      }
    }
  });

  // ---------- Comportamiento de las balas ----------
  action("balaEnemiga", (b) => {
    b.move(b.dx, b.dy);
    if (b.pos.x < -50 || b.pos.y < -50 || b.pos.y > height() + 50) {
      destroy(b);
    }
  });

  // ---------- Control del nivel ----------
  action(() => {
    tiempoNivel += dt();

    // Quitar el cartel de entrada
    if (cartelVisible && tiempoNivel > 3) {
      for (let i = 0; i < cartel.length; i++) {
        destroy(cartel[i]);
      }
      cartelVisible = false;
    }

    // Hacer aparecer las naves que ya les toca
    while (siguiente < apariciones.length && apariciones[siguiente].t <= tiempoNivel) {
      const ap = apariciones[siguiente];
      const ol = oleadas[ap.oleada];

      if (ap.primera) {
        if (ol.patron === "jefe") {
          marcador.text = "JEFE DEL NIVEL";
        } else {
          marcador.text = "OLEADA " + (ap.oleada + 1) + "/" + oleadas.length;
        }
        if (ol.velFondo !== undefined) {
          velocidadFondo = ol.velFondo;
        }
      }

      crearEnemigo(ol, ap.indice);
      siguiente++;
    }

    // Fin del nivel: ya aparecieron todas y no queda ninguna.
    if (!terminado && siguiente >= apariciones.length && vivos <= 0) {
      terminado = true;
      velocidadFondo = 10;
      infoJefe.text = " ";
      add([
        text("NIVEL 2 COMPLETADO", 16),
        pos(width() / 2, height() / 2),
        origin("center"),
      ]);
      add([
        text("ENTER = Siguiente nivel", 8),
        pos(width() / 2, height() / 2 + 25),
        origin("center"),
        color(0.7, 0.8, 1),
      ]);
    }
  });

  keyPress("r", () => {
    go("nivel2");
  });
  keyPress("escape", () => {
    go("inicio");
  });
  // Pasar al nivel 3 cuando el nivel 2 ya termino
  keyPress("enter", () => {
    if (terminado) {
      go("nivel3");
    }
  });

  // PRUEBA TEMPORAL: la tecla 3 salta directo al nivel 3
  keyPress("3", () => {
    go("nivel3");
  });
});

// (El arranque start("inicio") ahora esta al final de nivel3.js,
// porque ese es el ultimo archivo de niveles que se carga.)