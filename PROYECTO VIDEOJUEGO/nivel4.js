
// NIVEL 4: ALERTA ROJA

// MECANICA DEL NIVEL: "AVISOS DE PELIGRO"
// Todo es rapido, pero cada ataque grande AVISA antes:
// Hay que mirar los avisos y esquivar a tiempo.


//Sprites 
// Las imagenes estan en imgNivel4.js
loadSprite("fondo4", IMG_FONDO4);
// NightBorne (lo usan el acechador y el hechicero), 27 cuadros en una fila:
//   0-8 quieto | 9-14 corre | 15-26 ataque (17-23 levanta la espada,
//   24-25 tajo, 26 recupera)
loadSprite("nightborne4", IMG_NIGHTBORNE4, { sliceX: 27 });
loadSprite("demonio4", IMG_DEMONIO4, { sliceX: 12 });    
loadSprite("jefe4", IMG_JEFE4);
loadSprite("cria4", IMG_CRIA4);
loadSprite("cara4", IMG_CARA4, { sliceX: 6 });        


const TIPOS4 = {
  acechador: { sprite: "nightborne4", anchoF: 62, altoF: 61, alto: 0.15, vida: 1 },
  hechicero: { sprite: "nightborne4", anchoF: 62, altoF: 61, alto: 0.22, vida: 3 },
  demonio:   { sprite: "demonio4",   anchoF: 49,  altoF: 45, alto: 0.11, vida: 1 },
};

// Las crias que lanza el jefe en su ultima fase
const CRIA4 = { sprite: "cria4", anchoF: 227, altoF: 234, alto: 0.11, vida: 1 };

// El jefe: muy grande. Los arreglos tienen 4 lugares: el 0 no se usa,
// el 1, 2 y 3 son las fases, un 0 significa que ese ataque no existe en esa fase.
const JEFE4 = {
  sprite: "jefe4", anchoF: 423, altoF: 437, alto: 0.65, vida: 40,
  abanico:   [0, 1.8, 1.4, 1.0],   // segundos entre abanicos de balas
  balas:     [0, 5,   7,   7],     // balas por abanico
  embestida: [0, 4,   3,   2.2],   // segundos entre embestidas con aviso
  picado:    [0, 0,   4,   3],     // segundos entre demonios (0 = no hay)
  crias:     [0, 0,   0,   3],     // segundos entre crias (0 = no hay)
  velFondo:  [0, 100, 130, 170],   // velocidad del fondo en cada fase
};


