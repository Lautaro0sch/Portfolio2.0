// TODO lo que se lee en la web está aquí: cambia los textos sin tocar el 3D.
// Cada zona: titulo (etiqueta), palabras (onomatopeyas que saltan al entrar) y frases (lo que cuenta, una por clic).
export const REDES = [
  { id: "github", nombre: "GitHub", url: "https://github.com/lautarosch04" },
  { id: "linkedin", nombre: "LinkedIn", url: "https://www.linkedin.com/in/lautaro-schmitt-a683852a2/" },
  { id: "instagram", nombre: "Instagram", url: "https://www.instagram.com/lautaroschm/" },
  { id: "correo", nombre: "Correo", url: "mailto:lauti.schm@gmail.com" }
];

export const ZONAS = {
  trayectoria: {
    titulo: "Trayectoria",
    palabras: ["¡Clac clac!", "¡Bip!", "Tipeando…"],
    frases: [
      "Esta es mi trayectoria profesional y lo que he ido aprendiendo.",
      "UNNOX Group es mi nueva etapa como desarrollador: aquí sigo creciendo, creando aplicaciones en el día a día.",
      "En PPG Refinish Iberia fui trainee de Business Data Analytics: creé apps en Power Apps y dashboards de Power BI sobre ventas globales.",
      "También usé Databricks, Power Automate y Power Apps para tratar datos y ahorrar trabajo repetido."
    ],
    fotos: ["img/unnox.png", "img/ppg.png"], pies: ["UNNOX Group", "PPG Refinish Iberia"]
  },
  yo: {
    titulo: "Lautaro",
    palabras: ["¡Hey!", "¡Hola!", "Bla bla"],
    frases: [
      "¡Hola! Soy Lautaro Schmitt, desarrollador de aplicaciones y videojuegos.",
      "Todo lo que ha salido del cofre es un trozo de mi vida.",
      "Arrastra para moverte, acércate con la rueda o dos dedos y toca lo que quieras."
    ]
  },
  cofre: {
    titulo: "Mi cofre",
    palabras: ["¡Clin clin!", "¡Guau!", "¡Clonc!"],
    frases: ["Este cofre es mi vida: de dónde vengo, dónde estoy y lo que voy haciendo por el camino."]
  },
  argentina: {
    titulo: "Argentina",
    palabras: ["¡Goool!", "¡Che!", "¡Eeeh!", "¡Vamooo!"],
    frases: [
      "Nací en Argentina y me crie en un pueblo pequeño hasta los 18 años.",
      "Allí empezó todo: siempre me llamaron la atención la programación y el tratamiento de datos, y aprendía mirando tutoriales.",
      "A los 18 tomé una gran decisión: irme a Barcelona para convertir esa curiosidad en mi profesión."
    ],
    fotos: ["img/obelisco.jpg", "img/iguazu.jpg"], pies: ["Buenos Aires", "Iguazú"],
    creditos: ["Sking · CC BY-SA 4.0", "Tomfriedel · CC BY 3.0"]
  },
  catalunya: {
    titulo: "Catalunya",
    palabras: ["Ostres!", "Apa!", "Som-hi!", "Uaaau"],
    frases: [
      "Ahora vivo en Catalunya, y también hablo catalán.",
      "Vine a estudiar DAM, Desarrollo de Aplicaciones Multiplataforma, en el Institut l'Estatut.",
      "En PPG Refinish Iberia fui trainee de Business Data Analytics: creé apps en Power Apps y dashboards de Power BI sobre ventas globales.",
      "También usé Databricks para tratar los datos, y Power Automate y Power Apps para quitar trabajo repetido."
    ],
    fotos: ["img/sagrada.jpg", "img/montserrat.jpg"], pies: ["Barcelona", "Montserrat"],
    creditos: ["ProtoplasmaKid · CC BY 4.0", "Josep Renalias · CC BY-SA 3.0"]
  },
  estudios: {
    titulo: "Estudios",
    palabras: ["Mmm…", "¡Ajá!", "Fshh fshh", "¡Eureka!"],
    frases: [
      "Esto es lo que he estudiado hasta ahora.",
      "2020–2022. Bachillerato en Ciencias Naturales, Colegio Jesús de Nazareth, Buenos Aires.",
      "2023–2024. Bootcamp de desarrollo de videojuegos, seis meses en Educación IT, Buenos Aires.",
      "2024–2026. Grado superior en Desarrollo de Aplicaciones Multiplataforma (DAM), Institut l'Estatut, Barcelona.",
      "En 2027 comienzo Ingeniería Informática en la UOC, la Universitat Oberta de Catalunya."
    ],
    fotos: [], pies: []
  },
  mate: {
    titulo: "Sobre mí",
    palabras: ["Fsss…", "¡Ahhh!", "Glu glu", "Slurp"],
    frases: [
      "Un mate y te cuento qué sé hacer.",
      "Videojuegos con Unity y C#. Webs con HTML, CSS, TypeScript y JavaScript. Aplicaciones con Java, Kotlin y Python.",
      "Y datos: SQL, NoSQL, MariaDB, DAX, Power Query, Power BI, Snowflake, SharePoint, Power Automate y Power Apps.",
      "Hablo español, inglés y catalán. Lo que más me gusta es juntar tecnología y creatividad."
    ]
  },
  proyectos: {
    titulo: "Proyectos",
    palabras: ["¡Pop!", "Crunch", "¡Pop pop!", "¡Acción!"],
    frases: ["Bienvenido al cine: mis proyectos personales se proyectan en la pantalla. Elige uno y te cuento de qué va; si lo tocas otra vez, vas a su repositorio."]
  },
  telefono: {
    titulo: "Mis redes",
    palabras: ["¡Ring!", "Bip bip", "¡Aló!"],
    frases: ["No es el último modelo, pero funciona. Toca una app del teléfono y hablamos."]
  }
};

const dibujo = (fondo, s) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="${fondo}"/>${s}</svg>`);

export const PROYECTOS = [
  { id: "pokedex", nombre: "Pokédex App", img: "img/p3.jpg", tec: "Java, PokeAPI, Room",
    texto: "Pokédex para Android en Java, con los 151 Pokémon de Kanto: buscador, filtros por tipo, favoritos y caché offline. Arquitectura MVVM con Room.",
    repo: "https://github.com/lautarosch04/Pokedexapp" },
  { id: "netflix", nombre: "Netflix Dashboard", img: "img/p2.jpg", tec: "Python, Pandas",
    texto: "Dashboard interactivo del catálogo de Netflix con Python y Pandas: títulos por país, género, década y clasificación, con filtros para explorar los datos.",
    repo: "https://github.com/lautarosch04/NetflixDashboard" },
  { id: "circulos", nombre: "Juego de círculos", tec: "Python",
    img: dibujo("#fff3d6", '<circle cx="50" cy="54" r="28" fill="#e6392f"/><circle cx="100" cy="38" r="18" fill="#2b8fd0"/><circle cx="122" cy="74" r="10" fill="#f2b21b"/>'),
    texto: "Juego en Python con interfaz gráfica: haz clic en los círculos para sumar puntos. Cuantos más aciertas, más pequeños se hacen y más aparecen.",
    repo: "https://github.com/lautarosch04/JuegoCirculosPython" },
  { id: "retro", nombre: "Portfolio retro", img: "img/p1.jpg", tec: "HTML, CSS, JavaScript",
    texto: "Mi portfolio anterior, con estética de videojuego clásico.",
    repo: "https://github.com/lautarosch04/PortfolioPersonal" }
];