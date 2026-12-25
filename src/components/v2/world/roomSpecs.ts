import * as F from "./pieces";
import type { Ctx } from "./pieces";
import type { Part } from "./Model";
import type { BoardSpec, Floor, View } from "./roomArt";

type V3 = [number, number, number];

/**
 * Ficha de cada sala. Los cuatro puestos no se mueven (cartel, mostrador, mesa
 * y puerta); la ficha dice qué hay en ellos y alrededor.
 *
 * `desk` y `talk` van en coordenadas del puesto: +x es tu derecha en el
 * mostrador y tu izquierda en la mesa. En el mostrador el personaje está en
 * z = -0,85; en la mesa, en z = 1,3. `decor` va en coordenadas de la sala.
 * Si se agrega o se mueve un objeto que se puede tocar, ajustar también
 * lib/roomFindsData.ts.
 */
export interface RoomSpec {
  floor: Floor;
  /** Pintura: pared del fondo y paredes laterales. */
  walls: [string, string];
  /** Listones de madera detrás del cartel. */
  slats?: boolean;
  view: View;
  board: BoardSpec;
  /** Mueble bajo el cartel. */
  under?: Part[];
  /** Cartel detrás de quien toma la prueba. */
  side?: BoardSpec;
  desk: Part[];
  talk: Part[];
  decor: Part[];
  /** Colores de los cuadros de las paredes que se ven en primera persona. */
  art: [string, string];
  /** Pantalla de las lámparas colgantes; sin color, no hay. */
  lamps?: string;
  /** Alguien más en la sala. */
  guest?: { at: V3; seated?: boolean; face: V3 };
}

/** Bajo la ventana, junto a la planta (pared izquierda), donde se apoya algo suelto y el rincón del fondo. */
const WINDOW: V3 = [2.15, 0, -2.7];
const LEFT: V3 = [-2.45, 0, -0.1];
const FREE: V3 = [0.72, 0, -0.95];
const CORNER: V3 = [-2.6, 0, -2.65];
const TOP = 0.735;

const credenza = (c: Ctx): Part[] => [...F.put([{ g: "soft", s: [2.1, 0.42, 0.34], at: [0, 0.21, 0], c: c.wood }, { s: [2.0, 0.02, 0.02], at: [0, 0.21, 0.175], c: c.woodDark }], [0, 0, 0])];
const deskChair = (c: Ctx, col?: string) => F.put(F.chair(c, col), [0, 0, -0.9]);
const talkChair = (c: Ctx, col?: string) => F.put(F.chair(c, col), [0, 0, 1.33], Math.PI);

/** Personajes sentados (la silla o el sofá los pone la ficha). */
export const SEATS: Record<string, { desk?: boolean; talk?: boolean } | undefined> = {
  "work-meetings": { desk: true, talk: true },
  "job-interview": { desk: true, talk: true },
  "health": { desk: true },
  "making-friends": { talk: true },
  "phone-calls": { desk: true, talk: true },
  "renting-home": { talk: true },
  "bank": { talk: true },
  "moving-home": { talk: true },
  "complaints": { talk: true },
  "first-date": { talk: true },
  "remote-work": { desk: true, talk: true },
};