// ESCENA: NIVEL 4
scene("nivel4", () => {
  crearFondoNivel("fondo4", 1365, 768);
  crearParallaxNivel();

  //Las oleadas
  // tiempo: segundo del nivel en que empieza
  // tipo: "acechador", "demonio", "hechicero" o "jefe"
  // cantidad: cuantas naves | separacion: segundos entre una y otra
  // y: altura de la primera (0 = arriba, 1 = abajo)
  // yPaso: cuanto cambia la altura de cada nave siguiente
  // velFondo: velocidad del fondo
  const oleadas = [
    { tiempo: 3,  tipo: "acechador", cantidad: 3, separacion: 0.7, y: 0.20, yPaso: 0.30, velFondo: 60 },
    { tiempo: 9,  tipo: "demonio",   cantidad: 4, separacion: 0.6, y: 0.15, yPaso: 0.20, velFondo: 80 },
    { tiempo: 15, tipo: "hechicero", cantidad: 2, separacion: 1.5, y: 0.30, yPaso: 0.40, velFondo: 80 },
    { tiempo: 19, tipo: "acechador", cantidad: 4, separacion: 0.5, y: 0.10, yPaso: 0.25, velFondo: 100 },
    { tiempo: 26, tipo: "demonio",   cantidad: 6, separacion: 0.4, y: 0.10, yPaso: 0.15, velFondo: 120 },
    { tiempo: 34, tipo: "hechicero", cantidad: 1, separacion: 0,   y: 0.50, velFondo: 100 },
    { tiempo: 34, tipo: "acechador", cantidad: 5, separacion: 0.5, y: 0.85, yPaso: -0.15 },
    // JEFE FINAL
    { tiempo: 46, tipo: "jefe",      cantidad: 1, separacion: 0,   y: 0.50, velFondo: 100 },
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
  let segmentos = [];     // los cuadritos de la barra de vida del jefe
  let cara = null;        // la carita del jefe (aparece junto con el)

  // ---------- HUD ----------
  const marcador = add([
    text("OLEADA 0/" + oleadas.length, 8),
    pos(10, 10),
    color(0.7, 0.8, 1),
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
      text("NIVEL 4", 20),
      pos(width() / 2, height() / 2 - 25),
      origin("center"),
    ]),
    add([
      text("ALERTA ROJA", 10),
      pos(width() / 2, height() / 2 + 2),
      origin("center"),
      color(1, 0.4, 0.4),
    ]),
    add([
      text("Atento a los avisos!", 8),
      pos(width() / 2, height() / 2 + 22),
      origin("center"),
      color(0.8, 0.8, 0.8),
    ]),
  ];
  let cartelVisible = true;

  // ---------- Ayudas ----------
  // Cuanto hay que escalar un sprite para que se vea con cierta altura
  function escalaPara(alto, altoFrame) {
    return (height() * alto) / altoFrame;
  }

  // Quita un enemigo (y su aviso si todavia lo tiene)
  function eliminar(e) {
    if (e.muerto) {
      return;   // ya lo habiamos quitado
    }
    e.muerto = true;
    if (e.aviso) {
      destroy(e.aviso);
      e.aviso = null;
    }
    destroy(e);
    vivos--;
  }

  // Cuando una bala del jugador toque a un enemigo, llama a:
  //   recibirGolpe(enemigo)
  function recibirGolpe(e) {
    e.vida--;

    // El jefe: se apaga un cuadrito de su barra de vida
    if (e.esJefe && e.vida >= 0 && segmentos[e.vida]) {
      destroy(segmentos[e.vida]);
    }

    if (e.vida <= 0) {
      if (e.esJefe && cara) {
        cara.frame = 5;   // cara con los ojos cerrados
      }
      eliminar(e);
    }
  }

  //Crear enemigos 

  // ACECHADOR: aparece en el borde, avisa con una franja roja
  // parpadeando y luego embiste a toda velocidad por esa fila.
  function crearAcechador(y) {
    const c = TIPOS4.acechador;
    const esc = escalaPara(c.alto, c.altoF);
    const grosor = height() * 0.12;

    const franja = add([
      rect(width(), grosor),
      pos(0, y - grosor / 2),
      color(1, 0.1, 0.1, 0.3),
    ]);

    add([
      sprite(c.sprite),
      pos(width() - (c.anchoF * esc) / 2 - 10, y),
      origin("center"),
      scale(esc),
      "enemigo",
      "acechador",
      {
        vida: c.vida,
        esJefe: false,
        muerto: false,
        t: 0,
        ancho: c.anchoF * esc,
        etapa: "aviso",
        aviso: franja,
        yFranja: y - grosor / 2,
      },
    ]);
    vivos++;
  }

  // DEMONIO: aparece en el borde con un "!" parpadeando y luego
  // se lanza en diagonal (hacia abajo si estaba arriba, y al reves).
  function crearDemonio(y) {
    const c = TIPOS4.demonio;
    const esc = escalaPara(c.alto, c.altoF);
    const altoPantalla = height() * c.alto;

    let direccion = 1;
    if (y > height() / 2) {
      direccion = -1;
    }

    const marca = add([
      text("!", 24),
      pos(width() - 30, y - altoPantalla),
      origin("center"),
      color(1, 0.3, 0.2),
    ]);

    add([
      sprite(c.sprite),
      pos(width() - (c.anchoF * esc) / 2 - 10, y),
      origin("center"),
      scale(esc),
      "enemigo",
      "demonio",
      {
        vida: c.vida,
        esJefe: false,
        muerto: false,
        t: 0,
        ancho: c.anchoF * esc,
        etapa: "aviso",
        aviso: marca,
        yMarca: y - altoPantalla,
        dir: direccion,
      },
    ]);
    vivos++;
  }

  // HECHICERO: entra, flota arriba y abajo y de vez en cuando
  // se detiene a cargar un hechizo (esa es su senal de aviso).
  function crearHechicero(y, indice) {
    const c = TIPOS4.hechicero;
    const esc = escalaPara(c.alto, c.altoF);

    let direccionY = 1;
    if (indice % 2 === 1) {
      direccionY = -1;
    }

    add([
      sprite(c.sprite),
      pos(width() + c.anchoF * esc, y),
      origin("center"),
      scale(esc),
      "enemigo",
      "hechicero",
      {
        vida: c.vida,
        esJefe: false,
        muerto: false,
        t: 0,
        ancho: c.anchoF * esc,
        etapa: "entrando",
        paradaX: width() * 0.86 - (indice % 2) * width() * 0.08,
        dirY: direccionY,
        tDisparo: rand(0.5, 1.5),
        lanzando: false,
        tCast: 0,
        tTajo: 0,
        tEstancia: 0,
      },
    ]);
    vivos++;
  }

  // CRIA: la lanza el jefe en su ultima fase
  function crearCria(x, y, angulo) {
    const esc = escalaPara(CRIA4.alto, CRIA4.altoF);
    const vel = width() * 0.35;

    add([
      sprite(CRIA4.sprite),
      pos(x, y),
      origin("center"),
      scale(esc),
      "enemigo",
      "cria",
      {
        vida: CRIA4.vida,
        esJefe: false,
        muerto: false,
        ancho: CRIA4.anchoF * esc,
        dx: -Math.cos(angulo) * vel,
        dy: Math.sin(angulo) * vel,
      },
    ]);
    vivos++;
  }

  // JEFE: gigante. Entra, se queda al fondo y ataca en 3 fases.
  function crearJefe() {
    const esc = escalaPara(JEFE4.alto, JEFE4.altoF);
    const ancho = JEFE4.anchoF * esc;

    add([
      sprite(JEFE4.sprite),
      pos(width() + ancho / 2, height() / 2),
      origin("center"),
      scale(esc),
      "enemigo",
      "jefe",
      {
        vida: JEFE4.vida,
        esJefe: true,
        muerto: false,
        t: 0,
        ancho: ancho,
        etapa: "entrando",
        paradaX: width() - ancho / 2 - 10,
        tMov: 0,
        fase: 1,
        tAbanico: 2,
        tEmbestida: 4,
        tPicado: 4,
        tCrias: 3,
      },
    ]);
    vivos++;

    // Barra de vida: un cuadrito por cada punto de vida
    const barraAncho = width() * 0.34;
    const inicioX = width() * 0.40;
    const segAncho = barraAncho / JEFE4.vida;
    for (let i = 0; i < JEFE4.vida; i++) {
      segmentos.push(
        add([
          rect(segAncho - 1, 8),
          pos(inicioX + i * segAncho, 12),
          color(1, 0.35, 0.35),
        ])
      );
    }

    // Carita del jefe, junto a la barra
    const tamCara = height() * 0.12;
    cara = add([
      sprite("cara4"),
      pos(inicioX - tamCara - 6, 6),
      scale(tamCara / 144),
    ]);
  }

  // ---------- Disparos ----------

  // Disparo del hechicero: 3 balas rapidas en abanico
  function dispararHechicero(e) {
    const angulos = [-0.25, 0, 0.25];
    const vel = width() * 0.4;

    for (let i = 0; i < angulos.length; i++) {
      const a = angulos[i];
      add([
        sprite("balaAzul"),
        pos(e.pos.x - e.ancho / 2, e.pos.y),
        origin("center"),
        "balaEnemiga",
        {
          dx: -Math.cos(a) * vel,
          dy: Math.sin(a) * vel,
        },
      ]);
    }
  }

  // Abanico del jefe: 5 o 7 balas segun la fase
  function abanicoJefe(j) {
    const n = JEFE4.balas[j.fase];
    const vel = width() * 0.33;

    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 0.18;
      add([
        sprite("balaVerde"),
        pos(j.pos.x - j.ancho * 0.35, j.pos.y),
        origin("center"),
        "balaEnemiga",
        {
          dx: -Math.cos(a) * vel,
          dy: Math.sin(a) * vel,
        },
      ]);
    }
  }

  // ---------- PRUEBA TEMPORAL ----------
  // Como todavia no hay jugador:
  //   G = le pega un tiro a un enemigo normal
  //   J = le pega un tiro al jefe
  // Borra esto cuando exista el jugador.
  let golpeDePrueba = false;
  let golpeAlJefe = false;
  keyPress("g", () => {
    golpeDePrueba = true;
  });
  keyPress("j", () => {
    golpeAlJefe = true;
  });

  action("enemigo", (e) => {
    if (golpeDePrueba && !e.esJefe) {
      golpeDePrueba = false;
      recibirGolpe(e);
    } else if (golpeAlJefe && e.esJefe) {
      golpeAlJefe = false;
      recibirGolpe(e);
    }
  });

  // ---------- Comportamiento: ACECHADOR ----------
  action("acechador", (e) => {
    if (e.muerto) {
      return;
    }
    e.t += dt();

    if (e.etapa === "aviso") {
      // Espera moviendo los tentaculos mientras la franja parpadea
      e.frame = Math.floor(e.t * 8) % 9;
      if (Math.floor(e.t * 12) % 2 === 0) {
        e.aviso.pos.y = e.yFranja;
      } else {
        e.aviso.pos.y = -500;   // la sacamos de la pantalla = "apagada"
      }

      if (e.t > 0.9) {
        e.etapa = "embiste";
        destroy(e.aviso);
        e.aviso = null;
        e.t = 0;
      }
    } else {
      // Embestida: cruza toda la pantalla muy rapido
      e.move(-width() * 0.8, 0);
      e.frame = 9 + (Math.floor(e.t * 16) % 6);

      if (e.pos.x < -e.ancho) {
        eliminar(e);
      }
    }
  });

  // ---------- Comportamiento: DEMONIO ----------
  action("demonio", (e) => {
    if (e.muerto) {
      return;
    }
    e.t += dt();

    if (e.etapa === "aviso") {
      e.frame = Math.floor(e.t * 10) % 6;
      if (Math.floor(e.t * 12) % 2 === 0) {
        e.aviso.pos.y = e.yMarca;
      } else {
        e.aviso.pos.y = -500;
      }

      if (e.t > 0.7) {
        e.etapa = "pica";
        destroy(e.aviso);
        e.aviso = null;
        e.t = 0;
      }
    } else {
      // Se lanza en diagonal con la boca abierta
      e.move(-width() * 0.4, e.dir * height() * 0.45);
      e.frame = 6 + (Math.floor(e.t * 14) % 6);

      if (e.pos.x < -e.ancho || e.pos.y < -80 || e.pos.y > height() + 80) {
        eliminar(e);
      }
    }
  });

  // ---------- Comportamiento: HECHICERO ----------
  action("hechicero", (e) => {
    if (e.muerto) {
      return;
    }
    e.t += dt();

    if (e.etapa === "entrando") {
      e.move(-width() * 0.5, 0);
      e.frame = 9 + (Math.floor(e.t * 12) % 6);   // corre
      if (e.pos.x <= e.paradaX) {
        e.etapa = "flota";
      }
    } else if (e.etapa === "flota") {
      e.tEstancia += dt();

      if (!e.lanzando) {
        // Flota rapido arriba y abajo
        e.move(0, e.dirY * height() * 0.3);
        if (e.pos.y < height() * 0.12) {
          e.dirY = 1;
        }
        if (e.pos.y > height() * 0.88) {
          e.dirY = -1;
        }
        if (e.tTajo > 0) {
          // Un instante despues de disparar se ve el tajo
          e.tTajo -= dt();
          if (e.tTajo > 0.1) {
            e.frame = 24;
          } else {
            e.frame = 25;
          }
        } else {
          e.frame = Math.floor(e.t * 8) % 9;   // quieto
        }

        e.tDisparo -= dt();
        if (e.tDisparo <= 0) {
          e.lanzando = true;
          e.tCast = 0;
        }
      } else {
        // Se detiene y levanta la espada (cuadros 17 a 23): es el aviso
        e.tCast += dt();
        e.frame = 17 + Math.min(6, Math.floor(e.tCast * 9));

        if (e.tCast >= 0.75) {
          dispararHechicero(e);
          e.lanzando = false;
          e.tTajo = 0.2;
          e.tDisparo = 1.8;
        }
      }

      // Despues de 11 segundos se va
      if (e.tEstancia > 11) {
        e.etapa = "saliendo";
      }
    } else {
      e.move(-width() * 0.6, 0);
      e.frame = 9 + (Math.floor(e.t * 12) % 6);   // corre
      if (e.pos.x < -e.ancho) {
        eliminar(e);
      }
    }
  });

  // ---------- Comportamiento: CRIA ----------
  action("cria", (e) => {
    if (e.muerto) {
      return;
    }
    e.move(e.dx, e.dy);
    if (e.pos.x < -e.ancho || e.pos.y < -80 || e.pos.y > height() + 80) {
      eliminar(e);
    }
  });

  // ---------- Comportamiento: JEFE ----------
  action("jefe", (j) => {
    if (j.muerto) {
      return;
    }
    j.t += dt();

    // Que fase toca segun la vida que le queda
    let fase = 1;
    if (j.vida <= JEFE4.vida * 2 / 3) {
      fase = 2;
    }
    if (j.vida <= JEFE4.vida / 3) {
      fase = 3;
    }
    if (fase !== j.fase) {
      j.fase = fase;
      marcador.text = "JEFE: FASE " + fase;
      velocidadFondo = JEFE4.velFondo[fase];
    }

    // La carita cambia segun la vida
    if (cara) {
      const proporcion = j.vida / JEFE4.vida;
      if (proporcion > 0.75) {
        cara.frame = 0;
      } else if (proporcion > 0.5) {
        cara.frame = 1;
      } else if (proporcion > 0.25) {
        cara.frame = 4;
      } else {
        cara.frame = 2;
      }
    }

    if (j.etapa === "entrando") {
      j.move(-width() * 0.25, 0);
      if (j.pos.x <= j.paradaX) {
        j.etapa = "lucha";
      }
    } else {
      // Sube y baja despacio (mas rapido en cada fase)
      j.tMov += dt() * (0.8 + fase * 0.4);
      j.pos.y = height() / 2 + Math.sin(j.tMov) * height() * 0.1;

      // Ataque 1: abanico de balas
      j.tAbanico -= dt();
      if (j.tAbanico <= 0) {
        abanicoJefe(j);
        j.tAbanico = JEFE4.abanico[fase];
      }

      // Ataque 2: un acechador embiste por una fila al azar (con aviso)
      j.tEmbestida -= dt();
      if (j.tEmbestida <= 0) {
        crearAcechador(rand(0.1, 0.9) * height());
        j.tEmbestida = JEFE4.embestida[fase];
      }

      // Ataque 3 (fase 2 y 3): un demonio se lanza (con aviso)
      if (JEFE4.picado[fase] > 0) {
        j.tPicado -= dt();
        if (j.tPicado <= 0) {
          crearDemonio(rand(0.1, 0.9) * height());
          j.tPicado = JEFE4.picado[fase];
        }
      }

      // Ataque 4 (fase 3): lanza 3 crias
      if (JEFE4.crias[fase] > 0) {
        j.tCrias -= dt();
        if (j.tCrias <= 0) {
          crearCria(j.pos.x - j.ancho * 0.3, j.pos.y, -0.5);
          crearCria(j.pos.x - j.ancho * 0.3, j.pos.y, 0);
          crearCria(j.pos.x - j.ancho * 0.3, j.pos.y, 0.5);
          j.tCrias = JEFE4.crias[fase];
        }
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
      const y = height() * (ol.y + ap.indice * (ol.yPaso || 0));

      if (ap.primera) {
        if (ol.tipo === "jefe") {
          marcador.text = "JEFE: FASE 1";
        } else {
          marcador.text = "OLEADA " + (ap.oleada + 1) + "/" + oleadas.length;
        }
        if (ol.velFondo !== undefined) {
          velocidadFondo = ol.velFondo;
        }
      }

      if (ol.tipo === "acechador") {
        crearAcechador(y);
      } else if (ol.tipo === "demonio") {
        crearDemonio(y);
      } else if (ol.tipo === "hechicero") {
        crearHechicero(y, ap.indice);
      } else if (ol.tipo === "jefe") {
        crearJefe();
      }
      siguiente++;
    }

    // Fin del nivel: ya aparecieron todas y no queda ninguna
    if (!terminado && siguiente >= apariciones.length && vivos <= 0) {
      terminado = true;
      velocidadFondo = 10;
      add([
        text("NIVEL 4 COMPLETADO", 16),
        pos(width() / 2, height() / 2),
        origin("center"),
      ]);
      add([
        text("ENTER = Volver al inicio", 8),
        pos(width() / 2, height() / 2 + 25),
        origin("center"),
        color(0.7, 0.8, 1),
      ]);
    }
  });

  keyPress("r", () => {
    go("nivel4");
  });
  keyPress("escape", () => {
    go("inicio");
  });
  keyPress("enter", () => {
    if (terminado) {
      go("inicio");
    }
  });
});

// ============================================
// ARRANQUE
// Va al final del ultimo archivo de niveles que se carga.
// (Ya se quito de nivel3.js.)
// ============================================
start("inicio");