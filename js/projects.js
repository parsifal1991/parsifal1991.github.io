// A portfólió projektjei. Új projekt felvételéhez elég ide beírni egy új elemet.

export const STAGES = ['Tervezés', 'Fejlesztés', 'Működő változat', 'Kész'];

export const GAMES = [
  {
    id: 'holdbazis',
    demo: 'moon',
    artStyle: 'moon',
    stage: 2,
    title: 'Holdbázis',
    subtitle: '2D túlélő- és bázisépítő játék a Holdon',
    description: 'Nappal nyersanyagot bányászol, építkezel és gazdálkodsz, éjszaka pedig meg kell védened a bázist az egyre erősebb idegen hullámoktól.',
    cardArt: [['hb_turret', 'mid'], ['hb_brute', 'big'], ['hb_alien', 'mid'], ['hb_rover', 'mid']],
    highlights: [
      '10 perces nappal, 5 perces éjszakai támadási hullám',
      '7 építhető épület, fegyverkészítés pisztolytól ionágyúig',
      'Rover, hoverbike, barlangok, üvegház főzéssel',
    ],
    tags: ['Godot 4.6', 'GDScript', 'Adatvezérelt tervezés'],
    gallery: [
      ['hb_alien', 'Alap űrlény'], ['hb_brute', 'Kolosszus'], ['hb_rover', 'Rover'],
      ['hb_greenhouse', 'Üvegház'], ['hb_turret', 'Lövegtorony'], ['hb_rifle', 'Puska'],
    ],
    features: [
      'Nappal–éjszaka ciklus: 10 perces nappal, 5 perces éjszakai támadási hullám',
      'Bányászat (regolit, jég, fém) és építési menü 7 épülettel: olvasztó, gyengélkedő, reflektor, oxigéngenerátor, lövegtorony, fal, farm',
      'Fegyverkészítés: pisztolyból puska, sörétes és ionágyú',
      '5 űrlényfajta, amelyek éjszakáról éjszakára erősödnek',
      'Rover és hoverbike, 3 felfedezhető barlang ládákkal és kristályokkal',
      '10 elhunyt asztronauta naplóbejegyzései történetelemként',
      'Nagy üvegház ültetéssel, öntözéssel, betakarítással és főzési receptekkel',
    ],
    tech: [
      'Fegyverek és épületek Resource-fájlokban (.tres): sebzés, tűzgyorsaság, ár az Inspectorból hangolható',
      'Egyetlen közös Alien szkript minden űrlényfajtához, csak az exportált értékek térnek el',
      'Csontváz-rig alapú, végtagokra bontott űrhajós animáció',
      'Kódból generált hangeffektek (autoload)',
      'Saját UI téma, HUD, lebegő sebzésszámok, részecske-effektek',
    ],
    next: ['Játékmenet és nehézség finomhangolása', 'Mentés és több tartalom a barlangokba'],
    code: {
      file: 'scripts/game/alien.gd',
      source: `class_name Alien
extends CharacterBody2D
## Éjszakai földönkívüli. A játékost vagy a bázist támadja
## (amelyik közelebb van). Minden fajta ezt a szkriptet
## használja, csak más értékekkel.

@export var max_hp := 3.0
@export var speed := 110.0
@export_group("Erősödés éjszakánként")
@export var hp_per_night := 0.35
@export var speed_per_night := 5.0
@export_group("Repülés (lebegő)")
@export var flying := false

func setup(night: int) -> void:
	hp = max_hp + hp_per_night * (night - 1)
	speed += speed_per_night * (night - 1)`,
    },
  },
  {
    id: 'arnyekerdo',
    demo: 'forest',
    artStyle: 'forest',
    stage: 2,
    title: 'Árnyékerdő Túlélői',
    subtitle: 'Fantasy túlélő akciójáték (Vampire Survivors-stílus)',
    description: 'Élj túl 10 percet az egyre sűrűbb szörnyhullámok között, fejleszd a fegyvereidet, és győzd le a végén az Árnyéksárkányt.',
    cardArt: [['ae_hero_magus', 'mid'], ['ae_dragon_red', 'big'], ['ae_hero_lovag', 'mid'], ['ae_goblin', 'small']],
    highlights: [
      '4 választható hős saját kezdőfegyverrel',
      '8 fegyver 8 szintig, evolúciókkal (Tűzgolyó → Meteoreső)',
      'Vörös sárkány az 5., Árnyéksárkány a 10. percben',
    ],
    tags: ['Godot 4.6', 'GDScript', 'Roguelite', 'Játékegyensúly'],
    gallery: [
      ['ae_hero_lovag', 'Lovag'], ['ae_hero_magus', 'Varázslónő'], ['ae_hero_vadasz', 'Vadász'],
      ['ae_hero_pap', 'Pap'], ['ae_goblin', 'Goblin'], ['ae_dragon_red', 'Vörös sárkány'],
    ],
    features: [
      '4 választható hős (Lovag, Varázslónő, Vadász, Pap), mindegyik saját kezdőfegyverrel',
      '8 fegyver 8 szintig, mindegyiknek evolúcióval (pl. Tűzgolyó → Meteoreső, Jégnova → Örök tél)',
      '8 passzív tárgy (pl. Sárkányvér, Mitril páncél, Mágneskő)',
      '7 szörnyfajta, kincsesládát őrző elitek, denevér- és kísértetraj',
      'Ősök oltára: aranyért vett állandó fejlesztések, mentéssel',
      'Irányítás billentyűzettel, egérrel/érintéssel és gamepaddel',
    ],
    tech: [
      'Minden hangolható szám (hősök, szörnyek, hullámok, fegyverek, bolt) egy adatfájlban (data.gd)',
      'Szétválasztott logika: játékmenet, UI és hang külön szkriptben',
      'Kódból generált hangeffektek',
      'Saját, Inkscape-ben szerkeszthető SVG grafikák',
    ],
    next: ['Egyensúlyozás játéktesztek alapján', 'Több pálya és hős'],
    code: {
      file: 'scripts/data.gd',
      source: `# fegyverek: név, leírás, evolúciós pár és evolúció neve
"tuz": {"n": "Tűzgolyó", "d": "Robbanó tűzgolyó egy közeli ellenségre.",
        "evo": "tobb", "en": "Meteoreső"},
"jeg": {"n": "Jégnova", "d": "Táguló jéggyűrű, ami sebez és lelassít.",
        "evo": "pancel", "en": "Örök tél"},

# szörnyek: életerő, sebesség, sebzés, tapasztalatpont
"orc":  {"n": "Ork", "hp": 55.0, "spd": 56.0, "dmg": 14.0, "xp": 6},
"drag": {"n": "Vörös sárkány", "hp": 2600.0, "spd": 66.0, "boss": 1},`,
    },
  },
  {
    id: 'lovagos',
    artStyle: 'forest',
    stage: 1,
    title: 'Lovagos 2D RPG',
    subtitle: 'Akció-szerepjáték prototípus – az első Godot projektem',
    description: 'Felülnézetes 2D szerepjáték: egy lovaggal harcolsz az ellenséges harcosok ellen, tapasztalatot gyűjtesz és szintet lépsz.',
    cardArt: [['ae_hero_lovag', 'big'], ['ae_goblin', 'mid'], ['ae_goblin', 'small']],
    highlights: [
      'WASD mozgás, egérirányba mért támadás',
      'Észlelő, üldöző, majd visszatérő ellenségek',
      'Szintlépés, a támadási sebesség a szinttel nő',
    ],
    tags: ['Godot 4.6', 'Állapotgép', 'Útkeresés'],
    features: [
      'WASD mozgás, egérirányba mért támadás',
      'Ellenségek, akik észrevesznek, üldöznek, támadnak, majd visszatérnek',
      'Tapasztalatpont és szintlépés',
      'Halál-effekt, csempés pálya',
    ],
    tech: [
      'Állapotgép a játékosnak és az ellenségnek',
      'Animációk AnimationTree-vel, támadásirány BlendSpace2D-vel',
      'Ellenség-útkeresés NavigationAgent2D-vel',
      'Lazán csatolt rendszerek signalokkal',
      'Globális adatok autoloadban (PlayerData, LevelData)',
    ],
    next: ['Több ellenségtípus és pálya', 'Felszerelés és HUD'],
    note: 'Egy nyílt forrású Godot RPG starter kitre (MIT licenc) épül, a játékbeli grafikák a Pixel Frog „Tiny Swords” csomagjából származnak; a kártyán látható figurák illusztrációk.',
    code: {
      file: 'scenes/entities/enemies/enemy.gd',
      source: `func _physics_process(_delta: float) -> void:
	if state == State.DEAD or state == State.ATTACK:
		return
	if distance_to_player() <= attack_range:
		state = State.ATTACK
		attack()
	elif distance_to_player() <= aggro_range:
		state = State.CHASE
		move()
	elif global_position.distance_to(spawn_point) > 32:
		state = State.RETURN
		move()`,
    },
  },
  {
    id: 'lastsignal',
    artStyle: 'moon',
    stage: 1,
    title: 'Last Signal',
    subtitle: 'Holdi túlélőjáték Steamre – korai prototípus',
    description: 'Az utolsó túlélő a Holdon, a háttérben a haldokló Föld. Oxigénkorlátos expedíciók, idegen hullámok és egy rádióantenna, amin a családod üzen – de minden üzenet az idegeneket is odacsalja.',
    cardArt: [['hb_alien', 'mid'], ['hb_brute', 'big'], ['hb_alien', 'small']],
    highlights: [
      'Expedíció oxigénlimittel → visszatérés → minimális bázisépítés',
      'Minél erősebb az antenna, annál tisztább az üzenet – és annál több az idegen',
      'Két befejezés: válaszolsz-e a családodnak?',
    ],
    tags: ['Godot 4.6', 'Játéktervezés', 'Pixel art', 'Steam'],
    features: [
      'Felülnézetes 2D pixel art, egységes stílusban',
      'Survivors-stílusú harc: szintlépéskor fejlesztés választása',
      'Bázismodulok: oxigéngenerátor, fegyverállvány, napelem, rádióantenna',
      'Kb. 10 rádióüzenet, ami az antenna fejlesztésével egyre érthetőbb',
      'Képregényszerű intró, férfi/női hős, kiérdemelhető skinek',
      'Finálé: az antenna befejezése a legnagyobb hullám és egy főellenség alatt',
    ],
    tech: [
      'Saját játékterv-dokumentum: hurok, hatókör, tartalomlista',
      'Szűk, befejezhető hatókör: 1 térkép, 4 idegenfajta + 1 főellenség, 5–6 fegyver',
      'Ingyenes Steam-kiadás a cél, referenciamunkaként',
    ],
    next: ['Asset-csomagok kiválasztása', 'Játszható vertikális szelet', 'Steam-oldal előkészítése'],
  },
];

