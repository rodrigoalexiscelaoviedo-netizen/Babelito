import type { RoomFind } from "./roomObjects";
import { OBJECT_WORDS, type WordKey } from "./roomWords";

/**
 * Los objetos que se pueden tocar en cada sala. Siguen a las fichas de
 * components/v2/world/roomSpecs.ts: `d` y `t` usan las mismas coordenadas que
 * `desk` y `talk`; `f` son las de la sala.
 */
type V3 = [number, number, number];

const f = (w: WordKey, at: V3, size: V3, label?: V3): RoomFind => ({ key: w.toLowerCase(), word: OBJECT_WORDS[w], at, size, label: label ?? [at[0], Math.min(at[1] + size[1] / 2 + 0.16, 2.2), at[2] + 0.08] });
const d = (w: WordKey, [x, y, z]: V3, size: V3): RoomFind => f(w, [-1.6 + z, y, -1.7 - x], size);
const t = (w: WordKey, [x, y, z]: V3, size: V3): RoomFind => f(w, [1.3 + (x + z) * Math.SQRT1_2, y, 0.35 + (z - x) * Math.SQRT1_2], size);

const board = (w: WordKey) => f(w, [-0.15, 1.45, -2.85], [2.1, 1.2, 0.2], [-0.15, 2.2, -2.7]);
const WINDOW = f("Window", [2.15, 1.45, -2.95], [1.1, 0.75, 0.1], [2.2, 2.0, -2.8]);
const DOOR = f("Door", [-2.95, 0.9, 1.35], [0.2, 1.8, 1.0], [-2.6, 2.05, 1.35]);
const CLOCK = f("Clock", [-2.95, 1.72, 0.25], [0.2, 0.6, 0.6], [-2.8, 2.18, 0.25]);
const PLANT = f("Plant", [-2.45, 0.6, -0.1], [0.65, 1.2, 0.65]);
const DESK = f("Desk", [-1.6, 0.45, -1.7], [0.95, 0.75, 1.6], [-1.35, 0.55, -1.35]);
const COUNTER = f("Counter", [-1.6, 0.42, -1.7], [0.75, 0.82, 1.7], [-1.25, 0.6, -1.5]);
const TABLE = f("Table", [1.3, 0.55, 0.35], [1.3, 0.35, 1.3], [0.9, 0.62, 0.75]);
const SOFA = f("Sofa", [2.26, 0.4, 1.31], [1.1, 0.75, 1.1], [2.0, 0.95, 1.05]);
const LAMP = f("Lamp", [-2.6, 1.1, -2.65], [0.5, 1.3, 0.5], [-2.5, 1.9, -2.55]);
const SHELF = f("Shelf", [2.15, 0.43, -2.78], [1.35, 0.85, 0.4]);
const SEATS_LEFT = f("Seats", [-2.65, 0.45, -0.1], [0.6, 0.8, 1.0]);

