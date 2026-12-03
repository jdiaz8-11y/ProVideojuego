// ============================================
// NIVEL 1: DIMENSION CAOTICA
// Este archivo se carga DESPUES de infinity.js, asi que puede
// usar velocidadFondo que ya existe alli.
// Por ahora solo hay fondo y enemigos (el jugador viene despues).
// ============================================

// ---------- Sprites ----------
// Pack: Free Enemy Sprite Ships. Las hojas de los enemigos tienen
// 3 cuadros (sliceX: 3) que usamos para animar los propulsores.
loadSprite("enemigo1", IMG_ENEMIGO1, { sliceX: 3 });
loadSprite("enemigo2", IMG_ENEMIGO2, { sliceX: 3 });
loadSprite("balaAzul", IMG_BALA_AZUL);
loadSprite("balaVerde", IMG_BALA_VERDE);
loadSprite("laser", IMG_LASER);

// Fondo nuevo del nivel (la nebulosa morada, 1024 x 768).
// IMG_NEBULOSA viene del archivo imgNebulosa.js (cargalo antes que este).
loadSprite("nebulosaNivel1", IMG_NEBULOSA);

// ---------- Tipos de enemigo ----------
// ancho/alto: tamano de un cuadro | velocidad: pixeles por segundo
// disparo: segundos entre disparos | abanico: dispara 3 balas a la vez
// vida: cuantos tiros aguanta antes de morir
const TIPOS = {
  1: {
    sprite: "enemigo1", ancho: 60, alto: 50,
    velocidad: 80, disparo: 2.2,
    bala: "balaAzul", velBala: 170, abanico: false,
    vida: 1,
  },
  2: {
    sprite: "enemigo2", ancho: 64, alto: 60,
    velocidad: 50, disparo: 3,
    bala: "balaVerde", velBala: 140, abanico: true,
    vida: 5,
  },
};

// ============================================
// FONDO DEL NIVEL
// Ahora el fondo es la imagen de la nebulosa. La estiramos para que
// cubra toda la pantalla y le ponemos un velo oscuro encima para que
// las naves y las balas se vean bien.
// ============================================
// nombre: el sprite del fondo | anchoImg y altoImg: tamano de la imagen
function crearFondoNivel(nombre, anchoImg, altoImg) {
  // Usamos la escala mayor para que la imagen cubra toda la pantalla.
  const escalaFondo = Math.max(width() / anchoImg, height() / altoImg);

  add([
    sprite(nombre),
    pos(width() / 2, height() / 2),
    origin("center"),
    scale(escalaFondo),
  ]);

  // Velo oscuro (cambia el ultimo numero: 0 = nada, 1 = negro total)
  add([
    rect(width(), height()),
    pos(0, 0),
    color(0, 0, 0.1, 0.35),
  ]);
}

// ============================================
// FONDO EXTRA DEL NIVEL (parallax)
// Dos capas que se mueven por encima de la nebulosa:
//   - estrellas grandes
//   - rayitas de polvo (aun mas rapidas)
// Todas dependen de velocidadFondo, asi que cuando el nivel
// acelera o frena, todo el fondo lo hace en conjunto.
// ============================================
function crearParallaxNivel() {
  // Capa media: la misma imagen de estrellas, pero mas grande
  const escala = Math.max(width() / 272, height() / 160) * 1.6;
  const ancho = 272 * escala;
  const y = (height() - 160 * escala) / 2;

  for (let i = 0; i < 2; i++) {
    add([
      sprite("estrellas"),
      pos(i * ancho - ancho / 2, y),
      scale(escala),
      "capaMedia",
    ]);
  }

  action("capaMedia", (capa) => {
    capa.move(-velocidadFondo * 2.5, 0);
    if (capa.pos.x <= -ancho) {
      capa.pos.x += ancho * 2;
    }
  });

  // Capa cercana: rayitas de polvo. Las mas grandes van mas rapido.
  for (let i = 0; i < 45; i++) {
    const cercania = rand(0.5, 1.5);
    add([
      rect(2 + cercania * 6, 1),
      pos(rand(0, width()), rand(0, height())),
      color(0.6 + rand(0, 0.4), 0.7 + rand(0, 0.3), 1, 0.2 + cercania * 0.35),
      { cercania: cercania },
      "polvo",
    ]);
  }

  action("polvo", (p) => {
    p.move(-velocidadFondo * 5 * p.cercania, 0);
    if (p.pos.x < -20) {
      p.pos.x = width() + 20;
      p.pos.y = rand(0, height());
    }
  });
}

