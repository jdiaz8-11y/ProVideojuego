// ============================================
// NIVEL 3: NEBULOSA ESCARLATA
// Este archivo se carga DESPUES de nivel1.js y nivel2.js, asi que puede
// usar crearFondoNivel() y crearParallaxNivel() que ya existen en nivel1.js.
//
// Enemigos de este nivel:
//   - Zombi (enemigo menor, camina, aguanta 2 tiros)
//   - Murcielago (enemigo menor, rapido, ondula)
//   - JEFE: el monstruo grande
//
// MECANICA DEL JEFE (distinta al nivel 1 y al nivel 2):
// El jefe NO tiene escudo, pero solo se le puede hacer dano cuando
// esta ATURDIDO. Se aturde despues de EMBESTIR:
//   1. Acecha: sube y baja disparando.
//   2. Avisa: pone una linea roja en la altura donde va a embestir.
//   3. Embiste: cruza la pantalla a toda velocidad por esa linea.
//   4. Se estrella contra la pared izquierda y queda ATURDIDO (parpadea):
//      es el momento de pegarle.
//   5. Regresa a su lugar y vuelve a empezar.
// Ademas, mientras pelea suelta murcielagos que te acosan, y cuando le
// queda la mitad de la vida entra en FURIA: acecha menos tiempo,
// embiste mas rapido, dispara 5 balas y suelta murcielagos mas seguido.
// ============================================

// ---------- Sprites del nivel 3 ----------
// IMG_ZOMBI viene de imgZombi.js: 5 columnas x 6 filas
// IMG_MURCIELAGO viene de imgMurcielago.js: 6 columnas x 5 filas
// IMG_JEFE3 viene de imgJefe3.js: 6 columnas x 5 filas
// IMG_NEBULOSA3 viene de imgNebulosa3.js: fondo de 480 x 270
loadSprite("zombi", IMG_ZOMBI, { sliceX: 5, sliceY: 6 });
loadSprite("murcielago", IMG_MURCIELAGO, { sliceX: 6, sliceY: 5 });
loadSprite("jefe3", IMG_JEFE3, { sliceX: 6, sliceY: 5 });
loadSprite("nebulosaNivel3", IMG_NEBULOSA3);

// ---------- Tipos de enemigo del nivel 3 ----------
// ancho/alto: tamano de un cuadro | velocidad: pixeles por segundo
// disparo: segundos entre disparos | abanico: dispara varias balas a la vez
// vida: cuantos tiros aguanta
// Los cuadros de las hojas se cuentan de izquierda a derecha y de
// arriba hacia abajo, empezando en 0:
//   caminar: cuadros de la animacion normal (se repiten)
//   cuadroGolpe: cuadro blanco que se ve un instante al recibir un tiro
//   muerte: cuadros de la animacion de muerte
//   velAnim / velMuerte: cuadros por segundo
const TIPOS3 = {
  1: {   // zombi (enemigo menor)
    sprite: "zombi", ancho: 64, alto: 64,
    velocidad: 60, disparo: 2.8,
    bala: "balaAzul", velBala: 160, abanico: false,
    vida: 2,
    caminar: [0, 1, 2, 3], velAnim: 8,
    cuadroGolpe: 16,
    muerte: [25, 26, 27, 28, 29], velMuerte: 10,
  },
  2: {   // murcielago (enemigo menor)
    sprite: "murcielago", ancho: 64, alto: 64,
    velocidad: 110, disparo: 4,
    bala: "balaVerde", velBala: 190, abanico: false,
    vida: 1,
    caminar: [0, 1, 2, 3], velAnim: 10,
    cuadroGolpe: 13,
    muerte: [18, 19, 20, 21, 22], velMuerte: 10,
  },
  3: {   // JEFE (grande)
    sprite: "jefe3", ancho: 128, alto: 128,
    velocidad: 50, disparo: 1.6,
    bala: "balaVerde", velBala: 160, abanico: true,
    vida: 14,
    caminar: [0, 1, 2, 3], velAnim: 6,
    cuadroGolpe: 19,
    muerte: [25, 26, 27, 28, 29], velMuerte: 6,
    velEmbestida: 380,   // velocidad de la embestida
    tAcecho: 4,          // segundos que acecha antes de embestir
  },
};