export const SET_FINDS: Record<string, RoomFind[]> = {
  "work-meetings": [
    board("Screen"),
    WINDOW,
    f("Coffee", [1.7, 1.02, -2.7], [0.5, 0.6, 0.45], [1.55, 1.5, -2.5]),
    TABLE,
    f("Laptop", [1.65, 0.86, 0.17], [0.45, 0.3, 0.45], [1.6, 1.28, 0.2]),
    f("Chair", [0.72, 0.5, -0.82], [0.55, 0.95, 0.55], [0.62, 1.12, -0.82]),
    DESK,
    f("Lamp", [-1.78, 1.0, -2.28], [0.4, 0.55, 0.4], [-1.75, 1.5, -2.25]),
    CLOCK,
    PLANT,
    DOOR,
  ],
  "job-interview": [board("Poster"), WINDOW, SHELF, f("Seats", [0.95, 0.45, -2.6], [1.0, 0.85, 0.55]), TABLE, t("Cv", [0.02, 0.78, 0.12], [0.35, 0.15, 0.35]), DESK, LAMP, CLOCK, PLANT, DOOR],
  shopping: [board("Poster"), WINDOW, f("ClothesRack", [2.1, 0.7, -2.45], [1.4, 1.35, 0.5]), f("Mirror", [-2.75, 0.8, -0.35], [0.3, 1.5, 0.6]), COUNTER, d("Till", [-0.45, 1.03, -0.02], [0.42, 0.45, 0.42]), d("ShoppingBag", [0.5, 1.05, 0], [0.4, 0.45, 0.4]), t("Shoes", [-0.3, 0.82, 0], [0.35, 0.25, 0.35]), t("Clothes", [0.2, 0.84, 0.03], [0.55, 0.25, 0.5]), CLOCK, DOOR],
  transport: [board("Timetable"), WINDOW, f("Bench", [2.15, 0.42, -2.55], [1.3, 0.8, 0.5]), f("Bin", [1.2, 0.27, -2.6], [0.42, 0.6, 0.42]), d("TicketMachine", [0.92, 0.78, -0.75], [0.6, 1.55, 0.8]), d("QueuePosts", [-0.1, 0.38, 0.1], [0.35, 0.75, 1.2]), t("Suitcase", [0.42, 0.45, 0.5], [0.5, 0.9, 0.5]), SEATS_LEFT, f("Map", [-2.95, 1.62, -1.72], [0.15, 0.8, 1.38]), CLOCK, DOOR],
  airport: [board("Timetable"), WINDOW, f("Seats", [2.05, 0.45, -2.6], [1.4, 0.85, 0.5]), COUNTER, d("Screen", [-0.48, 1.05, 0], [0.4, 0.4, 0.45]), t("Trolley", [0.72, 0.55, 1.15], [0.8, 1.05, 0.8]), t("QueuePosts", [0, 0.38, 0.15], [1.1, 0.75, 1.1]), f("Suitcase", [1.12, 0.45, -2.6], [0.5, 0.9, 0.4]), CLOCK, DOOR],
  tourist: [board("Map"), WINDOW, f("Bench", [2.2, 0.42, -2.6], [1.3, 0.8, 0.5]), f("Postcards", [1.2, 0.85, -2.5], [0.5, 1.2, 0.5]), COUNTER, d("Camera", [0.52, 0.92, 0.05], [0.35, 0.3, 0.35]), t("Table", [0, 0.55, 0], [0.85, 0.35, 0.85]), t("Backpack", [-0.72, 0.26, 0.35], [0.45, 0.6, 0.45]), t("Mug", [-0.26, 0.8, 0.05], [0.22, 0.22, 0.22]), CLOCK, PLANT, DOOR],
  restaurant: [board("Menu"), WINDOW, SHELF, f("Flowers", [2.35, 0.9, -1.2], [0.35, 0.45, 0.35]), f("Chair", [0.7, 0.45, -0.88], [0.5, 0.9, 0.5]), COUNTER, d("Bottles", [-0.53, 0.98, -0.05], [0.3, 0.35, 0.35]), TABLE, t("Plate", [0, 0.78, -0.2], [0.35, 0.15, 0.35]), t("Candle", [0.5, 0.85, -0.12], [0.22, 0.32, 0.22]), CLOCK, PLANT, DOOR],
  hotel: [board("Poster"), WINDOW, f("Sofa", [2.15, 0.4, -2.5], [1.35, 0.8, 0.7]), f("Lamp", [1.15, 1.1, -2.6], [0.45, 1.2, 0.45]), f("Trolley", [2.55, 0.55, -1.0], [0.95, 1.1, 0.7]), COUNTER, d("Bell", [0.05, 0.9, 0.16], [0.28, 0.25, 0.28]), t("Key", [0.05, 0.4, 0.05], [0.35, 0.15, 0.35]), t("Towel", [0.3, 0.43, 0.2], [0.32, 0.2, 0.32]), t("Suitcase", [0.8, 0.45, 0.5], [0.5, 0.9, 0.5]), CLOCK, PLANT, DOOR],
  health: [board("Poster"), WINDOW, f("Bed", [2.4, 0.35, -1.95], [1.0, 0.7, 1.6]), f("Scales", [1.25, 0.65, -2.6], [0.45, 1.3, 0.5]), f("Chair", [0.72, 0.5, -0.9], [0.55, 0.95, 0.55]), DESK, d("Screen", [-0.47, 0.98, -0.08], [0.4, 0.4, 0.45]), t("Medicine", [0.06, 0.44, 0.08], [0.35, 0.22, 0.35]), CLOCK, PLANT, DOOR],
  "making-friends": [board("Poster"), WINDOW, f("Bookshelf", [2.15, 0.43, -2.78], [1.35, 0.85, 0.4]), f("Guitar", [1.15, 0.6, -2.7], [0.4, 1.2, 0.35]), SOFA, t("Books", [0.02, 0.44, 0.45], [0.3, 0.2, 0.3]), t("Mug", [-0.32, 0.41, 0.2], [0.2, 0.2, 0.2]), d("Bottles", [-0.45, 0.88, 0], [0.3, 0.35, 0.35]), LAMP, CLOCK, PLANT, DOOR],
  "phone-calls": [board("Noticeboard"), WINDOW, f("Books", [1.75, 0.87, -2.7], [0.36, 0.26, 0.32]), DESK, d("Screen", [-0.47, 0.98, -0.08], [0.4, 0.4, 0.45]), SOFA, t("Phone", [0.18, 0.43, 0.35], [0.38, 0.22, 0.38]), t("Mug", [-0.25, 0.41, 0.3], [0.22, 0.2, 0.22]), f("Lamp", [2.6, 1.0, -2.72], [0.32, 0.5, 0.32]), CLOCK, PLANT, DOOR],
  "renting-home": [board("FloorPlan"), WINDOW, f("Fridge", [1.25, 0.74, -2.65], [0.65, 1.45, 0.6]), f("Sink", [2.3, 0.65, -2.7], [0.95, 0.75, 0.5]), COUNTER, d("Flowers", [0.5, 1.0, 0], [0.3, 0.42, 0.3]), SOFA, t("Mug", [-0.3, 0.41, 0.35], [0.22, 0.2, 0.22]), f("Bookshelf", [-2.55, 0.75, -2.72], [0.9, 1.5, 0.4]), CLOCK, PLANT, DOOR],
  bank: [board("Screen"), WINDOW, f("CashMachine", [1.3, 0.75, -2.68], [0.76, 1.5, 0.55]), f("Safe", [2.35, 0.35, -2.68], [0.62, 0.7, 0.55]), f("QueuePosts", [0.7, 0.38, -1.0], [1.2, 0.75, 0.4]), COUNTER, TABLE, t("Laptop", [0.38, 0.86, 0.12], [0.45, 0.3, 0.45]), t("Calculator", [-0.34, 0.78, 0.02], [0.28, 0.15, 0.28]), CLOCK, PLANT, DOOR],
  gym: [board("Timetable"), WINDOW, f("Dumbbells", [2.1, 0.45, -2.65], [1.3, 0.9, 0.45]), f("Ball", [1.05, 0.32, -2.55], [0.66, 0.66, 0.66]), f("Mirror", [-2.75, 0.8, -0.35], [0.3, 1.5, 0.6]), f("Mat", [-1.95, 0.05, -0.3], [0.7, 0.12, 1.3]), d("Treadmill", [0.95, 0.65, -0.35], [1.2, 1.3, 0.9]), t("Bench", [0, 0.25, 0.2], [1.0, 0.45, 1.0]), t("Towel", [0.32, 0.53, 0.2], [0.32, 0.2, 0.32]), CLOCK, DOOR],
  "moving-home": [board("Noticeboard"), WINDOW, f("Boxes", [1.95, 0.45, -2.55], [1.1, 0.95, 0.7]), f("Ladder", [-2.5, 0.75, -0.15], [0.6, 1.5, 0.55]), f("Paint", [-2.2, 0.2, 0.35], [0.34, 0.45, 0.34]), f("Lamp", [1.05, 1.1, -2.65], [0.45, 1.2, 0.45]), f("Plant", [2.65, 0.6, -1.4], [0.6, 1.2, 0.6]), d("Table", [-0.05, 0.5, 0], [0.7, 0.45, 1.2]), d("Laptop", [-0.35, 0.86, 0], [0.35, 0.28, 0.4]), SOFA, t("Mug", [0, 0.45, 0.3], [0.2, 0.2, 0.2]), CLOCK, DOOR],
  complaints: [board("Poster"), WINDOW, f("Boxes", [2.15, 0.45, -2.78], [1.45, 0.9, 0.4]), COUNTER, d("Bell", [-0.22, 0.9, 0.15], [0.28, 0.25, 0.28]), d("Headphones", [0.5, 1.02, 0], [0.34, 0.4, 0.3]), TABLE, t("Parcel", [0.3, 0.85, 0], [0.42, 0.28, 0.42]), t("Phone", [-0.42, 0.81, 0.1], [0.35, 0.22, 0.35]), SEATS_LEFT, CLOCK, DOOR],
  "first-date": [board("Menu"), WINDOW, SHELF, f("Guitar", [1.1, 0.6, -2.7], [0.4, 1.2, 0.35]), COUNTER, d("Coffee", [-0.52, 1.07, -0.04], [0.42, 0.5, 0.42]), d("Stool", [0.6, 0.32, 0.62], [0.4, 0.65, 0.4]), t("Flowers", [0.24, 0.9, 0.18], [0.28, 0.42, 0.28]), t("Candle", [-0.05, 0.82, 0.18], [0.2, 0.28, 0.2]), t("Mug", [-0.26, 0.78, 0], [0.22, 0.2, 0.22]), CLOCK, PLANT, DOOR],
  "remote-work": [board("Screen"), WINDOW, f("Bookshelf", [2.15, 0.43, -2.78], [1.35, 0.85, 0.4]), DESK, d("Headphones", [0.45, 0.85, 0.05], [0.32, 0.32, 0.32]), SOFA, t("Laptop", [0.2, 0.47, 0.38], [0.42, 0.28, 0.42]), t("Mug", [-0.25, 0.41, 0.3], [0.22, 0.2, 0.22]), LAMP, CLOCK, PLANT, DOOR],
};
