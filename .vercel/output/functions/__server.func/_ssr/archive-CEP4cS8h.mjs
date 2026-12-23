//#region node_modules/.nitro/vite/services/ssr/assets/archive-CEP4cS8h.js
function opensFromTheStart(pub) {
	return pub.section === "revistas" || pub.section === "humor" || pub.section === "cultura";
}
var sections = [
	{
		id: "capital",
		title: "Diarios de Buenos Aires",
		kicker: "Ciudad"
	},
	{
		id: "interior",
		title: "Interior",
		kicker: "Provincias"
	},
	{
		id: "revistas",
		title: "Revistas",
		kicker: "El mostrador"
	},
	{
		id: "humor",
		title: "Humor e historieta",
		kicker: "Sátira"
	},
	{
		id: "cultura",
		title: "Cultura",
		kicker: "Letras y oficios"
	},
	{
		id: "siglo",
		title: "Siglo XIX",
		kicker: "Hemeroteca vieja"
	},
	{
		id: "oficial",
		title: "Oficial",
		kicker: "El Estado en papel"
	}
];
var tagFilters = [
	{
		id: "todos",
		label: "Todo"
	},
	{
		id: "diarios",
		label: "Diarios"
	},
	{
		id: "revistas",
		label: "Revistas"
	},
	{
		id: "humor",
		label: "Humor"
	},
	{
		id: "cultura",
		label: "Cultura"
	},
	{
		id: "interior",
		label: "Interior"
	},
	{
		id: "historicos",
		label: "Siglo XIX"
	},
	{
		id: "oficial",
		label: "Oficial"
	}
];
var publications = [
	{
		slug: "pagina-12",
		name: "Página/12",
		masthead: "Página/12",
		aka: [
			"pagina 12",
			"pagina12",
			"lanata"
		],
		city: "Buenos Aires",
		years: "1987–2009",
		from: 1987,
		to: 2009,
		dated: true,
		editions: 18608,
		rhythm: "Diario",
		blurb: "Desde el primer número, el 26 de mayo de 1987, hasta fines de 2009.",
		note: "El archivo corta en 2009. No está el diario de hoy.",
		query: "collection:Pagina-12-collection",
		collections: ["Pagina-12-collection"],
		cover: "BNA_S001207768_20070706N06705",
		section: "capital",
		tags: ["diarios"],
		featured: true
	},
	{
		slug: "cronica",
		name: "Crónica",
		masthead: "Crónica",
		aka: [
			"cronica",
			"diario cronica",
			"el diario de la tarde"
		],
		city: "Buenos Aires",
		years: "1963–2002",
		from: 1963,
		to: 2002,
		dated: true,
		editions: 3e4,
		rhythm: "Diario",
		blurb: "El tabloide porteño, desde el 29 de julio de 1963. Varias ediciones por día.",
		note: "El buscador de Archive informa 30.000 piezas: puede ser el total o el tope del índice.",
		query: "collection:diario_cronica_buenos_aires",
		collections: ["diario_cronica_buenos_aires"],
		cover: "DiarioCronicaBuenosAires20000826_6",
		section: "capital",
		tags: ["diarios"],
		featured: true
	},
	{
		slug: "critica",
		name: "Crítica",
		masthead: "Crítica",
		aka: [
			"critica",
			"botana",
			"diario critica"
		],
		city: "Buenos Aires",
		years: "1914–1956",
		from: 1914,
		to: 1956,
		dated: true,
		editions: 15138,
		rhythm: "Diario",
		blurb: "El diario de Natalio Botana: policiales, política y la ciudad de los años 20 y 30.",
		query: "collection:diario-critica-buenos-aires",
		collections: ["diario-critica-buenos-aires"],
		cover: "BNA_S001181802_19291005N05828",
		section: "capital",
		tags: ["diarios"],
		featured: true
	},
	{
		slug: "la-prensa",
		name: "La Prensa",
		masthead: "La Prensa",
		aka: ["prensa", "jose c paz"],
		city: "Buenos Aires",
		years: "1857–1928",
		from: 1857,
		to: 1928,
		dated: true,
		editions: 14781,
		rhythm: "Diario",
		blurb: "Una de las grandes colecciones del siglo XIX y principios del XX.",
		note: "Las fechas salen de la ficha de Archive. La Prensa de Paz se fundó en 1869: algún ejemplar anterior puede estar mal datado.",
		query: "collection:la-prensa",
		collections: ["la-prensa"],
		cover: "la-prensa",
		section: "capital",
		tags: ["diarios", "historicos"],
		featured: true
	},
	{
		slug: "la-razon",
		name: "La Razón",
		masthead: "La Razón",
		aka: ["razon", "la razon"],
		city: "Buenos Aires",
		years: "1918–1937",
		from: 1918,
		to: 1937,
		dated: true,
		editions: 813,
		rhythm: "Diario",
		blurb: "Tanda parcial del vespertino porteño, no la colección completa.",
		query: "collection:la-razon-1917",
		collections: ["la-razon-1917"],
		cover: "la-razon-1917-5826",
		section: "capital",
		tags: ["diarios"]
	},
	{
		slug: "la-nacion",
		name: "La Nación",
		masthead: "La Nación",
		aka: ["nacion", "mitre"],
		city: "Buenos Aires",
		years: "1919",
		from: 1919,
		to: 1919,
		dated: true,
		editions: 76,
		rhythm: "Diario",
		blurb: "En Archive.org, de La Nación, solo quedó este año.",
		badge: "solo 1919",
		query: "collection:la-nacion",
		collections: ["la-nacion"],
		cover: "la-nacion-1918-72",
		section: "capital",
		tags: ["diarios"]
	},
	{
		slug: "el-argentino",
		name: "El Argentino",
		masthead: "El Argentino",
		aka: ["union civica"],
		city: "Buenos Aires",
		years: "1890–1893",
		from: 1890,
		to: 1893,
		dated: true,
		editions: 599,
		rhythm: "Diario",
		blurb: "Órgano de la Unión Cívica, en los años del noventa.",
		query: "collection:El_Argentino",
		collections: ["El_Argentino"],
		cover: "BNA_S001184874_18910820N0071",
		section: "capital",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "diario-de-la-tarde",
		name: "Diario de la Tarde",
		masthead: "Diario de la Tarde",
		aka: ["la tarde"],
		city: "Argentina",
		years: "1831–1900",
		from: 1831,
		to: 1900,
		dated: true,
		editions: 6610,
		rhythm: "Diario",
		blurb: "Colección larga bajo ese nombre. Puede mezclar más de una cabecera.",
		query: "collection:Diario_de_la_Tarde",
		collections: ["Diario_de_la_Tarde"],
		cover: "BNA_S001183417_18380511N2057",
		section: "capital",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "cronica-rosario",
		name: "Crónica",
		masthead: "Crónica",
		aka: ["cronica rosario"],
		city: "Rosario",
		years: "1947–1976",
		from: 1947,
		to: 1976,
		dated: true,
		editions: 6655,
		rhythm: "Diario",
		blurb: "No es el tabloide porteño: es el Crónica de Rosario.",
		badge: "Rosario",
		query: "collection:diario_cronica_rosario",
		collections: ["diario_cronica_rosario"],
		cover: "DiarioCronicaRosario19720302",
		section: "interior",
		tags: ["diarios", "interior"]
	},
	{
		slug: "el-litoral",
		name: "El Litoral",
		masthead: "El Litoral",
		aka: [
			"litoral",
			"litorial",
			"santa fe"
		],
		city: "Santa Fe",
		years: "1930–1979",
		from: 1930,
		to: 1979,
		dated: true,
		editions: 12913,
		rhythm: "Diario",
		blurb: "El diario santafesino. En el archivo figura como «El Litorial».",
		note: "Hay dos tandas subidas por separado. Algún día puede aparecer dos veces.",
		query: "(collection:diarioellitorial OR collection:diario_el_litoral)",
		collections: ["diarioellitorial", "diario_el_litoral"],
		cover: "DiarioElLitoral19480325",
		section: "interior",
		tags: ["diarios", "interior"]
	},
	{
		slug: "democracia",
		name: "Democracia",
		masthead: "Democracia",
		aka: ["democracia rosario"],
		city: "Rosario",
		years: "1924–1959",
		from: 1924,
		to: 1959,
		dated: true,
		editions: 4186,
		rhythm: "Diario",
		blurb: "Diario Democracia de Rosario, según los identificadores del archivo.",
		query: "collection:diario-democracia",
		collections: ["diario-democracia"],
		cover: "DiarioDemocraciaRosario19381010",
		section: "interior",
		tags: ["diarios", "interior"]
	},
	{
		slug: "diario-santa-fe",
		name: "Diario Santa Fe",
		masthead: "Santa Fe",
		aka: ["diario santa fe"],
		city: "Santa Fe",
		years: "1911–1933",
		from: 1911,
		to: 1933,
		dated: true,
		editions: 4156,
		rhythm: "Diario",
		blurb: "El Diario Santa Fe de las primeras décadas del siglo XX.",
		note: "Dos tandas del archivo se leen juntas. Puede haber repeticiones.",
		query: "(collection:diariosantafe OR collection:diario_santa_fe)",
		collections: ["diariosantafe", "diario_santa_fe"],
		cover: "DiarioSantaFe19310109",
		section: "interior",
		tags: ["diarios", "interior"]
	},
	{
		slug: "el-civico",
		name: "El Cívico",
		masthead: "El Cívico",
		aka: ["civico", "salta"],
		city: "Salta",
		years: "1900–1901",
		from: 1900,
		to: 1901,
		dated: true,
		editions: 531,
		rhythm: "Diario",
		blurb: "Vespertino de la Unión Cívica en Salta.",
		query: "collection:El_Civico",
		collections: ["El_Civico"],
		cover: "BNA_S001185185_19010329N2648",
		section: "interior",
		tags: [
			"diarios",
			"interior",
			"historicos"
		]
	},
	{
		slug: "caras-y-caretas",
		name: "Caras y Caretas",
		masthead: "Caras y Caretas",
		aka: [
			"caras",
			"caretas",
			"pellicer",
			"fray mocho"
		],
		city: "Buenos Aires",
		years: "1898–1939",
		from: 1898,
		to: 1939,
		dated: true,
		editions: 2121,
		rhythm: "Semanario",
		blurb: "La revista que inventó el magazine argentino. Casi la colección entera.",
		query: "collection:revista-caras-y-caretas-argentina",
		collections: ["revista-caras-y-caretas-argentina"],
		cover: "Caras_y_Caretas_Buenos_Aires_1936-09-12_N_1980",
		section: "revistas",
		tags: ["revistas", "historicos"],
		featured: true
	},
	{
		slug: "mundo-argentino",
		name: "Mundo Argentino",
		masthead: "Mundo Argentino",
		aka: ["haynes"],
		city: "Buenos Aires",
		years: "desde 1911",
		from: 1911,
		to: 1960,
		dated: false,
		editions: 1241,
		rhythm: "Revista",
		blurb: "Magazine de la editorial Haynes. Muchos números no traen fecha en la ficha.",
		query: "collection:mundo-argentino-sp",
		collections: ["mundo-argentino-sp"],
		cover: "RevistaMundoArgentino_1183",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "el-hogar",
		name: "El Hogar",
		masthead: "El Hogar",
		aka: ["hogar"],
		city: "Buenos Aires",
		years: "1917–1961",
		from: 1917,
		to: 1961,
		dated: true,
		editions: 262,
		rhythm: "Revista",
		blurb: "Una selección del semanario de Haynes, no la corrida completa.",
		query: "collection:el-hogar-mag-sp",
		collections: ["el-hogar-mag-sp"],
		cover: "RevistaElHogar_1190",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "radiolandia",
		name: "Radiolandia",
		masthead: "Radiolandia",
		aka: ["radio", "farandula"],
		city: "Buenos Aires",
		years: "1936–1942",
		from: 1936,
		to: 1942,
		dated: true,
		editions: 304,
		rhythm: "Revista",
		blurb: "Radio, cine y el star system porteño de esos años.",
		query: "collection:radiolandia",
		collections: ["radiolandia"],
		cover: "Radiolandia456",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "cine-argentino",
		name: "Cine Argentino",
		masthead: "Cine Argentino",
		aka: [
			"diaz",
			"antonio angel diaz",
			"semanario de cine"
		],
		city: "Buenos Aires",
		years: "1938–1942",
		from: 1938,
		to: 1942,
		dated: false,
		editions: 207,
		rhythm: "Semanario",
		blurb: "El semanario de Antonio Ángel Díaz. Del 12 de mayo de 1938 al 28 de mayo de 1942.",
		note: "Archive.org pone casi todas las fechas en el 1° de enero de 1938. El año del buscador no separa bien estos números.",
		query: "collection:cineargentino",
		collections: ["cineargentino"],
		cover: "CineArgentino001",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "cinegraf",
		name: "Cinegraf",
		masthead: "Cinegraf",
		aka: [
			"pessano",
			"carlos alberto pessano",
			"atlantida cine"
		],
		city: "Buenos Aires",
		years: "1932–1937",
		from: 1932,
		to: 1937,
		dated: false,
		editions: 67,
		rhythm: "Mensuario",
		blurb: "La revista de cine de Editorial Atlántida, dirigida por Carlos Alberto Pessano. De abril de 1932 a diciembre de 1937. Falta el número 15.",
		note: "Las fichas de Archive.org no traen la fecha. Está impresa en la tapa: el filtro por año no las recorta.",
		query: "identifier:RevistaCineGraf*",
		collections: [],
		cover: "RevistaCineGraf_001",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "atlantida",
		name: "Atlántida",
		masthead: "Atlántida",
		aka: ["atlantida"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1918,
		to: 1970,
		dated: false,
		editions: 193,
		rhythm: "Revista",
		blurb: "La revista de la editorial Atlántida. Las fichas casi no tienen fecha.",
		query: "collection:revista_atlantida",
		collections: ["revista_atlantida"],
		cover: "atlantida1245",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "fray-mocho",
		name: "Fray Mocho",
		masthead: "Fray Mocho",
		aka: ["fray"],
		city: "Buenos Aires",
		years: "cientos de números",
		from: 1912,
		to: 1940,
		dated: false,
		editions: 718,
		rhythm: "Revista",
		blurb: "El semanario popular que salió después de Caras y Caretas.",
		query: "collection:revista-fray-mocho",
		collections: ["revista-fray-mocho"],
		cover: "RevistaFrayMocho_100",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "intervalo",
		name: "Intervalo",
		masthead: "Intervalo",
		aka: ["fotonovela"],
		city: "Buenos Aires",
		years: "desde 1962",
		from: 1962,
		to: 1980,
		dated: false,
		editions: 43,
		rhythm: "Revista",
		blurb: "Fotonovelas. Una muestra chica, no la colección entera.",
		badge: "sueltos",
		query: "collection:intervalomagazine",
		collections: ["intervalomagazine"],
		cover: "IntervaloN115Obras",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "vea-y-lea",
		name: "Vea y Lea",
		masthead: "Vea y Lea",
		aka: ["vea"],
		city: "Buenos Aires",
		years: "años 50 y 60",
		from: 1950,
		to: 1965,
		dated: false,
		editions: 41,
		rhythm: "Revista",
		blurb: "El magazine de actualidades. Solo quedaron ejemplares sueltos.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:VeaYLea* OR title:\"Vea y Lea\" OR title:\"Vea Y Lea\")",
		collections: [],
		cover: "VeaYLeaN33514Abril1960",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "gente",
		name: "Gente",
		masthead: "Gente",
		aka: ["revista gente", "gente y la actualidad"],
		city: "Buenos Aires",
		years: "8 de abril de 1982",
		from: 1982,
		to: 1982,
		dated: true,
		editions: 1,
		rhythm: "Revista",
		blurb: "La revista de los viernes casi no fue subida. Quedó este número, en plena Guerra de Malvinas.",
		badge: "1 ejemplar",
		query: "identifier:revista-gente-872",
		collections: [],
		cover: "revista-gente-872",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "billiken",
		name: "Billiken",
		masthead: "Billiken",
		aka: ["infantil"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1941,
		to: 1972,
		dated: false,
		editions: 31,
		rhythm: "Revista",
		blurb: "La revista de los chicos. En el archivo hay una pila chica, no el siglo entero.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:billiken* OR identifier:Billiken*)",
		collections: [],
		cover: "billikenn273512junio1972",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "el-grafico",
		name: "El Gráfico",
		masthead: "El Gráfico",
		aka: [
			"grafico",
			"deportes",
			"futbol"
		],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1925,
		to: 1999,
		dated: false,
		editions: 48,
		rhythm: "Revista",
		blurb: "Fútbol y deporte. Números dispersos, de 1925 a los 90.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:elgrafico* OR identifier:el-grafico* OR identifier:ElGrafico*)",
		collections: [],
		cover: "el-grafico-n-4176-19-de-octubre-de-1999",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "leoplan",
		name: "Leoplán",
		masthead: "Leoplán",
		aka: ["leoplan"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1930,
		to: 1960,
		dated: false,
		editions: 38,
		rhythm: "Revista",
		blurb: "Cuentos y notas. Lo que alguien llegó a escanear.",
		badge: "sueltos",
		query: "mediatype:texts AND (title:\"Revista Leoplan\" OR title:\"Revista Leoplán\" OR identifier:RevistaLeoplan*)",
		collections: [],
		cover: "",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "goles",
		name: "Goles",
		masthead: "Goles",
		aka: ["futbol", "deportes"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1960,
		to: 1975,
		dated: false,
		editions: 17,
		rhythm: "Revista",
		blurb: "La revista de fútbol. Quedaron pocos números.",
		badge: "sueltos",
		query: "mediatype:texts AND (title:\"Goles N°\" OR title:\"Goles N\" OR identifier:goles-n*)",
		collections: [],
		cover: "",
		section: "revistas",
		tags: ["revistas"]
	},
	{
		slug: "don-quijote",
		name: "Don Quijote",
		masthead: "Don Quijote",
		aka: ["quijote", "sojo"],
		city: "Buenos Aires",
		years: "1884–1903",
		from: 1884,
		to: 1903,
		dated: true,
		editions: 1009,
		rhythm: "Semanario",
		blurb: "El semanario satírico de Eduardo Sojo. Casi completo.",
		query: "collection:Don_Quijote",
		collections: ["Don_Quijote"],
		cover: "BNA_S001184221_18850100NXXX",
		section: "humor",
		tags: ["humor", "historicos"]
	},
	{
		slug: "el-mosquito",
		name: "El Mosquito",
		masthead: "El Mosquito",
		aka: ["mosquito"],
		city: "Buenos Aires",
		years: "1864–1893",
		from: 1864,
		to: 1893,
		dated: true,
		editions: 991,
		rhythm: "Semanario",
		blurb: "Caricatura política del siglo XIX, semana por semana.",
		query: "collection:El_Mosquito",
		collections: ["El_Mosquito"],
		cover: "BNA_S001186398_18901116N1343",
		section: "humor",
		tags: ["humor", "historicos"]
	},
	{
		slug: "pbt",
		name: "PBT",
		masthead: "PBT",
		aka: ["p.b.t."],
		city: "Buenos Aires",
		years: "1904–1955",
		from: 1904,
		to: 1955,
		dated: true,
		editions: 980,
		rhythm: "Semanario",
		blurb: "Sátira ilustrada. Arranca cuando se apaga Don Quijote.",
		query: "collection:pbt-mag-buenosaires-sp",
		collections: ["pbt-mag-buenosaires-sp"],
		cover: "PBT_19071005N151",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "satiricon",
		name: "Satiricón",
		masthead: "Satiricón",
		aka: ["satiricon", "cascioli"],
		city: "Buenos Aires",
		years: "1973–1976",
		from: 1973,
		to: 1976,
		dated: false,
		editions: 29,
		rhythm: "Revista",
		blurb: "Una parte de la revista de Andrés Cascioli, no todos los números.",
		query: "collection:satiriconmagazine",
		collections: ["satiriconmagazine"],
		cover: "satiricon-n-24-enero-1976",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "rico-tipo",
		name: "Rico Tipo",
		masthead: "Rico Tipo",
		aka: ["divito"],
		city: "Buenos Aires",
		years: "años 40",
		from: 1944,
		to: 1950,
		dated: false,
		editions: 16,
		rhythm: "Revista",
		blurb: "Divito y compañía. Un puñado de números.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:rico-tipo* OR title:\"Rico Tipo\")",
		collections: [],
		cover: "rico-tipo-n-57-13-diciembre-1945",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "tia-vicenta",
		name: "Tía Vicenta",
		masthead: "Tía Vicenta",
		aka: [
			"tia vicenta",
			"landru",
			"ocester"
		],
		city: "Buenos Aires",
		years: "desde 1957",
		from: 1957,
		to: 1966,
		dated: false,
		editions: 25,
		rhythm: "Revista",
		blurb: "Landrú. Quedaron sobre todo números de la primera época.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:tia-vicenta* OR title:\"Tia Vicenta\" OR title:\"Tía Vicenta\")",
		collections: [],
		cover: "tia-vicenta-n-20-24-diciembre-1957",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "fierro",
		name: "Fierro",
		masthead: "Fierro",
		aka: ["historieta"],
		city: "Buenos Aires",
		years: "1984 y 2006",
		from: 1984,
		to: 2007,
		dated: false,
		editions: 102,
		rhythm: "Revista",
		blurb: "La historieta argentina, en las dos etapas de la revista.",
		query: "collection:fierromagazine",
		collections: ["fierromagazine"],
		cover: "fierro-n-13-septiembre-1985",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "el-tony",
		name: "El Tony",
		masthead: "El Tony",
		aka: ["tony", "historieta"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1950,
		to: 1981,
		dated: false,
		editions: 31,
		rhythm: "Revista",
		blurb: "Cuadernillos de historieta. Una muestra, no la editorial completa.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:el-tony* OR title:\"El Tony\")",
		collections: [],
		cover: "el-tony-color-n-1-febrero-1981",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "patoruzu",
		name: "Patoruzú",
		masthead: "Patoruzú",
		aka: ["patoruzu", "quinterno"],
		city: "Buenos Aires",
		years: "ejemplares sueltos",
		from: 1936,
		to: 1965,
		dated: false,
		editions: 34,
		rhythm: "Revista",
		blurb: "Quinterno: revistas y cuadernillos que andan sueltos en el archivo.",
		badge: "sueltos",
		query: "mediatype:texts AND (identifier:*patoruzu* OR identifier:*patoruzú*)",
		collections: [],
		cover: "andanzas-de-patoruzu-n-63-marzo-1962",
		section: "humor",
		tags: ["humor"]
	},
	{
		slug: "sur",
		name: "Sur",
		masthead: "Sur",
		aka: ["ocampo", "victoria ocampo"],
		city: "Buenos Aires",
		years: "1931–1952",
		from: 1931,
		to: 1952,
		dated: true,
		editions: 177,
		rhythm: "Revista",
		blurb: "La revista de Victoria Ocampo.",
		query: "collection:pub_sur",
		collections: ["pub_sur"],
		cover: "sur_march-april-1952_209-210",
		section: "cultura",
		tags: ["cultura", "revistas"]
	},
	{
		slug: "nosotros",
		name: "Nosotros",
		masthead: "Nosotros",
		aka: ["letras"],
		city: "Buenos Aires",
		years: "desde 1910",
		from: 1907,
		to: 1943,
		dated: false,
		editions: 66,
		rhythm: "Revista",
		blurb: "Letras, arte e ideas. Una parte de la revista mensual.",
		query: "collection:pub_nosotros",
		collections: ["pub_nosotros"],
		cover: "nosotros_1910-01_5_25",
		section: "cultura",
		tags: ["cultura", "revistas"]
	},
	{
		slug: "cursos-y-conferencias",
		name: "Cursos y conferencias",
		masthead: "Cursos",
		aka: ["colegio libre"],
		city: "Buenos Aires",
		years: "Colegio Libre",
		from: 1931,
		to: 1955,
		dated: false,
		editions: 193,
		rhythm: "Revista",
		blurb: "La revista del Colegio Libre de Estudios Superiores.",
		query: "collection:pub_cursos-y-conferencias-argentina",
		collections: ["pub_cursos-y-conferencias-argentina"],
		cover: "cursos-y-conferencias-argentina_february-march-1944_24_143-144",
		section: "cultura",
		tags: ["cultura"]
	},
	{
		slug: "nuestra-arquitectura",
		name: "Nuestra Arquitectura",
		masthead: "Nuestra Arquitectura",
		aka: ["arquitectura"],
		city: "Buenos Aires",
		years: "1936–1986",
		from: 1936,
		to: 1986,
		dated: true,
		editions: 431,
		rhythm: "Revista",
		blurb: "La revista del oficio: planos, obras y la ciudad que se estaba haciendo.",
		query: "collection:NUESTRA-ARQUITECTURA",
		collections: ["NUESTRA-ARQUITECTURA"],
		cover: "NUESTRA_ARQUITECTURA_numero_162_enero_1943",
		section: "cultura",
		tags: ["cultura", "revistas"]
	},
	{
		slug: "plus-ultra",
		name: "Plus Ultra",
		masthead: "Plus Ultra",
		aka: ["plusultra"],
		city: "Buenos Aires",
		years: "tomos encuadernados",
		from: 1916,
		to: 1930,
		dated: false,
		editions: 10,
		rhythm: "Revista",
		blurb: "El magazine de lujo de Caras y Caretas, en tomos de biblioteca.",
		badge: "tomos",
		query: "identifier:plusultra*",
		collections: [],
		cover: "plusultra03buenuoft",
		section: "cultura",
		tags: [
			"cultura",
			"revistas",
			"historicos"
		]
	},
	{
		slug: "gaceta-mercantil",
		name: "La Gaceta Mercantil",
		masthead: "La Gaceta Mercantil",
		aka: ["gaceta", "rosas"],
		city: "Buenos Aires",
		years: "1823–1852",
		from: 1823,
		to: 1852,
		dated: true,
		editions: 8202,
		rhythm: "Diario",
		blurb: "El diario de la época de Rosas. Miles de días seguidos.",
		query: "collection:La_Gaceta_Mercantil",
		collections: ["La_Gaceta_Mercantil"],
		cover: "BNA_S001196977_18510626N8289",
		section: "siglo",
		tags: ["diarios", "historicos"],
		featured: true
	},
	{
		slug: "the-standard",
		name: "The Standard",
		masthead: "The Standard",
		aka: [
			"standard",
			"ingles",
			"gibson"
		],
		city: "Buenos Aires",
		years: "1861–1897",
		from: 1861,
		to: 1897,
		dated: true,
		editions: 5222,
		rhythm: "Diario",
		blurb: "El diario en inglés de la comunidad británica de Buenos Aires.",
		badge: "en inglés",
		query: "collection:TheStandard_BuenosAires",
		collections: ["TheStandard_BuenosAires"],
		cover: "TheStandard_BuenosAires_18830110",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-lucero",
		name: "El Lucero",
		masthead: "El Lucero",
		aka: ["lucero"],
		city: "Buenos Aires",
		years: "1829–1833",
		from: 1829,
		to: 1833,
		dated: true,
		editions: 1129,
		rhythm: "Diario",
		blurb: "Diario porteño de los años de Rosas temprano.",
		query: "collection:El_Lucero",
		collections: ["El_Lucero"],
		cover: "BNA_S001186263_18330315N1014",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-argos",
		name: "El Argos de Buenos Ayres",
		masthead: "El Argos",
		aka: ["argos", "rivadavia"],
		city: "Buenos Aires",
		years: "1821–1825",
		from: 1821,
		to: 1825,
		dated: true,
		editions: 424,
		rhythm: "Diario",
		blurb: "El periódico de la época de Rivadavia, con la grafía de entonces.",
		query: "collection:El_Argos_de_Buenos_Ayres",
		collections: ["El_Argos_de_Buenos_Ayres"],
		cover: "BNA_S001184878_18240124N003",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-mercantil",
		name: "El Mercantil",
		masthead: "El Mercantil",
		aka: ["mercantil"],
		city: "Buenos Aires",
		years: "1872–1874",
		from: 1872,
		to: 1874,
		dated: true,
		editions: 854,
		rhythm: "Diario",
		blurb: "Diario de intereses generales, tres años del setenta.",
		query: "collection:El_Mercantil",
		collections: ["El_Mercantil"],
		cover: "BNA_S001186346_18721204N276",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "il-maldicente",
		name: "Il Maldicente",
		masthead: "Il Maldicente",
		aka: ["italiano", "maldicente"],
		city: "Buenos Aires",
		years: "1876–1891",
		from: 1876,
		to: 1891,
		dated: true,
		editions: 812,
		rhythm: "Periódico",
		blurb: "Prensa en italiano de la colectividad de Buenos Aires.",
		badge: "en italiano",
		query: "collection:Il_Maldicente",
		collections: ["Il_Maldicente"],
		cover: "BNA_S001192648_18810116N0054",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-orden",
		name: "El Orden",
		masthead: "El Orden",
		aka: ["orden", "santa fe"],
		city: "Santa Fe",
		years: "1928–1955",
		from: 1928,
		to: 1955,
		dated: true,
		editions: 7745,
		rhythm: "Diario",
		blurb: "El diario de Santa Fe, día por día, en el archivo.",
		badge: "Santa Fe",
		query: "collection:diarioelorden",
		collections: ["diarioelorden"],
		cover: "DiarioElOrden19501030",
		section: "interior",
		tags: ["diarios", "interior"]
	},
	{
		slug: "gazeta-de-buenos-ayres",
		name: "Gazeta de Buenos-Ayres",
		masthead: "Gazeta",
		aka: [
			"gazeta",
			"gaceta de buenos ayres",
			"moreno"
		],
		city: "Buenos Aires",
		years: "1810–1821",
		from: 1810,
		to: 1821,
		dated: true,
		editions: 529,
		rhythm: "Periódico",
		blurb: "La gazeta de la Revolución de Mayo y los años que siguieron.",
		query: "collection:jcbargentinagazeta",
		collections: ["jcbargentinagazeta"],
		cover: "gazetadebue1206181ram",
		section: "siglo",
		tags: ["diarios", "historicos"],
		featured: true
	},
	{
		slug: "comercio-del-plata",
		name: "Comercio del Plata",
		masthead: "Comercio del Plata",
		aka: ["comercio plata"],
		city: "Buenos Aires",
		years: "1859–1860",
		from: 1859,
		to: 1860,
		dated: true,
		editions: 95,
		rhythm: "Diario",
		blurb: "El diario de Florencio Varela, en los años que el archivo tiene enteros.",
		query: "identifier:ComercioDelPlata_BuenosAires*",
		collections: [],
		cover: "ComercioDelPlata_BuenosAires_18591025",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-siglo",
		name: "El Siglo",
		masthead: "El Siglo",
		aka: ["siglo"],
		city: "Buenos Aires",
		years: "1862–1863",
		from: 1862,
		to: 1863,
		dated: true,
		editions: 145,
		rhythm: "Diario",
		blurb: "Diario porteño de los primeros años de la década del sesenta.",
		query: "identifier:ElSiglo_BuenosAires*",
		collections: [],
		cover: "ElSiglo_BuenosAires_18621114",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "del-independiente",
		name: "Del Independiente",
		masthead: "Del Independiente",
		aka: ["el independiente 1816"],
		city: "Buenos Aires",
		years: "1816–1817",
		from: 1816,
		to: 1817,
		dated: true,
		editions: 1,
		rhythm: "Semanario",
		blurb: "Arrancó como El Independiente y a los pocos números cambió el nombre.",
		query: "identifier:elindependiente00unkn_0",
		collections: [],
		cover: "elindependiente00unkn_0",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "desenganador",
		name: "Desengañador gauchi-político",
		masthead: "Desengañador",
		aka: ["desenganador", "gauchi"],
		city: "Buenos Aires",
		years: "1820–1822",
		from: 1820,
		to: 1822,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Periódico gauchesco y político de los años de la anarquía.",
		query: "identifier:desengaadorgauch00cast",
		collections: [],
		cover: "desengaadorgauch00cast",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-censor",
		name: "El Censor",
		masthead: "El Censor",
		aka: ["censor"],
		city: "Buenos Aires",
		years: "1812",
		from: 1812,
		to: 1812,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Periódico de la década de la independencia, leído en el texto.",
		query: "identifier:elcensor00unkn_0",
		collections: [],
		cover: "elcensor00unkn_0",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-correo-de-las-provincias",
		name: "El Correo de las Provincias",
		masthead: "El Correo",
		aka: ["correo de las provincias"],
		city: "Buenos Aires",
		years: "1822–1823",
		from: 1822,
		to: 1823,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Correo político de las provincias, en un tomo del archivo.",
		query: "identifier:elcorreodelaspro00unkn",
		collections: [],
		cover: "elcorreodelaspro00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-desengano",
		name: "El Desengaño",
		masthead: "El Desengaño",
		aka: ["desengano"],
		city: "Buenos Aires",
		years: "1816",
		from: 1816,
		to: 1816,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Periódico de 1816, con el texto ya leído.",
		query: "identifier:eldesengao00unkn",
		collections: [],
		cover: "eldesengao00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-granizo",
		name: "El Granizo",
		masthead: "El Granizo",
		aka: ["granizo"],
		city: "Buenos Aires",
		years: "1827",
		from: 1827,
		to: 1827,
		dated: true,
		editions: 1,
		rhythm: "Diario",
		blurb: "Diario político, literario y comercial de 1827.",
		query: "identifier:elgranizodiariop00unkn",
		collections: [],
		cover: "elgranizodiariop00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-grito-del-sud",
		name: "El Grito del Sud",
		masthead: "El Grito del Sud",
		aka: ["grito del sud", "grito del sur"],
		city: "Buenos Aires",
		years: "1812–1813",
		from: 1812,
		to: 1813,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Periódico de la revolución, con la grafía de la época.",
		query: "identifier:elgritodelsud00unkn",
		collections: [],
		cover: "elgritodelsud00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-independiente",
		name: "El Independiente",
		masthead: "El Independiente",
		aka: ["independiente 1815"],
		city: "Buenos Aires",
		years: "1815",
		from: 1815,
		to: 1815,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "El Independiente de 1815, distinto del semanario que salió al año siguiente.",
		query: "identifier:elindependiente00unkn",
		collections: [],
		cover: "elindependiente00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-nacional-1824",
		name: "El Nacional",
		masthead: "El Nacional",
		aka: ["nacional 1824"],
		city: "Buenos Aires",
		years: "1824–1826",
		from: 1824,
		to: 1826,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "El Nacional de la época de Rivadavia, en el tomo que hay digitalizado.",
		query: "identifier:elnacional00unkn",
		collections: [],
		cover: "elnacional00unkn",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "el-redactor-de-la-asamblea",
		name: "El Redactor de la Asamblea",
		masthead: "El Redactor",
		aka: ["redactor", "asamblea del año xiii"],
		city: "Buenos Aires",
		years: "1813–1815",
		from: 1813,
		to: 1815,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Las sesiones de la Asamblea del Año XIII.",
		query: "identifier:elredactordelaas00arge",
		collections: [],
		cover: "elredactordelaas00arge",
		section: "siglo",
		tags: [
			"diarios",
			"historicos",
			"oficial"
		]
	},
	{
		slug: "la-guardia-vendida",
		name: "La Guardia Vendida",
		masthead: "La Guardia Vendida",
		aka: ["centinela", "traicion descubierta"],
		city: "Buenos Aires",
		years: "1822",
		from: 1822,
		to: 1822,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "La Guardia vendida por el Centinela y la traición descubierta por el Oficial.",
		query: "identifier:laguardiavendida00cast",
		collections: [],
		cover: "laguardiavendida00cast",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "la-matrona",
		name: "La Matrona Comentadora",
		masthead: "La Matrona",
		aka: ["matrona"],
		city: "Buenos Aires",
		years: "1821–1822",
		from: 1821,
		to: 1822,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Comentaba a los otros periodistas de la ciudad.",
		query: "identifier:lamatronacomenta00cast",
		collections: [],
		cover: "lamatronacomenta00cast",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "paralipomenon",
		name: "Paralipomenón del Teofilantrópico",
		masthead: "Paralipomenón",
		aka: ["teofilantropico", "paralipomenon"],
		city: "Buenos Aires",
		years: "1821–1822",
		from: 1821,
		to: 1822,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Suplemento satírico. Las entregas no traen fecha impresa.",
		query: "identifier:paralipmenondels00cast",
		collections: [],
		cover: "paralipmenondels00cast",
		section: "siglo",
		tags: [
			"diarios",
			"historicos",
			"humor"
		]
	},
	{
		slug: "el-perseguido",
		name: "El Perseguido",
		masthead: "El Perseguido",
		aka: ["perseguido", "anarquista"],
		city: "Buenos Aires",
		years: "1897–1902",
		from: 1897,
		to: 1902,
		dated: true,
		editions: 1,
		rhythm: "Periódico",
		blurb: "Periódico anarquista porteño, en el tomo que hay en el archivo.",
		query: "identifier:ElPerseguidoBuenosAires",
		collections: [],
		cover: "ElPerseguidoBuenosAires",
		section: "siglo",
		tags: ["diarios", "historicos"]
	},
	{
		slug: "boletin-oficial",
		name: "Boletín Oficial",
		masthead: "Boletín Oficial",
		aka: [
			"boletin",
			"oficial",
			"leyes",
			"decretos"
		],
		city: "Argentina",
		years: "1893–2016",
		from: 1893,
		to: 2016,
		dated: true,
		editions: 56316,
		rhythm: "Diario",
		blurb: "Leyes, decretos y avisos. La colección más grande del mostrador.",
		query: "collection:boletinoficialdelarepublicaargentina",
		collections: ["boletinoficialdelarepublicaargentina"],
		cover: "Boletin_Oficial_Republica_Argentina_1ra_seccion_2007-11-05",
		section: "oficial",
		tags: ["oficial", "diarios"]
	},
	{
		slug: "boletin-educacion",
		name: "Consejo Nacional de Educación",
		masthead: "El Monitor",
		aka: ["educacion", "monitor de la educacion"],
		city: "Argentina",
		years: "1887–1975",
		from: 1887,
		to: 1975,
		dated: false,
		editions: 89,
		rhythm: "Boletín",
		blurb: "Boletines y memoria escolar del Consejo Nacional de Educación.",
		query: "collection:boletin-del-consejo-nacional-de-educacion",
		collections: ["boletin-del-consejo-nacional-de-educacion"],
		cover: "educacincomnenl05arggoog",
		section: "oficial",
		tags: ["oficial", "cultura"]
	}
];
var bySlug = new Map(publications.map((p) => [p.slug, p]));
var byCollection = /* @__PURE__ */ new Map();
for (const pub of publications) for (const id of pub.collections) byCollection.set(id, pub);
function getPublication(slug) {
	return bySlug.get(slug);
}
function publicationForIssue(title, collections) {
	for (const id of collections) {
		const hit = byCollection.get(id);
		if (hit) return hit;
	}
	const hay = norm(title);
	return [...publications].sort((a, b) => b.name.length - a.name.length).find((p) => p.name.length >= 5 && hay.includes(norm(p.name)));
}
function editionSum() {
	return publications.reduce((sum, pub) => sum + pub.editions, 0);
}
function formatCount(n) {
	return new Intl.NumberFormat("es-AR").format(n);
}
function norm(value) {
	return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
var SECTION_TYPE = {
	capital: "Diarios",
	interior: "Interior",
	revistas: "Revistas",
	humor: "Humor",
	cultura: "Cultura",
	siglo: "Siglo XIX",
	oficial: "Oficial"
};
function publicationType(issue) {
	if (issue.pubSlug?.startsWith("ahira:") || issue.id.startsWith("ahira:")) return "Ahira";
	const pub = publicationForIssue(issue.title, issue.collections);
	if (pub) return SECTION_TYPE[pub.section];
	return issue.pubName ? "Ahira" : "Otras";
}
function readYear(value) {
	const raw = typeof value === "number" && Number.isFinite(value) ? String(Math.trunc(value)) : typeof value === "string" ? value : "";
	return /^(18|19|20)\d{2}$/.test(raw) ? raw : "";
}
function yearSpan(from, until) {
	const start = readYear(from);
	const end = readYear(until);
	if (!start && !end) return "";
	if (!start || !end || start === end) return start || end;
	return `[${Math.min(Number(start), Number(end))} TO ${Math.max(Number(start), Number(end))}]`;
}
function cleanSpan(value) {
	if (!value) return "";
	if (/^(18|19|20)\d{2}$/.test(value)) return value;
	const range = /^\[((?:18|19|20)\d{2}) TO ((?:18|19|20)\d{2})\]$/.exec(value);
	if (!range) return "";
	return Number(range[1]) <= Number(range[2]) ? value : `[${range[2]} TO ${range[1]}]`;
}
function yearHit(value, span) {
	if (!span) return true;
	const year = value?.match(/^(18|19|20)\d{2}/)?.[0];
	if (!year) return false;
	const range = /^\[(\d{4}) TO (\d{4})\]$/.exec(span);
	if (!range) return year === span;
	const found = Number(year);
	return found >= Number(range[1]) && found <= Number(range[2]);
}
function readPage(value) {
	const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 1;
	if (!Number.isFinite(n)) return 1;
	return Math.min(200, Math.max(1, Math.floor(n)));
}
function readOrder(value) {
	if (value === "newest" || value === "oldest" || value === "type") return value;
	return "";
}
function dayStamp(value) {
	const iso = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (!iso) return 0;
	const month = Number(iso[2]);
	const day = Number(iso[3]);
	if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
	return Number(iso[1]) * 1e4 + month * 100 + day;
}
function compactStamp(value) {
	const match = value?.match(/(18|19|20)(\d{2})(\d{2})(\d{2})/);
	if (!match) return 0;
	return dayStamp(`${match[1]}${match[2]}-${match[3]}-${match[4]}`);
}
var MONTH_NUMBER = {
	enero: 1,
	febrero: 2,
	marzo: 3,
	abril: 4,
	mayo: 5,
	junio: 6,
	julio: 7,
	agosto: 8,
	septiembre: 9,
	setiembre: 9,
	octubre: 10,
	noviembre: 11,
	diciembre: 12
};
function spanishStamp(value) {
	if (!value) return 0;
	const match = value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/(\d{1,2})(?:\s+de)?\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de)?\s+((?:18|19|20)\d{2})/);
	if (!match) return 0;
	const day = Number(match[1]);
	const month = MONTH_NUMBER[match[2]];
	const year = Number(match[3]);
	if (!month || day < 1 || day > 31) return 0;
	return year * 1e4 + month * 100 + day;
}
function printedStamp(extra) {
	return compactStamp(extra) || spanishStamp(extra);
}
function formatStamp(stamp) {
	const year = Math.floor(stamp / 1e4);
	const month = Math.floor(stamp % 1e4 / 100);
	const day = stamp % 100;
	if (month < 1 || month > 12 || day < 1 || day > 31) return String(year);
	return new Intl.DateTimeFormat("es-AR", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC"
	}).format(new Date(Date.UTC(year, month - 1, day)));
}
function isNewYearPlaceholder(date) {
	return !!date && /^(?:18|19|20)\d{2}-01-01/.test(date);
}
function dateStamp(date, extra) {
	const printed = printedStamp(extra);
	if (printed) return printed;
	if (isNewYearPlaceholder(date)) return 0;
	const precise = dayStamp(date);
	if (precise) return precise;
	const month = date?.match(/^(\d{4})-(\d{2})$/);
	if (month && Number(month[2]) >= 1 && Number(month[2]) <= 12) return Number(month[1]) * 1e4 + Number(month[2]) * 100 + 1;
	if (date && /^(18|19|20)\d{2}$/.test(date)) return Number(date) * 1e4 + 100 + 1;
	return 0;
}
function compareDates(a, b, direction) {
	const left = dateStamp(a.date, `${a.id} ${a.title}`);
	const right = dateStamp(b.date, `${b.id} ${b.title}`);
	if (!left && !right) {
		const byTitle = a.title.localeCompare(b.title, "es");
		return direction === "oldest" ? byTitle : -byTitle;
	}
	if (!left || !right) return left ? -1 : 1;
	if (left !== right) return direction === "oldest" ? left - right : right - left;
	return a.title.localeCompare(b.title, "es");
}
var TYPE_RANK = {
	Diarios: 0,
	Interior: 1,
	Revistas: 2,
	Humor: 3,
	Cultura: 4,
	"Siglo XIX": 5,
	Oficial: 6,
	Ahira: 7,
	Otras: 8
};
function compareByOrder(order) {
	return (a, b) => {
		if (order === "type") {
			const rank = (TYPE_RANK[publicationType(a)] ?? 9) - (TYPE_RANK[publicationType(b)] ?? 9);
			if (rank) return rank;
			const name = (a.pubName || "").localeCompare(b.pubName || "", "es");
			if (name) return name;
			return compareDates(a, b, "newest");
		}
		return compareDates(a, b, order);
	};
}
function orderItems(result, order) {
	if (!order || !result.ok) return result;
	return {
		...result,
		items: [...result.items].sort(compareByOrder(order))
	};
}
function coverUrl(id) {
	return `https://archive.org/services/img/${encodeURIComponent(id)}`;
}
function detailsUrl(id) {
	return `https://archive.org/details/${encodeURIComponent(id)}`;
}
function embedUrl(id, page, query) {
	const base = `https://archive.org/embed/${encodeURIComponent(id)}`;
	const term = searchFragment(query);
	const parts = [];
	if (page != null && Number.isFinite(page) && page >= 0) parts.push("page", `n${Math.floor(page)}`);
	parts.push("mode", "1up");
	if (term) parts.push("search", term);
	return `${base}#${parts.join("/")}`;
}
function searchFragment(query) {
	const term = query?.replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
	if (term.length < 2) return "";
	return encodeURIComponent(term).replace(/%20/g, "+");
}
function collectionNames(query) {
	const parts = query.replace(/[()]/g, " ").split(/\s+OR\s+/i).map((part) => part.trim()).filter(Boolean);
	if (!parts.length) return null;
	const names = [];
	for (const part of parts) {
		const match = /^collection:([A-Za-z0-9_-]+)$/.exec(part);
		if (!match) return null;
		names.push(match[1]);
	}
	return names;
}
function sharesNoteIndex(query) {
	return collectionNames(query) !== null || /^identifier:[A-Za-z0-9_-]+\*?$/.test(query);
}
function searchParts(raw) {
	const trimmed = raw.replace(/[“”„‟«»]/g, "\"").trim().slice(0, 80);
	const phrases = [];
	return {
		phrases,
		words: trimmed.replace(/"([^"]+)"/g, (_, phrase) => {
			const clean = phrase.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
			if (clean.length >= 2) phrases.push(clean);
			return " ";
		}).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((word) => word.length >= 2 && !/^(and|or|not)$/i.test(word)).slice(0, 6)
	};
}
function noteClause(raw) {
	const { phrases, words } = searchParts(raw);
	return [...phrases.map((phrase) => `"${phrase}"`), ...words].join(" ");
}
function pageLabel(page) {
	if (page == null || !Number.isFinite(page)) return null;
	if (page <= 0) return "Portada";
	return `Pág. ${page}`;
}
function sanitizeText(raw) {
	return raw.replace(/[+\-&|!(){}[\]^"~*?:\\/<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
function formatIssueDate(date, title, id) {
	const printed = printedStamp(`${id ?? ""} ${title ?? ""}`);
	if (printed) return formatStamp(printed);
	if (isNewYearPlaceholder(date)) return date.slice(0, 4);
	if (date && /^(18|19|20)\d{2}$/.test(date)) return date;
	const monthOnly = date?.match(/^((?:18|19|20)\d{2})-(\d{2})$/);
	if (monthOnly) {
		const year = Number(monthOnly[1]);
		const month = Number(monthOnly[2]);
		if (month >= 1 && month <= 12) return new Intl.DateTimeFormat("es-AR", {
			month: "long",
			year: "numeric",
			timeZone: "UTC"
		}).format(new Date(Date.UTC(year, month - 1, 1)));
	}
	const iso = date?.slice(0, 10);
	if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
		const [year, month, day] = iso.split("-").map(Number);
		if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return new Intl.DateTimeFormat("es-AR", {
			day: "numeric",
			month: "short",
			year: "numeric",
			timeZone: "UTC"
		}).format(new Date(Date.UTC(year, month - 1, day)));
	}
	const compact = title?.match(/(18|19|20)\d{2}(\d{2})(\d{2})/);
	if (compact) {
		const year = Number(compact[0].slice(0, 4));
		const month = Number(compact[2]);
		const day = Number(compact[3]);
		if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return new Intl.DateTimeFormat("es-AR", {
			day: "numeric",
			month: "short",
			year: "numeric",
			timeZone: "UTC"
		}).format(new Date(Date.UTC(year, month - 1, day)));
	}
	return title?.trim() || "Ejemplar";
}
//#endregion
export { yearSpan as A, sanitizeText as C, sharesNoteIndex as D, sections as E, tagFilters as O, readYear as S, searchParts as T, publicationForIssue as _, dateStamp as a, readOrder as b, embedUrl as c, getPublication as d, norm as f, pageLabel as g, orderItems as h, coverUrl as i, yearHit as k, formatCount as l, opensFromTheStart as m, collectionNames as n, detailsUrl as o, noteClause as p, compareByOrder as r, editionSum as s, cleanSpan as t, formatIssueDate as u, publicationType as v, searchFragment as w, readPage as x, publications as y };
