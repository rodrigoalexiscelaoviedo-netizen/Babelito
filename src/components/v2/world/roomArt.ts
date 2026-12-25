import type { Ctx } from "./pieces";

/** Lo que se dibuja en canvas: carteles, pantallas, pisos y vistas de ventana. */
export type BoardKind = "slide" | "menu" | "departures" | "map" | "poster" | "plan" | "notes" | "eyes" | "call";
export interface BoardSpec {
  kind: BoardKind;
  title: string;
  /** Renglones; con «|» se separan columnas. */
  rows?: string[];
  /** Color principal. */
  c?: string;
}
export type Floor = "wood" | "dark" | "tile" | "carpet" | "rubber";
export type View = "city" | "park" | "runway" | "sea";
type G = CanvasRenderingContext2D;

const TITLE = "Unbounded, Figtree, system-ui, sans-serif";
const TEXT = "Figtree, system-ui, sans-serif";

function fit(g: G, text: string, size: number, max: number, weight = 800, font = TITLE): void {
  do {
    g.font = `${weight} ${size}px ${font}`;
    size -= 4;
  } while (g.measureText(text).width > max && size > 20);
}

/** 1024 × 576. */
export function drawBoard(g: G, b: BoardSpec, x: Ctx): void {
  const { p, k } = x;
  const main = b.c ?? p.cobalt;
  const rows = b.rows ?? [];
  const dots = [p.cobalt, p.rose, p.mint, p.gold];
  const bg = (c: string) => {
    g.fillStyle = c;
    g.fillRect(0, 0, 1024, 576);
  };
  g.textBaseline = "alphabetic";
  if (b.kind === "slide") {
    bg("#ffffff");
    g.fillStyle = main;
    g.fillRect(0, 0, 26, 576);
    g.fillStyle = "#1a1a2e";
    fit(g, b.title, 76, 860);
    g.fillText(b.title, 84, 128);
    rows.forEach((w, i) => {
      g.fillStyle = dots[i % 4];
      g.beginPath();
      g.arc(104, 226 + i * 92, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#3b3f63";
      g.font = `600 42px ${TEXT}`;
      g.fillText(w, 146, 240 + i * 92);
    });
    [130, 190, 250, 330].forEach((h, i) => {
      g.fillStyle = i === 3 ? p.gold : p.cobaltLight;
      g.beginPath();
      g.roundRect(520 + i * 112, 496 - h, 78, h, 12);
      g.fill();
    });
  } else if (b.kind === "menu") {
    bg(k("#242a45", "#1d2244"));
    g.strokeStyle = k("#c9a06a", "#a8845c");
    g.lineWidth = 8;
    g.strokeRect(24, 24, 976, 528);
    g.textAlign = "center";
    g.fillStyle = p.goldLight;
    fit(g, b.title, 72, 860);
    g.fillText(b.title, 512, 132);
    rows.forEach((w, i) => {
      const [a, z] = w.split("|");
      const y = 226 + i * 82;
      g.font = `600 46px ${TEXT}`;
      g.fillStyle = "#f3f0e6";
      g.textAlign = z ? "left" : "center";
      g.fillText(a, z ? 110 : 512, y);
      if (z) {
        g.textAlign = "right";
        g.fillStyle = p.goldLight;
        g.fillText(z, 914, y);
      }
    });
  } else if (b.kind === "departures") {
    bg(k("#11142c", "#0c0f26"));
    g.fillStyle = p.gold;
    g.fillRect(0, 0, 1024, 108);
    g.fillStyle = "#11142c";
    fit(g, b.title, 60, 900);
    g.fillText(b.title, 48, 76);
    rows.forEach((w, i) => {
      const y = 192 + i * 88;
      if (i % 2) {
        g.fillStyle = "rgba(255,255,255,.06)";
        g.fillRect(0, y - 60, 1024, 88);
      }
      g.font = `700 46px ${TEXT}`;
      w.split("|").forEach((t, j) => {
        g.fillStyle = j === 2 ? (/delay/i.test(t) ? p.rose : p.grass) : j === 0 ? p.goldLight : "#ffffff";
        g.fillText(t, [48, 220, 700][j], y);
      });
    });
  } else if (b.kind === "map") {
    bg(k("#e9efe2", "#aebccb"));
    g.fillStyle = k("#b9e3b0", "#7fb59b");
    g.fillRect(60, 60, 250, 170);
    g.fillRect(700, 360, 270, 170);
    g.fillStyle = k("#d9dbe8", "#8f9ac2");
    [[380, 60, 130, 120], [540, 60, 180, 120], [760, 60, 200, 230], [60, 300, 200, 220], [330, 330, 160, 190], [540, 330, 110, 190], [380, 212, 130, 76], [560, 212, 150, 76]].forEach(([a, c, d, e]) => g.fillRect(a, c, d, e));
    g.strokeStyle = k("#8fc9f2", "#6f9fdc");
    g.lineWidth = 34;
    g.beginPath();
    g.moveTo(0, 270);
    g.bezierCurveTo(260, 210, 420, 340, 620, 300);
    g.bezierCurveTo(800, 260, 900, 330, 1024, 300);
    g.stroke();
    g.strokeStyle = p.rose;
    g.lineWidth = 12;
    g.setLineDash([26, 18]);
    g.beginPath();
    g.moveTo(290, 540);
    g.lineTo(290, 310);
    g.lineTo(735, 310);
    g.lineTo(735, 170);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = p.rose;
    g.beginPath();
    g.arc(735, 140, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(735, 140, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(36, 30, 470, 96, 24);
    g.fill();
    g.fillStyle = "#1a1a2e";
    fit(g, b.title, 52, 420);
    g.fillText(b.title, 62, 96);
  } else if (b.kind === "poster") {
    bg(main);
    g.fillStyle = "rgba(255,255,255,.14)";
    g.beginPath();
    g.arc(860, 120, 230, 0, Math.PI * 2);
    g.arc(140, 560, 190, 0, Math.PI * 2);
    g.fill();
    g.textAlign = "center";
    g.fillStyle = "#ffffff";
    fit(g, b.title, 118, 880);
    g.fillText(b.title, 512, rows.length ? 270 : 320);
    rows.forEach((w, i) => {
      g.font = `700 ${i ? 42 : 52}px ${TEXT}`;
      g.fillStyle = i ? "#ffffff" : p.goldLight;
      g.fillText(w, 512, 368 + i * 68);
    });
  } else if (b.kind === "plan") {
    bg(k("#f4f7ff", "#d5dcf8"));
    g.strokeStyle = "#24339f";
    g.lineWidth = 12;
    g.strokeRect(90, 130, 844, 390);
    g.beginPath();
    [[400, 130, 400, 330], [90, 330, 300, 330], [640, 130, 640, 260], [640, 340, 640, 520], [640, 340, 934, 340]].forEach(([a, c, d, e]) => {
      g.moveTo(a, c);
      g.lineTo(d, e);
    });
    g.stroke();
    g.fillStyle = "#24339f";
    fit(g, b.title, 50, 860);
    g.fillText(b.title, 90, 92);
    g.font = `700 32px ${TEXT}`;
    g.textAlign = "center";
    [[245, 240], [245, 440], [520, 330], [787, 240], [787, 440]].forEach(([a, c], i) => rows[i] && g.fillText(rows[i], a, c));
  } else if (b.kind === "notes") {
    bg(k("#ffffff", "#e9ebff"));
    g.textAlign = "center";
    const cols = rows.length ? rows : ["To do", "Doing", "Done"];
    const w = 1024 / cols.length;
    cols.forEach((t, i) => {
      const cx = w * (i + 0.5);
      g.fillStyle = "#3b3f63";
      g.font = `800 48px ${TEXT}`;
      g.fillText(t, cx, 76);
      if (i) {
        g.fillStyle = "#d5daf2";
        g.fillRect(w * i - 2, 28, 4, 520);
      }
      for (let n = 0; n < Math.max(1, 3 - i); n++) {
        g.save();
        g.translate(cx, 180 + n * 144);
        g.rotate(((n + i) % 2 ? 1 : -1) * 0.04);
        g.fillStyle = [p.gold, p.cobaltLight, p.grass, p.rose][(i * 2 + n) % 4];
        g.fillRect(-108, -54, 216, 108);
        g.fillStyle = "rgba(26,26,46,.35)";
        g.fillRect(-80, -26, 160, 11);
        g.fillRect(-80, 6, 108, 11);
        g.restore();
      }
    });
  } else if (b.kind === "eyes") {
    bg("#ffffff");
    g.textAlign = "center";
    g.fillStyle = "#1a1a2e";
    ["E", "F  P", "T  O  Z", "L  P  E  D"].forEach((t, i) => {
      g.font = `800 ${[190, 116, 76, 50][i]}px ${TEXT}`;
      g.fillText(t, 512, [206, 332, 428, 508][i]);
    });
  } else {
    bg("#171a3a");
    [p.cobaltLight, p.rose, p.mint, p.gold].forEach((c, i) => {
      const a = 34 + (i % 2) * 486;
      const y = 28 + Math.floor(i / 2) * 266;
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(a, y, 470, 250, 24);
      g.fill();
      g.fillStyle = ["#f2c6a0", "#8d5a3b", "#e3aa7d", "#f6d3b6"][i];
      g.beginPath();
      g.arc(a + 235, y + 108, 52, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#24285a";
      g.beginPath();
      g.ellipse(a + 235, y + 250, 108, 82, 0, Math.PI, 0);
      g.fill();
    });
  }
}

/** 1024 × 1024. */
export function drawFloor(g: G, kind: Floor, x: Ctx): void {
  const { k } = x;
  if (kind === "wood" || kind === "dark") {
    const light = kind === "wood";
    const tones = light ? [k("#e2ba8c", "#8a6d78"), k("#dcb182", "#806470"), k("#e7c196", "#937581"), k("#d7ab7b", "#866974")] : [k("#a8704a", "#6d4e5c"), k("#9d6641", "#634654"), k("#b07852", "#765664"), k("#98613c", "#684a58")];
    g.fillStyle = light ? k("#c99c6d", "#5f4a5c") : k("#7d4d30", "#4a3442");
    g.fillRect(0, 0, 1024, 1024);
    for (let r = 0; r < 20; r++) {
      const off = (r * 173) % 340;
      for (let i = -1; i < 4; i++) {
        g.fillStyle = tones[(r * 5 + i * 3 + 7) % 4];
        g.fillRect(i * 340 + off - 170, r * 51.2, 338, 49.5);
      }
    }
    return;
  }
  if (kind === "tile") {
    const n = 12;
    const s = 1024 / n;
    g.fillStyle = k("#c3c9de", "#4d5590");
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        g.fillStyle = (i + j) % 2 ? k("#eef0f8", "#7680bd") : k("#dfe4f3", "#6a74b2");
        g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      }
    return;
  }
  const rubber = kind === "rubber";
  g.fillStyle = rubber ? k("#4b5170", "#343a66") : k("#8ea2d8", "#4c5696");
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rubber ? [k("#6d75a0", "#565e97"), k("#3c4160", "#2b3056"), k("#8f97c0", "#6f78b5")][i % 3] : [k("#9caee0", "#5661a3"), k("#8094cc", "#434c88")][i % 2];
    g.fillRect((i * 397) % 1024, (i * 613 + ((i * i) % 97)) % 1024, rubber ? 5 : 9, rubber ? 5 : 3);
  }
}

/** 512 × 384. */
export function drawView(g: G, kind: View, x: Ctx): void {
  const { k, night } = x;
  const sky = g.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, k("#8fc4ff", "#11153d"));
  sky.addColorStop(1, k("#e8f4ff", "#3a3f86"));
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 384);
  if (kind === "city") {
    [[0, 150, 80], [70, 210, 70], [135, 120, 90], [215, 250, 64], [272, 170, 84], [350, 225, 72], [415, 140, 97]].forEach(([bx, h, w], i) => {
      g.fillStyle = [k("#7f93d6", "#232862"), k("#a3b3e8", "#1c2154")][i % 2];
      g.fillRect(bx, 384 - h, w, h);
      for (let yy = 384 - h + 14; yy < 370; yy += 26)
        for (let xx = bx + 11; xx < bx + w - 12; xx += 20) {
          const lit = (xx * 7 + yy * 3) % 5 < 2;
          g.fillStyle = lit ? k("#ffffff", "#ffd77a") : k("#c6d2f7", "#2c3272");
          g.fillRect(xx, yy, 9, 13);
        }
    });
    return;
  }
  g.fillStyle = night ? k("#e9ebff") : k("#ffffff");
  g.beginPath();
  g.arc(400, 80, night ? 26 : 34, 0, Math.PI * 2);
  g.fill();
  if (kind === "park") {
    g.fillStyle = k("#8ed68a", "#245a4c");
    g.fillRect(0, 270, 512, 114);
    [[70, 1], [180, 0.75], [300, 1.1], [440, 0.85]].forEach(([tx, s]) => {
      g.fillStyle = k("#9a6a44", "#4a3442");
      g.fillRect(tx - 8, 270 - 40 * s, 16, 70 * s);
      g.fillStyle = k("#4fae66", "#1b4a42");
      g.beginPath();
      g.arc(tx, 200 - 20 * s, 58 * s, 0, Math.PI * 2);
      g.fill();
    });
  } else if (kind === "sea") {
    g.fillStyle = k("#3f97d8", "#1c2f78");
    g.fillRect(0, 220, 512, 164);
    g.fillStyle = k("#f2d9a2", "#7a6a80");
    g.fillRect(0, 338, 512, 46);
    g.fillStyle = k("#ffffff", "#c9d3ff");
    g.beginPath();
    g.moveTo(150, 120);
    g.lineTo(150, 236);
    g.lineTo(222, 236);
    g.fill();
    g.fillRect(118, 240, 110, 14);
  } else {
    g.fillStyle = k("#9aa3bb", "#343a66");
    g.fillRect(0, 270, 512, 114);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 6; i++) g.fillRect(i * 96, 338, 54, 8);
    g.beginPath();
    g.ellipse(250, 236, 170, 30, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = x.p.cobalt;
    g.beginPath();
    g.moveTo(96, 228);
    g.lineTo(64, 140);
    g.lineTo(112, 140);
    g.lineTo(164, 220);
    g.fill();
    g.fillStyle = k("#c3c9de", "#a4aad6");
    g.beginPath();
    g.moveTo(220, 244);
    g.lineTo(300, 244);
    g.lineTo(210, 318);
    g.lineTo(168, 318);
    g.fill();
    g.fillStyle = k("#4b5170", "#ffd77a");
    for (let i = 0; i < 9; i++) g.fillRect(170 + i * 22, 224, 10, 11);
  }
}