export const ROOM_SPECS: Record<string, (c: Ctx) => RoomSpec> = {
  "work-meetings": (c) => ({
    floor: "wood",
    walls: [c.p.wall, c.p.wallSide],
    slats: true,
    view: "city",
    board: { kind: "slide", title: "Launch plan", rows: ["Agenda", "Deadline", "Budget"] },
    under: credenza(c),
    side: { kind: "notes", title: "" },
    desk: [...F.desk(c), ...F.put(F.monitor(c), [-0.47, TOP, -0.08], 0.45), ...F.put(F.mug(c, c.p.mint), [0.3, TOP, 0.2]), ...F.put(F.notebook(c), [0.02, TOP, 0.14], 0.15), ...F.put(F.lamp(c), [0.6, TOP, -0.2]), ...deskChair(c)],
    talk: [...F.table(c), ...F.put(F.laptop(c), [0.38, TOP, 0.12], Math.PI + 0.35), ...F.put(F.mug(c), [-0.36, TOP, 0.18]), ...F.put(F.mug(c, c.p.gold), [0.6, TOP, -0.24]), ...F.put(F.papers(c), [-0.12, TOP, -0.2]), ...talkChair(c)],
    decor: [
      ...F.put(F.plant(c), LEFT),
      ...F.put(F.cabinet(c), WINDOW),
      ...F.put(F.coffee(c), [1.7, 0.785, -2.7]),
      ...[c.p.gold, c.p.cobalt, c.p.mint].flatMap((m, i) => F.put(F.mug(c, m), [2.3 + i * 0.14, 0.785, -2.68])),
      ...F.put(F.chair(c), [0.72, 0, -0.82], 0.46),
      ...F.put(F.chair(c), [2.16, 0, -0.49], -Math.PI / 2),
    ],
    art: [c.p.cobalt, c.p.gold],
    lamps: c.p.gold,
    guest: { at: [2.12, 0, -0.47], seated: true, face: [0.7, 1, 0.2] },
  }),

  "job-interview": (c) => ({
    floor: "carpet",
    walls: [c.k("#dfe6f7", "#3a4486"), c.k("#c3cfec", "#303a78")],
    slats: true,
    view: "city",
    board: { kind: "poster", title: "Join our team", rows: ["We're hiring", "Marketing · Sales · Design"] },
    under: credenza(c),
    side: { kind: "notes", title: "", rows: ["CVs", "Interview", "Offer"] },
    desk: [...F.desk(c), ...F.put(F.monitor(c), [-0.47, TOP, -0.08], 0.45), ...F.put(F.phone(c, c.p.ink), [0.5, TOP, 0.05], -0.3), ...F.put(F.papers(c), [0.02, TOP, 0.12]), ...deskChair(c, c.p.rose)],
    talk: [...F.table(c, 1.35), ...F.put(F.papers(c, c.cream), [0.02, TOP, 0.12], Math.PI), ...F.put(F.tumbler(c), [-0.4, TOP, 0.05]), ...F.put(F.tumbler(c), [0.42, TOP, -0.22]), ...F.put(F.notebook(c, c.p.cobalt), [-0.3, TOP, -0.22], 0.2), ...talkChair(c, c.p.rose)],
    decor: [...F.put(F.plant(c), LEFT), ...F.put(F.shelves(c, 1.3, 0.85, "folders"), [2.15, 0, -2.78]), ...F.put(F.seats(c, 2, c.p.gold), [0.95, 0, -2.6]), ...F.put(F.floorLamp(c), CORNER)],
    art: [c.p.rose, c.p.gold],
    lamps: c.p.cobaltLight,
  }),

  shopping: (c) => ({
    floor: "tile",
    walls: [c.k("#ffe3dc", "#5a3a72"), c.k("#fbcfc6", "#4c3266")],
    view: "city",
    board: { kind: "poster", title: "SALE −50%", rows: ["New season", "T-shirts · Jackets · Shoes"], c: c.p.rose },
    under: F.put([...F.put(F.shoes(c, c.p.cobalt), [-0.6, 0.3, 0.02]), ...F.put(F.shoes(c, c.p.gold), [0, 0.3, 0.02]), ...F.put(F.shoes(c, c.p.mint), [0.6, 0.3, 0.02]), { g: "soft", s: [2.1, 0.3, 0.34], at: [0, 0.15, 0], c: c.white }], [0, 0, 0]),
    side: { kind: "poster", title: "Pay here", rows: ["Cash or card"], c: c.p.cobalt },
    desk: [...F.counter(c, c.p.rose), ...F.put(F.till(c), [-0.45, 0.83, -0.02], 0.25), ...F.put(F.bag(c), [0.5, 0.83, 0])],
    talk: [...F.table(c, 1.25, 0.72, c.white), ...F.put(F.clothes(c), [0.32, TOP, -0.02]), ...F.put(F.shoes(c), [-0.3, TOP, 0], 0.5), ...F.put(F.clothes(c), [0.0, TOP, 0.12])],
    decor: [...F.put(F.rack(c), [2.1, 0, -2.45]), ...F.put(F.mirror(c), [-2.75, 0, -0.35], Math.PI / 2), ...F.put(F.rack(c), [2.6, 0, -0.5], Math.PI / 2 + 0.05), ...F.put(F.plant(c, c.p.gold), CORNER)],
    art: [c.p.gold, c.p.rose],
    lamps: c.white,
  }),

  transport: (c) => ({
    floor: "tile",
    walls: [c.k("#d6efe6", "#24556a"), c.k("#bfe3d6", "#1f485c")],
    view: "city",
    board: { kind: "departures", title: "Departures", rows: ["09:15|City centre|On time", "09:22|Airport|Delayed", "09:40|Station Road|On time", "09:55|University|On time"] },
    side: { kind: "map", title: "Bus map" },
    desk: [...F.put(F.ticketMachine(c, c.p.mint), [0.92, 0, -0.75]), ...F.put(F.posts(c, 1.1), [-0.1, 0, 0.1])],
    talk: [...F.put(F.suitcase(c), [0.42, 0, 0.5], Math.PI + 0.4), ...F.put(F.bench(c, 1.3, c.p.gold), [-0.2, 0, 1.95], Math.PI)],
    decor: [...F.put(F.bench(c), [2.15, 0, -2.55]), ...F.put(F.bin(c), [1.2, 0, -2.6]), ...F.put(F.seats(c, 2, c.p.mint), [-2.65, 0, -0.1], Math.PI / 2), ...F.put(F.bin(c, c.p.cobalt), [2.7, 0, -0.9])],
    art: [c.p.mint, c.p.gold],
  }),

  airport: (c) => ({
    floor: "tile",
    walls: [c.k("#dbe7ff", "#2f3d86"), c.k("#c2d5fb", "#283573")],
    view: "runway",
    board: { kind: "departures", title: "Departures", rows: ["10:15|London|Gate 12", "10:40|Barcelona|Delayed", "11:05|New York|Gate 4", "11:30|Buenos Aires|Gate 9"] },
    side: { kind: "poster", title: "Check-in", rows: ["Passport ready, please"], c: c.p.cobalt },
    desk: [...F.counter(c, c.p.cobaltLight, 1.5, c.white), ...F.put(F.monitor(c), [-0.48, 0.83, 0], 0.4), ...F.put(F.notebook(c, c.k("#8a2f3f", "#a84a5c")), [0.1, 0.83, 0.12], 0.3), ...F.put(F.suitcase(c), [0.98, 0.02, 0.12], 0.2)],
    talk: [...F.put(F.posts(c, 1.3), [0, 0, 0.15]), ...F.put(F.trolley(c), [0.72, 0, 1.15], Math.PI - 0.7)],
    decor: [...F.put(F.seats(c, 3), [2.05, 0, -2.6]), ...F.put(F.suitcase(c, c.p.gold), [1.12, 0, -2.6]), ...F.put(F.seats(c, 2, c.p.cobaltDeep), [-2.65, 0, -0.1], Math.PI / 2), ...F.put(F.plant(c), CORNER)],
    art: [c.p.cobaltLight, c.p.rose],
  }),

  tourist: (c) => ({
    floor: "wood",
    walls: [c.k("#fff0cf", "#4a4180"), c.k("#fbe3ae", "#3f376f")],
    view: "sea",
    board: { kind: "map", title: "City map" },
    under: F.put([{ g: "soft", s: [2.1, 0.42, 0.3], at: [0, 0.21, 0], c: c.wood }, ...F.put(F.brochures(c), [-0.6, 0.42, 0.02]), ...F.put(F.brochures(c), [0.6, 0.42, 0.02])], [0, 0, 0]),
    side: { kind: "poster", title: "Museum", rows: ["Open 9 – 18", "Guided tours"], c: c.p.mint },
    desk: [...F.counter(c, c.p.mint), ...F.put(F.brochures(c), [-0.45, 0.83, 0]), ...F.put(F.bell(c), [0.12, 0.83, 0.12]), ...F.put(F.camera(c), [0.52, 0.83, 0.05], -0.3)],
    talk: [...F.roundTable(c, 0.42), { s: [0.44, 0.008, 0.32], at: [0.05, TOP, -0.04], r: [0, 0.2, 0], c: c.k("#b9e3b0", "#9fd0b4") }, { s: [0.4, 0.004, 0.02], at: [0.05, TOP + 0.007, -0.04], r: [0, 0.5, 0], c: c.p.rose }, ...F.put(F.mug(c, c.white), [-0.26, TOP, 0.05]), ...F.put(F.backpack(c), [-0.72, 0, 0.35], Math.PI + 0.5)],
    decor: [...F.put(F.postcards(c), [1.2, 0, -2.5]), ...F.put(F.bench(c), [2.2, 0, -2.6]), ...F.put(F.plant(c), LEFT), ...F.put(F.suitcase(c), CORNER, 0.5)],
    art: [c.p.cobaltLight, c.p.gold],
    lamps: c.p.rose,
  }),

  restaurant: (c) => ({
    floor: "dark",
    walls: [c.k("#f6ddd0", "#57385f"), c.k("#e9c4b2", "#4a2f54")],
    slats: true,
    view: "city",
    board: { kind: "menu", title: "Today's menu", rows: ["Tomato soup|5", "Grilled salmon|14", "Roast chicken|12", "Chocolate cake|6"] },
    under: credenza(c),
    side: { kind: "menu", title: "Drinks", rows: ["Water|2", "Lemonade|3", "Coffee|2"] },
    desk: [...F.counter(c, c.p.rose), ...F.put(F.bottle(c), [-0.6, 0.83, -0.1]), ...F.put(F.bottle(c, c.p.rose), [-0.46, 0.83, 0]), ...F.put(F.till(c), [0.5, 0.83, -0.02], -0.3), ...F.put(F.glass(c), [-0.25, 0.83, 0.1])],
    talk: [...F.table(c, 1.2, 0.8), ...F.put(F.plate(c), [0, TOP, -0.2]), ...F.put(F.plate(c), [0.02, TOP, 0.22]), ...F.put(F.glass(c), [-0.36, TOP, -0.05]), ...F.put(F.glass(c), [0.34, TOP, 0.02]), ...F.put(F.candle(c), [0.5, TOP, -0.12])],
    decor: [...F.put(F.shelves(c, 1.3, 0.85, "bottles"), [2.15, 0, -2.78]), ...F.put(F.plant(c, c.p.gold), LEFT), ...F.put(F.woodChair(c), [0.7, 0, -0.88], 0.46), ...F.put(F.roundTable(c, 0.36), [2.35, 0, -1.2]), ...F.put(F.flowers(c), [2.35, 0.72, -1.2]), ...F.put(F.woodChair(c), [2.3, 0, -1.85])],
    art: [c.p.rose, c.p.gold],
    lamps: c.p.gold,
  }),

  hotel: (c) => ({
    floor: "carpet",
    walls: [c.k("#fdeccb", "#4d4280"), c.k("#f5dca9", "#413770")],
    slats: true,
    view: "sea",
    board: { kind: "poster", title: "Grand Hotel", rows: ["Welcome", "Breakfast 7 – 10 · Check-out 12"], c: c.k("#7a2f45", "#8c3f5c") },
    under: credenza(c),
    side: { kind: "menu", title: "Reception", rows: ["Single room|80", "Double room|110"] },
    desk: [...F.counter(c, c.k("#7a2f45", "#8c3f5c")), ...F.put(F.bell(c), [0.05, 0.83, 0.16]), ...F.put(F.key(c), [0.42, 0.83, 0.1], 0.3), ...F.put(F.monitor(c), [-0.5, 0.83, 0], 0.45), ...F.put(F.flowers(c), [0.66, 0.83, -0.12])],
    talk: [...F.put(F.lowTable(c), [0, 0, 0.15]), ...F.put(F.key(c), [0.05, 0.36, 0.05]), ...F.put(F.towel(c), [0.3, 0.36, 0.2]), ...F.put(F.suitcase(c), [0.8, 0, 0.5], Math.PI + 0.5)],
    decor: [...F.put(F.sofa(c, 1.3, c.p.gold), [2.15, 0, -2.5]), ...F.put(F.trolley(c), [2.55, 0, -1.0], -Math.PI / 2 + 0.2), ...F.put(F.plant(c, c.p.gold), LEFT), ...F.put(F.floorLamp(c), [1.15, 0, -2.6])],
    art: [c.p.gold, c.p.rose],
    lamps: c.p.gold,
  }),

  health: (c) => ({
    floor: "tile",
    walls: [c.k("#e3f5ef", "#2a5568"), c.k("#cdebe1", "#24495b")],
    view: "park",
    board: { kind: "eyes", title: "" },
    under: F.put(F.cabinet(c, 1.6, 0.4), [0, 0, 0]),
    side: { kind: "poster", title: "Rest well", rows: ["Drink water · Sleep · Relax"], c: c.p.mint },
    desk: [...F.desk(c), ...F.put(F.monitor(c, c.p.grass), [-0.47, TOP, -0.08], 0.45), ...F.put(F.medicine(c), [0.42, TOP, 0.05]), ...F.put(F.papers(c), [0.02, TOP, 0.12]), ...deskChair(c, c.p.mint)],
    talk: [...F.put(F.lowTable(c, c.white), [0, 0, 0.1]), ...F.put(F.medicine(c), [0.1, 0.36, 0.08], Math.PI), ...F.put(F.tumbler(c), [-0.22, 0.36, 0.05]), ...F.put(F.papers(c), [-0.05, 0.36, -0.08])],
    decor: [...F.put(F.bed(c, c.p.cobaltLight, 1.6), [2.4, 0, -1.95]), ...F.put(F.scales(c), [1.25, 0, -2.6]), ...F.put(F.plant(c), LEFT), ...F.put(F.chair(c, c.p.mint), [0.72, 0, -0.9], 0.46)],
    art: [c.p.mint, c.p.cobaltLight],
  }),

  "making-friends": (c) => ({
    floor: "wood",
    walls: [c.k("#ffe9c7", "#4c4180"), c.k("#ffd9a0", "#403670")],
    view: "park",
    board: { kind: "poster", title: "Language exchange", rows: ["Every Friday", "Come and say hello!"], c: c.p.mint },
    under: F.put([...F.shelves(c, 2.0, 0.44, "books")], [0, 0, 0]),
    side: { kind: "poster", title: "Hello!", rows: ["Hola · Salut · Ciao"], c: c.p.cobalt },
    desk: [...F.table(c, 1.4, 0.7), ...F.put(F.bottle(c), [-0.52, TOP, -0.05]), ...F.put(F.bottle(c, c.p.cobaltLight), [-0.38, TOP, 0.05]), ...F.put(F.plate(c), [0.05, TOP, 0.1]), ...F.put(F.tumbler(c), [0.42, TOP, 0.1]), ...F.put(F.tumbler(c), [0.54, TOP, -0.02])],
    talk: [...F.put(F.sofa(c, 1.25, c.p.cobalt), [0, 0, 1.36], Math.PI), ...F.put(F.cushion(c), [0.4, 0.33, 1.42], Math.PI), ...F.put(F.lowTable(c), [0, 0, 0.35]), ...F.put(F.mug(c), [-0.32, 0.36, 0.2]), ...F.put(F.mug(c, c.p.mint), [0.22, 0.36, 0.25]), ...F.put(F.books(c), [0.02, 0.36, 0.45])],
    decor: [...F.put(F.shelves(c, 1.3, 0.85), [2.15, 0, -2.78]), ...F.put(F.guitar(c), [1.15, 0, -2.7]), ...F.put(F.plant(c), LEFT), ...F.put(F.floorLamp(c, c.p.rose), CORNER)],
    art: [c.p.gold, c.p.mint],
    lamps: c.p.rose,
    guest: { at: [2.45, 0, -1.5], face: [-0.15, 1, 0.4] },
  }),

  "phone-calls": (c) => ({
    floor: "wood",
    walls: [c.k("#e6e0fb", "#41387c"), c.k("#d3caf6", "#37306c")],
    view: "city",
    board: { kind: "notes", title: "", rows: ["Monday", "Tuesday", "Friday"] },
    under: credenza(c),
    side: { kind: "poster", title: "Dental Care", rows: ["Call 555 0134"], c: c.p.cobalt },
    desk: [...F.desk(c), ...F.put(F.phone(c), [0.45, TOP, 0.08], -0.2), ...F.put(F.monitor(c), [-0.47, TOP, -0.08], 0.45), ...F.put(F.notebook(c, c.p.gold), [0.04, TOP, 0.14], 0.1), ...deskChair(c)],
    talk: [...F.put(F.sofa(c, 1.25, c.p.cobaltLight), [0, 0, 1.36], Math.PI), ...F.put(F.lowTable(c), [0, 0, 0.35]), ...F.put(F.phone(c, c.p.gold), [0.18, 0.36, 0.35], Math.PI - 0.3), ...F.put(F.mug(c), [-0.25, 0.36, 0.3])],
    decor: [...F.put(F.cabinet(c, 1.4), WINDOW), ...F.put(F.books(c), [1.75, 0.785, -2.7]), ...F.put(F.lamp(c, c.p.rose), [2.6, 0.785, -2.72]), ...F.put(F.plant(c), LEFT), ...F.put(F.floorLamp(c), CORNER)],
    art: [c.p.rose, c.p.cobaltLight],
    lamps: c.p.cobaltLight,
  }),

  "renting-home": (c) => ({
    floor: "wood",
    walls: [c.k("#e4f0dc", "#38557a"), c.k("#cfe3c3", "#2f496c")],
    view: "park",
    board: { kind: "plan", title: "Two-bedroom flat · 900 a month", rows: ["Living room", "Kitchen", "Hall", "Bedroom 1", "Bedroom 2"] },
    under: credenza(c),
    desk: [...F.counter(c, c.p.mint, 1.4), ...F.put(F.key(c), [0.05, 0.83, 0.12], 0.3), ...F.put(F.plate(c), [-0.42, 0.83, 0.02]), ...F.put(F.flowers(c), [0.5, 0.83, 0])],
    talk: [...F.put(F.sofa(c, 1.25, c.p.gold), [0, 0, 1.36], Math.PI), ...F.put(F.cushion(c, c.p.rose), [0.4, 0.33, 1.42], Math.PI), ...F.put(F.lowTable(c), [0, 0, 0.35]), ...F.put(F.papers(c), [0.05, 0.36, 0.35], Math.PI), ...F.put(F.mug(c), [-0.3, 0.36, 0.35])],
    decor: [...F.put(F.sink(c), [2.3, 0, -2.7]), ...F.put(F.fridge(c), [1.25, 0, -2.65]), ...F.put(F.plant(c), LEFT), ...F.put(F.shelves(c, 0.9, 1.5), [-2.55, 0, -2.72])],
    art: [c.p.mint, c.p.gold],
    lamps: c.p.gold,
  }),

  bank: (c) => ({
    floor: "tile",
    walls: [c.k("#dfe3f5", "#363f86"), c.k("#c8cfee", "#2d3674")],
    slats: true,
    view: "city",
    board: { kind: "slide", title: "Your savings", rows: ["Free account", "Debit card", "Low fees"], c: c.p.mint },
    under: credenza(c),
    side: { kind: "departures", title: "Exchange rate", rows: ["EUR|USD|1.10", "EUR|GBP|0.85", "EUR|CHF|0.95"] },
    desk: [...F.counter(c, c.p.cobalt, 1.6, c.white), ...F.put(F.monitor(c), [-0.55, 0.83, 0], 0.45), ...F.put(F.calculator(c), [0.42, 0.83, 0.12], 0.2), ...F.put(F.papers(c), [0.05, 0.83, 0.08])],
    talk: [...F.table(c, 1.3), ...F.put(F.papers(c), [0, TOP, -0.12]), ...F.put(F.laptop(c), [0.38, TOP, 0.12], Math.PI + 0.35), ...F.put(F.calculator(c), [-0.34, TOP, 0.02], Math.PI), ...talkChair(c)],
    decor: [...F.put(F.cashMachine(c), [1.3, 0, -2.68]), ...F.put(F.safe(c), [2.35, 0, -2.68]), ...F.put(F.plant(c), LEFT), ...F.put(F.posts(c, 1.1), [0.7, 0, -1.0], 0.2)],
    art: [c.p.cobalt, c.p.gold],
    lamps: c.white,
  }),

  gym: (c) => ({
    floor: "rubber",
    walls: [c.k("#d8f3e8", "#24526a"), c.k("#bfe8d8", "#1f465c")],
    view: "park",
    board: { kind: "departures", title: "Classes today", rows: ["07:00|Yoga|Room 1", "09:30|Boxing|Room 2", "18:00|Spinning|Room 1", "19:15|Pilates|Room 3"] },
    side: { kind: "poster", title: "You can do it", rows: ["Warm up first!"], c: c.p.rose },
    desk: [...F.put(F.treadmill(c), [0.95, 0, -0.35], 0.5), ...F.put(F.dumbbell(c), [-0.35, 0, 0.12], 0.4), ...F.put(F.dumbbell(c, c.p.gold), [0.05, 0, 0.18], -0.3)],
    talk: [...F.put(F.gymBench(c), [0, 0, 0.2], Math.PI / 2), ...F.put(F.towel(c), [0.32, 0.47, 0.2]), ...F.put(F.waterBottle(c), [-0.2, 0.47, 0.2]), ...F.put(F.dumbbell(c, c.p.cobalt), [-0.5, 0, 0.55], 0.3)],
    decor: [...F.put(F.weightRack(c), [2.1, 0, -2.65]), ...F.put(F.gymBall(c), [1.05, 0, -2.55]), ...F.put(F.mirror(c), [-2.75, 0, -0.35], Math.PI / 2), ...F.put(F.mat(c), [-1.95, 0, -0.3])],
    art: [c.p.mint, c.p.rose],
  }),

  "moving-home": (c) => ({
    floor: "wood",
    walls: [c.k("#f3efe6", "#454384"), c.k("#e4ddcc", "#3a3872")],
    view: "park",
    board: { kind: "notes", title: "", rows: ["To pack", "Packed", "Moved"] },
    desk: [...F.put(F.table(c, 1.2, 0.66), [-0.05, 0, 0]), ...F.put(F.laptop(c), [-0.35, TOP, 0], 0.4), ...F.put(F.phone(c, c.p.gold), [0.3, TOP, 0.02], -0.2), ...F.put(F.boxes(c), [1.05, 0, -0.35], 0.3)],
    talk: [...F.put(F.sofa(c, 1.25, c.p.rose), [0, 0, 1.36], Math.PI), ...F.put(F.parcel(c, 0.62), [0.02, 0, 0.35], 0.2), ...F.put(F.mug(c, c.p.mint), [0, 0.385, 0.3]), ...F.put(F.parcel(c, 0.4), [0.75, 0, 0.55], 0.6)],
    decor: [...F.put(F.boxes(c), [1.75, 0, -2.55]), ...F.put(F.ladder(c), [-2.5, 0, -0.15], Math.PI / 2), ...F.put(F.paint(c), [-2.2, 0, 0.35]), ...F.put(F.floorLamp(c), [1.05, 0, -2.65]), ...F.put(F.plant(c), [2.65, 0, -1.4])],
    art: [c.p.gold, c.p.cobaltLight],
  }),

  complaints: (c) => ({
    floor: "carpet",
    walls: [c.k("#ffe1e6", "#56386f"), c.k("#f9cad3", "#482f61")],
    view: "city",
    board: { kind: "poster", title: "Customer service", rows: ["How can we help?", "Refunds · Returns · Repairs"], c: c.p.cobalt },
    under: credenza(c),
    side: { kind: "notes", title: "", rows: ["New", "Open", "Solved"] },
    desk: [...F.counter(c, c.p.rose), ...F.put(F.monitor(c), [-0.52, 0.83, 0], 0.45), ...F.put(F.headphones(c, c.p.cobaltLight), [0.5, 0.83, 0], -0.4), ...F.put(F.bell(c), [-0.22, 0.83, 0.15])],
    talk: [...F.table(c, 1.25, 0.76), ...F.put(F.parcel(c, 0.36), [0.3, TOP, 0.0], 0.5), ...F.put(F.papers(c), [-0.12, TOP, -0.15]), ...F.put(F.phone(c, c.p.ink), [-0.42, TOP, 0.1], Math.PI + 0.3), ...talkChair(c, c.p.gold)],
    decor: [...F.put(F.shelves(c, 1.4, 0.88, "boxes"), [2.15, 0, -2.78]), ...F.put(F.parcel(c, 0.46), [1.05, 0, -2.55], 0.3), ...F.put(F.seats(c, 2, c.p.cobalt), [-2.65, 0, -0.1], Math.PI / 2), ...F.put(F.plant(c), CORNER)],
    art: [c.p.rose, c.p.cobaltLight],
    lamps: c.p.cobaltLight,
  }),

  "first-date": (c) => ({
    floor: "dark",
    walls: [c.k("#f4d3dc", "#5a3368"), c.k("#e8b6c4", "#4b2a5a")],
    slats: true,
    view: "city",
    board: { kind: "menu", title: "Café Luna", rows: ["Cappuccino|3", "Hot chocolate|4", "Cheesecake|5", "Lemon tart|5"] },
    under: credenza(c),
    side: { kind: "poster", title: "Live music", rows: ["Tonight at 8"], c: c.k("#7a2f45", "#8c3f5c") },
    desk: [...F.counter(c, c.k("#7a2f45", "#8c3f5c")), ...F.put(F.coffee(c), [-0.52, 0.83, -0.04], 0.3), ...F.put(F.plate(c), [0.12, 0.83, 0.08]), ...F.put(F.bottle(c, c.p.rose), [0.5, 0.83, -0.05]), ...F.put(F.bottle(c), [0.64, 0.83, 0.05]), ...F.put(F.stool(c), [-0.55, 0, 0.62]), ...F.put(F.stool(c), [0.6, 0, 0.62])],
    talk: [...F.put(F.roundTable(c, 0.46), [0, 0, 0.1]), ...F.put(F.flowers(c), [0.24, 0.72, 0.18]), ...F.put(F.candle(c), [-0.05, 0.72, 0.18]), ...F.put(F.mug(c, c.white), [-0.26, 0.72, 0]), ...F.put(F.mug(c, c.white), [0.1, 0.72, -0.14]), ...F.put(F.woodChair(c), [0, 0, 1.33], Math.PI)],
    decor: [...F.put(F.shelves(c, 1.3, 0.85, "bottles"), [2.15, 0, -2.78]), ...F.put(F.plant(c, c.p.rose), LEFT), ...F.put(F.guitar(c), [1.1, 0, -2.7]), ...F.put(F.woodChair(c), FREE, 0.46)],
    art: [c.p.rose, c.p.gold],
    lamps: c.p.rose,
  }),

  "remote-work": (c) => ({
    floor: "wood",
    walls: [c.k("#dcecff", "#333f88"), c.k("#c3dcfb", "#2b3675")],
    view: "park",
    board: { kind: "call", title: "" },
    under: F.put([...F.shelves(c, 2.0, 0.44, "books")], [0, 0, 0]),
    side: { kind: "notes", title: "" },
    desk: [...F.desk(c), ...F.put(F.monitor(c), [-0.47, TOP, -0.08], 0.45), ...F.put(F.headphones(c), [0.45, TOP, 0.05], -0.4), ...F.put(F.mug(c, c.p.mint), [0.12, TOP, 0.2]), ...F.put(F.notebook(c, c.p.cobalt), [-0.12, TOP, 0.18], 0.1), ...deskChair(c, c.p.mint)],
    talk: [...F.put(F.sofa(c, 1.25, c.p.mint), [0, 0, 1.36], Math.PI), ...F.put(F.cushion(c), [0.4, 0.33, 1.42], Math.PI), ...F.put(F.lowTable(c), [0, 0, 0.35]), ...F.put(F.laptop(c), [0.2, 0.36, 0.38], Math.PI + 0.25), ...F.put(F.mug(c), [-0.25, 0.36, 0.3])],
    decor: [...F.put(F.shelves(c, 1.3, 0.85), [2.15, 0, -2.78]), ...F.put(F.plant(c), LEFT), ...F.put(F.floorLamp(c), CORNER), ...F.put(F.rug(c, c.p.cobaltLight, 1.5, 1.0), [0.1, 0.004, 0.9])],
    art: [c.p.cobaltLight, c.p.mint],
    lamps: c.p.gold,
  }),
};