// ============================================
// ESCENA: NIVEL 3
// ============================================
scene("nivel3", () => {
  crearFondoNivel("nebulosaNivel3", 480, 270);
  crearParallaxNivel();

  // ---------- Las oleadas ----------
  // tiempo: segundo del nivel en que empieza | tipo: 1, 2 o 3
  // cantidad: cuantas naves | separacion: segundos entre una y otra
  // patron: "recto" = avanza en linea recta hacia la izquierda
  //         "onda"  = avanza ondulando arriba y abajo
  //         "jefe"  = el jefe (ver arriba)
  // y: altura de la primera nave (0 = arriba, 1 = abajo)
  // yPaso: cuanto baja cada nave siguiente (para hacer columnas)
  // amp: que tan alto ondula | frec: que tan rapido ondula
  // vel: multiplicador de velocidad | velFondo: velocidad del fondo
  const oleadas = [
    { tiempo: 3,  tipo: 1, cantidad: 4, separacion: 0.9, patron: "recto", y: 0.30, velFondo: 30 },
    { tiempo: 10, tipo: 2, cantidad: 5, separacion: 0.5, patron: "onda",  y: 0.50, amp: 60, frec: 4, velFondo: 50 },
    { tiempo: 17, tipo: 1, cantidad: 3, separacion: 0,   patron: "recto", y: 0.25, yPaso: 0.25, vel: 1.2 },
    { tiempo: 18, tipo: 2, cantidad: 4, separacion: 0.6, patron: "onda",  y: 0.80, amp: 50, frec: 3.5 },
    { tiempo: 26, tipo: 1, cantidad: 5, separacion: 0.7, patron: "onda",  y: 0.50, amp: 80, frec: 2, velFondo: 65 },
    { tiempo: 33, tipo: 2, cantidad: 8, separacion: 0.4, patron: "onda",  y: 0.30, amp: 70, frec: 4.5, vel: 1.3 },
    // JEFE: un monstruo grande en medio de la pantalla
    { tiempo: 42, tipo: 3, cantidad: 1, separacion: 0,   patron: "jefe",  y: 0.50, velFondo: 10 },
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
  let siguiente = 0;      // siguiente aparicion pendiente
  let vivos = 0;          // enemigos que siguen en pantalla
  let terminado = false;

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
      text("NIVEL 3", 20),
      pos(width() / 2, height() / 2 - 15),
      origin("center"),
    ]),
    add([
      text("NEBULOSA ESCARLATA", 10),
      pos(width() / 2, height() / 2 + 12),
      origin("center"),
      color(1, 0.6, 0.5),
    ]),
  ];
  let cartelVisible = true;

  // ---------- Altura a la que embiste el jefe ----------
  function alturaDelObjetivo() {
    let y = rand(70, height() - 70);
    // Cuando exista el jugador, cambia la linea de arriba por:
    //   let y = jugador.pos.y;
    // (las dos lineas de abajo evitan que el jefe se salga de la pantalla)
    if (y < 70) {
      y = 70;
    }
    if (y > height() - 70) {
      y = height() - 70;
    }
    return y;
  }

  // ---------- Crear un enemigo ----------
  // Devuelve el enemigo creado.
  function crearEnemigo(ol, indice) {
    const c = TIPOS3[ol.tipo];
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
        amp: ol.amp || 70,                 // altura de la onda
        frec: ol.frec || 2.5,              // rapidez de la onda
        t: 0,                              // tiempo de vida
        tDisparo: rand(0.8, c.disparo),    // para que no disparen todos a la vez
        tFlash: 0,                         // tiempo que le queda el cuadro blanco
        muriendo: false,                   // true mientras suena su animacion de muerte
        tMuerte: 0,
        acosador: ol.acosador === true,    // true = murcielago suelto por el jefe
        // Solo para el jefe:
        etapa: "entrando",
        tEtapa: 0,                         // segundos que le quedan a la etapa
        tParada: 0,
        paradaX: width() * 0.75,           // donde se queda acechando
        objetivoY: 0,                      // altura de la embestida
        aviso: null,                       // aqui se guarda la linea roja
        tMurcielago: 4,                    // cuenta atras para soltar un murcielago
      },
    ]);

    // Los murcielagos acosadores no cuentan para terminar el nivel
    if (!nuevo.acosador) {
      vivos++;
    }
    return nuevo;
  }

  // ---------- Soltar un murcielago acosador (lo usa el jefe) ----------
  function invocarMurcielago() {
    crearEnemigo(
      { tipo: 2, patron: "onda", y: rand(0.15, 0.85), amp: 40, frec: 4, acosador: true },
      0
    );
  }

  // ---------- Disparo enemigo ----------
  function disparar(e, furia) {
    const c = TIPOS3[e.tipo];
    let angulos = [0];
    if (c.abanico) {
      angulos = [-0.25, 0, 0.25];
      // En furia el jefe dispara 5 balas
      if (furia) {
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

  // ---------- Empezar a morir ----------
  // No lo destruimos de golpe: primero se ve su animacion de muerte
  // (eso se hace en el comportamiento de los enemigos, mas abajo).
  function quitarEnemigo(e) {
    e.muriendo = true;
    e.tMuerte = 0;
    // Si el jefe tenia puesta la linea roja de aviso, la quitamos
    if (e.aviso !== null) {
      destroy(e.aviso);
      e.aviso = null;
    }
  }

  // ---------- Recibir un tiro ----------
  // Cuando una bala del jugador toque a un enemigo, llama a esta
  // funcion:  recibirGolpe(enemigo)
  function recibirGolpe(e) {
    // Si ya esta muriendo, no cuenta
    if (e.muriendo) {
      return;
    }
    // El jefe solo recibe dano cuando esta aturdido
    if (e.patron === "jefe" && e.etapa !== "aturdido") {
      return;
    }
    e.vida--;
    e.tFlash = 0.1;   // se ve el cuadro blanco un instante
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
    const c = TIPOS3[e.tipo];
    e.t += dt();

    // Si esta muriendo, solo mostramos su animacion de muerte
    if (e.muriendo) {
      e.tMuerte += dt();
      const n = Math.floor(e.tMuerte * c.velMuerte);
      if (n >= c.muerte.length) {
        destroy(e);
        if (!e.acosador) {
          vivos--;
        }
      } else {
        e.frame = c.muerte[n];
      }
      return;
    }

    // (prueba temporal) la tecla G golpea al primer enemigo que se revise
    if (golpeDePrueba) {
      golpeDePrueba = false;
      recibirGolpe(e);
      if (e.muriendo) {
        return;
      }
    }

    // Furia: el jefe entra en furia cuando le queda la mitad de la vida
    const furia = e.patron === "jefe" && e.vida <= c.vida / 2;

    // Animacion: cuadro blanco si recibio un tiro, si no, camina
    if (e.tFlash > 0) {
      e.tFlash -= dt();
      e.frame = c.cuadroGolpe;
    } else {
      e.frame = c.caminar[Math.floor(e.t * c.velAnim) % c.caminar.length];
    }

    if (e.patron === "recto") {
      // Solo avanza hacia la izquierda
      e.move(-c.velocidad * e.vel, 0);
    } else if (e.patron === "onda") {
      // Avanza y ondula arriba y abajo
      e.move(-c.velocidad * e.vel, 0);
      e.pos.y = e.base + Math.sin(e.t * e.frec) * e.amp;
    } else if (e.patron === "jefe") {

      if (e.etapa === "entrando") {
        // Avanza hasta su posicion y empieza a acechar
        e.move(-c.velocidad * 1.6, 0);
        if (e.pos.x <= e.paradaX) {
          e.etapa = "acechando";
          e.tEtapa = c.tAcecho;
          e.tParada = 0;
        }
      } else {

        // Suelta murcielagos cada cierto tiempo (mas seguido en furia)
        e.tMurcielago -= dt();
        if (e.tMurcielago <= 0) {
          invocarMurcielago();
          if (furia) {
            e.tMurcielago = 2.5;
          } else {
            e.tMurcielago = 5;
          }
        }

        if (e.etapa === "acechando") {
          // Sube y baja en el centro, disparando
          e.tParada += dt();
          e.pos.y = height() / 2 + Math.sin(e.tParada * 1.5) * 40;
          e.tEtapa -= dt();
          if (furia) {
            infoJefe.text = "FURIA! El jefe acecha...";
            if (e.tFlash <= 0) {
              e.frame = 24;   // cara agrietada
            }
          } else {
            infoJefe.text = "El jefe acecha...";
          }

          // Se acabo el acecho: avisa donde va a embestir
          if (e.tEtapa <= 0) {
            e.etapa = "avisando";
            e.tEtapa = 1.2;
            e.objetivoY = alturaDelObjetivo();
            // Linea roja que cruza toda la pantalla
            e.aviso = add([
              rect(width(), 6),
              pos(width() / 2, e.objetivoY),
              origin("center"),
              color(1, 0.2, 0.2, 0.5),
            ]);
          }

        } else if (e.etapa === "avisando") {
          // Se acerca poco a poco a la altura de la linea roja
          e.pos.y += (e.objetivoY - e.pos.y) * 5 * dt();
          e.tEtapa -= dt();
          infoJefe.text = "CUIDADO! EMBESTIDA!";

          if (e.tEtapa <= 0) {
            e.pos.y = e.objetivoY;
            destroy(e.aviso);
            e.aviso = null;
            e.etapa = "embistiendo";
          }

        } else if (e.etapa === "embistiendo") {
          // Cruza la pantalla hacia la izquierda (mas rapido en furia)
          let rapidez = c.velEmbestida;
          if (furia) {
            rapidez = rapidez * 1.3;
          }
          e.move(-rapidez, 0);

          // Al llegar a la pared se estrella y queda aturdido
          if (e.pos.x <= 70) {
            e.etapa = "aturdido";
            if (furia) {
              e.tEtapa = 2.5;
            } else {
              e.tEtapa = 3;
            }
          }

        } else if (e.etapa === "aturdido") {
          // Parpadea: este es el momento de pegarle
          e.tEtapa -= dt();
          infoJefe.text = "ATURDIDO! Pegale! Vida: " + e.vida;
          if (e.tFlash <= 0) {
            if (Math.floor(e.t * 8) % 2 === 0) {
              e.frame = 18;
            } else {
              e.frame = 19;
            }
          }

          if (e.tEtapa <= 0) {
            e.etapa = "regresando";
          }

        } else if (e.etapa === "regresando") {
          // Vuelve a su lugar (hacia la derecha y al centro)
          e.move(c.velocidad * 3, 0);
          e.pos.y += (height() / 2 - e.pos.y) * 3 * dt();
          infoJefe.text = "El jefe regresa...";

          if (e.pos.x >= e.paradaX) {
            e.etapa = "acechando";
            e.tParada = 0;
            if (furia) {
              e.tEtapa = 2.5;   // en furia acecha menos tiempo
            } else {
              e.tEtapa = c.tAcecho;
            }
          }
        }
      }
    }

    // Dispara solo cuando ya esta dentro de la pantalla.
    // El jefe solo dispara mientras acecha.
    let puedeDisparar = true;
    if (e.patron === "jefe" && e.etapa !== "acechando") {
      puedeDisparar = false;
    }
    if (puedeDisparar && e.pos.x < width() - 30 && e.pos.x > 40) {
      e.tDisparo -= dt();
      if (e.tDisparo <= 0) {
        disparar(e, furia);
        e.tDisparo = c.disparo;
        if (furia) {
          e.tDisparo = c.disparo * 0.6;   // en furia dispara mas rapido
        }
      }
    }

    // Si sale por la izquierda, lo quitamos
    if (e.pos.x < -c.ancho) {
      destroy(e);
      if (!e.acosador) {
        vivos--;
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
        text("NIVEL 3 COMPLETADO", 16),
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
    go("nivel3");
  });
  keyPress("escape", () => {
    go("inicio");
  });
  // Pasar al nivel 4 cuando el nivel 3 ya termino
  keyPress("enter", () => {
    if (terminado) {
      go("nivel4");
    }
  });

  // PRUEBA TEMPORAL: la tecla 4 salta directo al nivel 4
  keyPress("4", () => {
    go("nivel4");
  });
});

// (El arranque start("inicio") ahora esta al final de nivel4.js,
// porque ese es el ultimo archivo de niveles que se carga.)