// ============================================
// ESCENA: NIVEL 1
// ============================================
scene("nivel1", () => {
  crearFondoNivel("nebulosaNivel1", 1024, 768);
  crearParallaxNivel();

  // ---------- Las oleadas ----------
  // tiempo: segundo del nivel en que empieza | tipo: 1 o 2
  // cantidad: cuantas naves | separacion: segundos entre una y otra
  // patron: "recto" = avanza en linea recta hacia la izquierda
  //         "jefe"  = entra, se detiene y se queda arriba y abajo
  //                   disparando (nunca se va)
  // y: altura de la primera nave (0 = arriba, 1 = abajo)
  // yPaso: cuanto baja cada nave siguiente (para hacer columnas)
  // velFondo: velocidad del fondo
  const oleadas = [
    { tiempo: 3,  tipo: 1, cantidad: 3, separacion: 1.2, patron: "recto", y: 0.30, velFondo: 20 },
    { tiempo: 10, tipo: 1, cantidad: 3, separacion: 1.2, patron: "recto", y: 0.70 },
    { tiempo: 17, tipo: 1, cantidad: 3, separacion: 0,   patron: "recto", y: 0.25, yPaso: 0.25, velFondo: 35 },
    { tiempo: 25, tipo: 1, cantidad: 4, separacion: 1,   patron: "recto", y: 0.50 },
    // JEFE: 2 naves del enemigo 2, una arriba y otra abajo
    { tiempo: 36, tipo: 2, cantidad: 2, separacion: 0,   patron: "jefe",  y: 0.30, yPaso: 0.40, velFondo: 10 },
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

  add([
    text("R = Reiniciar   ESC = Volver", 6),
    pos(width() / 2, height() - 10),
    origin("center"),
    color(0.5, 0.5, 0.5),
  ]);

  // Cartel de entrada (se quita a los 3 segundos)
  const cartel = [
    add([
      text("NIVEL 1", 20),
      pos(width() / 2, height() / 2 - 15),
      origin("center"),
    ]),
    add([
      text("DIMENSION CAOTICA", 10),
      pos(width() / 2, height() / 2 + 12),
      origin("center"),
      color(0.6, 0.7, 1),
    ]),
  ];
  let cartelVisible = true;

  // ---------- Crear un enemigo ----------
  function crearEnemigo(ol, indice) {
    const c = TIPOS[ol.tipo];
    const yBase = height() * (ol.y + indice * (ol.yPaso || 0));

    add([
      sprite(c.sprite),
      pos(width() + c.ancho, yBase),   // empieza justo fuera, a la derecha
      origin("center"),
      "enemigo",
      {
        tipo: ol.tipo,
        patron: ol.patron,
        indice: indice,
        vida: c.vida,                      // tiros que le quedan
        base: yBase,
        t: 0,                              // tiempo de vida
        tDisparo: rand(0.8, c.disparo),    // para que no disparen todos a la vez
        etapa: "entrando",                 // solo para el jefe
        tParada: 0,
        paradaX: width() * 0.75,           // donde se detienen los jefes
      },
    ]);
    vivos++;
  }

  // ---------- Disparo enemigo ----------
  function disparar(e) {
    const c = TIPOS[e.tipo];
    const angulos = c.abanico ? [-0.25, 0, 0.25] : [0];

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

  // ---------- Recibir un tiro ----------
  // Cuando una bala del jugador toque a un enemigo, llama a esta
  // funcion:  recibirGolpe(enemigo)
  // Le quita 1 de vida y, si llega a 0, lo destruye.
  function recibirGolpe(e) {
    e.vida--;
    if (e.vida <= 0) {
      destroy(e);
      vivos--;
    }
  }

  // PRUEBA TEMPORAL: como todavia no hay jugador, la tecla G
  // le pega un tiro a un enemigo. Borra esto cuando exista el jugador.
  let golpeDePrueba = false;
  keyPress("g", () => {
    golpeDePrueba = true;
  });

  // ---------- Comportamiento de los enemigos ----------
  action("enemigo", (e) => {
    const c = TIPOS[e.tipo];
    e.t += dt();

    // (prueba temporal) la tecla G golpea al primer enemigo que se revise
    if (golpeDePrueba) {
      golpeDePrueba = false;
      recibirGolpe(e);
      if (e.vida <= 0) {
        return;   // ya murio, no hay nada mas que hacer con el
      }
    }

    // Animacion de propulsores: cuadros 0, 1, 2, 1, 0, ...
    e.frame = [0, 1, 2, 1][Math.floor(e.t * 8) % 4];

    if (e.patron === "recto") {
      // Solo avanza hacia la izquierda
      e.move(-c.velocidad, 0);
    } else if (e.patron === "jefe") {
      if (e.etapa === "entrando") {
        // Avanza hasta su posicion y se detiene
        e.move(-c.velocidad * 1.6, 0);
        if (e.pos.x <= e.paradaX) {
          e.etapa = "quieta";
        }
      } else {
        // Ya no avanza ni retrocede: solo sube y baja, para siempre.
        // La nave de abajo (indice 1) se mueve al reves de la de arriba.
        e.tParada += dt();
        let sentido = 1;
        if (e.indice % 2 === 1) {
          sentido = -1;
        }
        e.pos.y = e.base + Math.sin(e.tParada * 1.5) * 60 * sentido;
      }
    }

    // Dispara solo cuando ya esta dentro de la pantalla
    if (e.pos.x < width() - 30 && e.pos.x > 40) {
      e.tDisparo -= dt();
      if (e.tDisparo <= 0) {
        disparar(e);
        e.tDisparo = c.disparo;
      }
    }

    // Si sale por la izquierda, lo quitamos
    if (e.pos.x < -c.ancho) {
      destroy(e);
      vivos--;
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
    // OJO: los jefes no se van solos, asi que este mensaje saldra
    // cuando el jugador pueda destruirlos (acuerdate de hacer
    // vivos-- cuando uno muera).
    if (!terminado && siguiente >= apariciones.length && vivos <= 0) {
      terminado = true;
      velocidadFondo = 10;
      add([
        text("NIVEL COMPLETADO", 16),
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
    go("nivel1");
  });
  keyPress("escape", () => {
    go("inicio");
  });

  // Pasar al nivel 2 cuando el nivel 1 ya termino
  keyPress("enter", () => {
    if (terminado) {
      go("nivel2");
    }
  });

  // PRUEBA TEMPORAL: la tecla 2 salta directo al nivel 2
  keyPress("2", () => {
    go("nivel2");
  });
});