export const WEBSITES = [
  {
    id: 'tincs',
    featured: true,
    image: 'web_tincs',
    url: 'tincs/',
    address: 'parsifal1991.github.io/tincs',
    title: 'Tincs Fodrászat',
    subtitle: 'Időpontfoglaló termékprototípus fodrászszalonoknak',
    description: 'Szalon-weboldal online foglalással és admin nézettel. A cél egy kis csapattal is üzemeltethető termék, amit több szalonnak is el lehet adni.',
    highlights: [
      'Foglalás 5 lépésben: szolgáltatás → fodrász → nap → szabad időpontok → adatok',
      'Árlista, csapat-bemutató, elérhetőség',
      'Szalon admin: napra bontott foglalások, lemondással',
    ],
    tags: ['JavaScript', 'UX', 'Foglalási logika'],
    tech: [
      'Szabad időpontok számítása a szolgáltatás hossza és a fodrász beosztása alapján',
      'A foglalások mentődnek, így a szabad időpontok mindenkinek frissülnek',
      'Mobilra optimalizált, egyoszlopos foglalási folyamat',
    ],
    next: ['Valódi backend, e-mail/SMS értesítés', 'Több szalon kezelése egy rendszerben', 'Visszajelzés gyűjtése fodrászoktól'],
  },
  {
    id: 'feladatmuhely',
    image: 'web_feladat',
    url: 'feladatmuhely/',
    address: 'parsifal1991.github.io/feladatmuhely',
    title: 'Feladatműhely',
    subtitle: 'Gamifikált gyakorlóoldal 1–8. osztályosoknak',
    description: '5 tantárgy × 8 évfolyam × 10 feladatlap: 400 lap magyarázatokkal, avatárral és kiszabadítható állatkákkal.',
    highlights: ['Gyerekprofilok, ruha-jutalmak, állatkák', 'Írós mód, hibagyűjtő, kiejtés', 'Okoskönyv képletekkel és szabályokkal'],
    tags: ['JavaScript', 'Gamifikáció'],
    tech: ['Egyfájlos, szerver nélküli webalkalmazás', 'Profilok és jutalmak a gyerek eszközén mentve'],
    next: ['Saját domain', 'Fiókok és szinkronizálás több eszköz között'],
  },
  {
    id: 'azeroth',
    image: 'web_azeroth',
    url: 'azeroth/',
    address: 'parsifal1991.github.io/azeroth',
    title: 'Azeroth Kalauz',
    subtitle: 'Kétnyelvű rajongói kalauz a WoW: Foreverhez',
    description: 'Fajok, kasztok, buildek, tier lista és dungeon-kalauz, a játék hangulatát idéző dizájnnal.',
    highlights: ['Magyar/angol nyelvváltó', 'Tier list és buildek minden spechez', 'Faj–kaszt párosítások'],
    tags: ['HTML/CSS', 'JavaScript', 'i18n'],
    tech: ['Egyoldalas alkalmazás kliensoldali nyelvváltással'],
    next: ['Folyamatos bővítés új buildekkel'],
  },
];
