import sys, random
sys.path.insert(0, '/tmp/claude-0/s/279064088888/scratchpad')
from gen_common import *

OUT = '/tmp/claude-0/s/279064088888/scratchpad/canvas/project/'
FONT = "Figtree,system-ui,sans-serif"
HEAD = "Unbounded,system-ui,sans-serif"
FONTS = "family=Unbounded:wght@500;700&family=Figtree:wght@500;600;700"
TXT = "#eef0ff"; MUT = "#a4aad6"; GOLD = "#ffc23d"; BG = "#0f1230"

def stars(n, w, h, seed):
    random.seed(seed)
    return "".join(f'<circle cx="{random.randint(4,w-4)}" cy="{random.randint(4,h)}" r="{random.choice([0.8,1,1.2,1.6])}" fill="#fff" opacity="{random.choice([.4,.6,.9])}"/>' for _ in range(n))

def cat_sil(x, y, s=1.0, col='#070920'):
    return (f'<path d="M{r(x+12*s)} {r(y+18*s)} q{r(20*s)} 0 {r(14*s)} {r(-22*s)}" stroke="{col}" stroke-width="{r(5*s)}" fill="none" stroke-linecap="round"/>'
            f'<ellipse cx="{r(x)}" cy="{r(y+10*s)}" rx="{r(13*s)}" ry="{r(13*s)}" fill="{col}"/><circle cx="{r(x)}" cy="{r(y-8*s)}" r="{r(10*s)}" fill="{col}"/>'
            f'<path d="M{r(x-9*s)} {r(y-12*s)} l{r(-2*s)} {r(-11*s)} l{r(8*s)} {r(6*s)}z M{r(x+9*s)} {r(y-12*s)} l{r(2*s)} {r(-11*s)} l{r(-8*s)} {r(6*s)}z" fill="{col}"/>'
            f'<ellipse cx="{x-4*s:.1f}" cy="{y-9*s:.1f}" rx="{2.2*s:.1f}" ry="{2.8*s:.1f}" fill="#ffc23d"/><ellipse cx="{x+4*s:.1f}" cy="{y-9*s:.1f}" rx="{2.2*s:.1f}" ry="{2.8*s:.1f}" fill="#ffc23d"/>')

def defs():
    return ('<defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0e2a"/><stop offset="1" stop-color="#2b2f7a"/></linearGradient>'
            '<radialGradient id="glow"><stop offset="0" stop-color="#ffc23d" stop-opacity=".55"/><stop offset="1" stop-color="#ffc23d" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="mglow"><stop offset="0" stop-color="#eef0ff" stop-opacity=".35"/><stop offset="1" stop-color="#eef0ff" stop-opacity="0"/></radialGradient>'
            '<linearGradient id="tw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa6e6"/><stop offset=".6" stop-color="#dfe4ff"/><stop offset="1" stop-color="#eef0ff"/></linearGradient>'
            '<linearGradient id="tg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c98a00"/><stop offset=".6" stop-color="#ffc23d"/><stop offset="1" stop-color="#ffd77a"/></linearGradient></defs>')

def trap(x1, x2, y1, x3, x4, y2, fill, extra=''):
    return f'<polygon points="{x1},{y1} {x2},{y1} {x4},{y2} {x3},{y2}" fill="{fill}"{extra}/>'

def home():
    g = [defs(), '<rect width="390" height="450" fill="url(#nsky)"/>', stars(46, 390, 260, 3),
         '<circle cx="316" cy="76" r="60" fill="url(#mglow)"/><circle cx="316" cy="76" r="24" fill="#eef0ff"/><circle cx="326" cy="68" r="22" fill="#1a1d50"/>',
         '<path d="M0 250 L40 214 L82 236 L130 190 L176 226 L228 182 L280 222 L330 196 L390 230 V450 H0Z" fill="#1a1f55"/>',
         '<path d="M0 300 Q70 262 140 286 T280 276 T390 262 V450 H0Z" fill="#232a6e"/>']
    random.seed(7)
    g.append("".join(f'<rect x="{random.randint(6,380)}" y="{random.randint(284,316)}" width="2" height="2" fill="#ffd77a" opacity=".8"/>' for _ in range(26)))
    # tower
    g.append('<circle cx="195" cy="218" r="96" fill="url(#glow)"/>')
    g.append(trap(118, 272, 300, 110, 280, 380, 'url(#tw)'))
    g.append(trap(128, 262, 246, 118, 272, 300, 'url(#tw)'))
    g.append('<rect x="112" y="296" width="166" height="7" rx="2" fill="#c4c9e1"/><rect x="122" y="242" width="146" height="7" rx="2" fill="#c4c9e1"/>')
    for (y0, y1, xs) in [(312, 350, [134, 166, 198, 230, 254]), (258, 290, [142, 172, 202, 232])]:
        for x in xs:
            g.append(f'<path d="M{x} {y1} v-{y1-y0-8} a7 7 0 0 1 14 0 v{y1-y0-8}z" fill="#ffc23d"/>')
    g.append('<path d="M154 380 v-24 a14 14 0 0 1 28 0 v24z" fill="#ffc23d"/><path d="M158 380 v-22 a10 10 0 0 1 20 0 v22z" fill="#c98a00"/>')
    g.append(trap(138, 252, 192, 128, 262, 246, 'url(#tg)'))
    for y in (206, 220, 234):
        g.append(f'<line x1="{130 + (246 - y) * 0.19:.0f}" y1="{y}" x2="{260 - (246 - y) * 0.19:.0f}" y2="{y}" stroke="#8a5e00" stroke-width="1.3" opacity=".7"/>')
    for i, y in enumerate((192, 206, 220, 234)):
        off = 0 if i % 2 == 0 else 12
        for x in range(146 + off, 250, 24):
            g.append(f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y+14}" stroke="#8a5e00" stroke-width="1.3" opacity=".6"/>')
    g.append('<polygon points="146,145 244,145 252,192 138,192" fill="none" stroke="#a4aad6" stroke-width="1.6" stroke-dasharray="4 6" opacity=".7"/>')
    g.append('<polygon points="154,100 236,100 244,145 146,145" fill="none" stroke="#a4aad6" stroke-width="1.6" stroke-dasharray="4 6" opacity=".55"/>')
    g.append('<line x1="195" y1="100" x2="195" y2="62" stroke="#eef0ff" stroke-width="2.5"/><path d="M195 62 l26 7 l-26 7z" fill="#ffc23d"/>')
    # scaffold crane arm
    g.append('<path d="M252 192 L300 150 M262 192 L300 150" stroke="#a4aad6" stroke-width="2"/><line x1="300" y1="150" x2="300" y2="176" stroke="#a4aad6" stroke-width="1.5"/>')
    # bricks with glow
    for (x, y, done, n) in [(300, 176, False, 2), (318, 120, True, 0), (322, 220, False, 3)]:
        c = '#3ddba8' if done else '#ffc23d'
        g.append(f'<circle cx="{x+14}" cy="{y+8}" r="26" fill="url(#glow)"/>' if not done else '')
        g.append(f'<rect x="{x}" y="{y}" width="28" height="16" rx="4" fill="{c}"/><rect x="{x+3}" y="{y+3}" width="12" height="3" rx="1.5" fill="#fff" opacity=".6"/>')
        if done:
            g.append(f'<circle cx="{x+32}" cy="{y-2}" r="9" fill="#3ddba8"/><path d="M{x+28} {y-2} l3 3 l6 -6" stroke="#0f1230" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
        else:
            g.append(f'<circle cx="{x+32}" cy="{y-2}" r="9" fill="#0f1230" stroke="#ffc23d" stroke-width="2"/><text x="{x+32}" y="{y+2}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="#ffc23d">{n}</text>')
    # foreground hill + maica
    g.append('<path d="M0 360 Q60 330 120 352 Q200 384 280 360 Q340 342 390 356 V450 H0Z" fill="#11154a"/>')
    g.append(cat_sil(64, 322, 1.3))
    g.append('<path d="M0 404 Q100 380 200 400 T390 392 V450 H0Z" fill="#070920"/>')
    random.seed(11)
    g.append("".join(f'<circle cx="{random.randint(10,380)}" cy="{random.randint(330,420)}" r="1.8" fill="#ffd77a" opacity=".85"/>' for _ in range(9)))
    svg = (f'<svg width="390" height="450" viewBox="0 0 390 450" role="img" aria-label="Your tower at night, drawn in layered hills: two pale floors with lit windows, a glowing gold floor under construction and two floors as dotted outlines. Three bricks glow beside a crane; one is done. Maica sits on a hill in silhouette." '
           f'style="position:absolute;left:0;top:0;display:block">' + "".join(g) + '</svg>')
    row = lambda ic, t, sub, st: (
        f'<div style="display:flex;align-items:center;gap:12px;height:52px;padding:0 14px;border-radius:16px;'
        + ('background:rgba(61,219,168,.12);' if st == 'done' else 'background:rgba(255,194,61,.12);box-shadow:0 0 0 2px #ffc23d inset;' if st == 'next' else 'background:rgba(255,255,255,.06);')
        + f'"><span style="width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:{"#3ddba8" if st=="done" else "#ffc23d" if st=="next" else "rgba(255,255,255,.1)"};color:{"#0f1230" if st!="later" else MUT}">{icon(ic,18)}</span>'
        f'<span style="flex:1;min-width:0"><span style="display:block;font:700 15px {FONT};color:{TXT}">{t}</span><span style="display:block;font:500 13px {FONT};color:{MUT}">{sub}</span></span>'
        + (icon('check', 20, '#3ddba8', 3) if st == 'done' else f'<span style="font:700 13px {FONT};color:{GOLD}">3 min</span>' if st == 'next' else icon('lock', 18, MUT)) + '</div>')
    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{BG};font-family:{FONT};color:{TXT}">
{svg}
<header style="position:absolute;left:0;right:0;top:0;padding:20px 20px 0;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between">
<div><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · 64% built</div><h1 style="margin:4px 0 0;font:700 22px/1.1 {HEAD}">Good evening</h1></div>
<div style="display:flex;gap:6px;margin-top:4px"><span style="display:flex;align-items:center;gap:4px;height:34px;padding:0 10px;border-radius:12px;background:rgba(255,255,255,.1);font:700 14px {FONT}">{icon('flame',18,'#ff7a98')}12</span><span style="display:flex;align-items:center;gap:4px;height:34px;padding:0 10px;border-radius:12px;background:rgba(255,255,255,.1);font:700 14px {FONT}">{icon('bolt',18,GOLD)}1,240</span></div>
</header>
<div style="position:absolute;left:16px;top:226px;width:136px;padding:10px 12px;border-radius:16px 16px 16px 4px;background:#eef0ff;color:#0f1230;font:600 14px/1.3 {FONT}">One brick in. Airport next?</div>
<section style="position:absolute;left:0;right:0;top:446px;bottom:84px;padding:18px 16px 14px;box-sizing:border-box;background:#151a45;border-top:1px solid rgba(255,255,255,.08);border-radius:28px 28px 0 0;display:flex;flex-direction:column;gap:8px">
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px"><h2 style="margin:0;font:700 17px {HEAD}">Tonight’s bricks</h2><span style="font:700 14px {FONT};color:{MUT}">1 of 3</span></div>
{row('cards','Review','6 words from yesterday','done')}
{row('mic','Airport · Check-in desk','Talk your way to a window seat','next')}
{row('phone','Boss call · Gate agent','Unlocks after the desk','later')}
<a href="C-Airport.dc.html" style="margin-top:6px;height:52px;border-radius:16px;background:#ffc23d;box-shadow:0 5px 0 #c98a00;color:#0f1230;display:flex;align-items:center;justify-content:center;font:700 16px {HEAD};text-decoration:none">Enter the airport</a>
</section>
{tabbar('tower', '#0b0e2a', TXT, MUT, GOLD, 'rgba(255,255,255,.08)', FONT)}
</div>'''
    return page('C · Tower home', FONTS, '', body)

def sil(x, y, s=1.0):
    return (f'<rect x="{r(x-9*s)}" y="{r(y-34*s)}" width="{r(18*s)}" height="{r(34*s)}" rx="{r(9*s)}" fill="#070920"/>'
            f'<circle cx="{r(x)}" cy="{r(y-42*s)}" r="{r(8*s)}" fill="#070920"/>'
            f'<path d="M{x+7*s:.1f} {y-44*s:.1f} a8 8 0 0 1 0 6" stroke="#ffc23d" stroke-width="1.6" fill="none"/>'
            f'<path d="M{x+9*s:.1f} {y-26*s:.1f} v18" stroke="#ffc23d" stroke-width="1.4" opacity=".7"/>')

def npin(x, y, st, n):
    if st == 'done':
        c, fg, inner = '#3ddba8', '#0f1230', f'<path d="M{x-5} {y} l4 4 l7 -8" stroke="#0f1230" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    elif st == 'now':
        c, fg, inner = '#ffc23d', '#0f1230', f'<text x="{x}" y="{y+5}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="14" fill="#0f1230">{n}</text>'
    else:
        c, fg, inner = '#0f1230', '#ffc23d', f'<g transform="translate({x-8},{y-8}) scale(.68)" fill="none" stroke="#ffc23d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{ICONS["phone"]}</g>'
    ring = f'<circle cx="{x}" cy="{y}" r="30" fill="url(#glow)"/>' if st == 'now' else ''
    return ring + f'<circle cx="{x}" cy="{y}" r="15" fill="{c}" stroke="{"#ffc23d" if st=="boss" else "#0f1230"}" stroke-width="2.5"/>' + inner

def airport():
    g = [defs(), '<rect width="390" height="420" fill="url(#nsky)"/>', stars(30, 390, 150, 5)]
    # outside: distant city, control tower, runway
    g.append('<path d="M0 196 h30 v-10 h14 v10 h22 v-18 h10 v18 h40 v-6 h20 v6 h254 V230 H0Z" fill="#1a1f55"/>')
    g.append('<rect x="300" y="128" width="10" height="68" fill="#1a1f55"/><path d="M290 128 h30 l-4 -14 h-22z" fill="#1a1f55"/><rect x="296" y="118" width="18" height="6" fill="#ffd77a" opacity=".8"/>')
    g.append('<rect x="0" y="196" width="390" height="70" fill="#232a6e"/>')
    for i in range(9):
        t = i / 8
        xl = 160 - t * 150; xr = 230 + t * 150; y = 200 + t * 60
        g.append(f'<circle cx="{xl:.0f}" cy="{y:.0f}" r="{1.2+t*2:.1f}" fill="#ffd77a"/><circle cx="{xr:.0f}" cy="{y:.0f}" r="{1.2+t*2:.1f}" fill="#ffd77a"/>')
    # plane
    g.append('<g transform="translate(120 150)"><path d="M0 26 q4 -12 20 -12 h120 q18 0 22 8 q-4 8 -22 8 h-120 q-16 0 -20 -4z" fill="#dfe4ff"/>'
             '<path d="M60 22 l40 -2 l-34 26 h-14z" fill="#9aa6e6"/><path d="M128 14 l14 -18 h8 l-6 22z" fill="#9aa6e6"/>'
             + "".join(f'<rect x="{24+i*12}" y="18" width="5" height="4" rx="1" fill="#ffc23d"/>' for i in range(9)) +
             '<circle cx="156" cy="-2" r="3" fill="#ff7a98"/><circle cx="70" cy="46" r="2.5" fill="#3ddba8"/></g>')
    # window frame
    g.append('<rect x="0" y="0" width="390" height="16" fill="#070920"/><rect x="0" y="262" width="390" height="10" fill="#070920"/>')
    for x in (0, 128, 258, 384):
        g.append(f'<rect x="{x}" y="0" width="8" height="272" fill="#070920"/>')
    g.append('<rect x="0" y="120" width="390" height="5" fill="#070920"/>')
    # interior floor
    g.append('<rect x="0" y="270" width="390" height="150" fill="#0b0e2a"/><path d="M0 330 Q195 300 390 330" stroke="#ffc23d" stroke-width="1" opacity=".25" fill="none"/>')
    # flight board hanging
    rows = [('LHR', '18:40', '12', 'BOARDING', '#3ddba8'), ('JFK', '19:05', '8', 'ON TIME', '#eef0ff'), ('CDG', '19:30', '3', 'DELAYED', '#ff7a98')]
    g.append('<line x1="40" y1="16" x2="40" y2="40" stroke="#070920" stroke-width="3"/><line x1="130" y1="16" x2="130" y2="40" stroke="#070920" stroke-width="3"/>')
    b = '<rect x="18" y="38" width="138" height="74" rx="6" fill="#070920" stroke="#ffc23d" stroke-opacity=".4"/>'
    for k, (a, t, gt, st, col) in enumerate(rows):
        yy = 60 + k * 18
        b += (f'<text x="28" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="#ffc23d">{a}</text>'
              f'<text x="58" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="#eef0ff">{t}</text>'
              f'<text x="94" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="#eef0ff">{gt}</text>'
              f'<text x="108" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="8" fill="{col}">{st}</text>')
    g.append(b)
    # desk silhouette with lamp glow
    g.append('<circle cx="90" cy="300" r="70" fill="url(#glow)" opacity=".7"/>')
    g.append(sil(92, 300, 1.0))
    g.append('<path d="M20 300 h150 v62 h-150z" fill="#070920"/><rect x="16" y="296" width="158" height="6" rx="2" fill="#ffc23d"/>'
             '<rect x="62" y="318" width="64" height="16" rx="3" fill="#151a45"/><text x="94" y="330" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="9" fill="#ffc23d">CHECK-IN</text>')
    # gate sign
    g.append('<rect x="300" y="226" width="70" height="20" rx="4" fill="#ffc23d"/><text x="335" y="240" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="#0f1230">GATE 12</text>'
             '<path d="M310 272 v-14 h50 v14" stroke="#ffc23d" stroke-width="2" fill="none" opacity=".5"/>')
    # queue
    for px in (206, 296):
        g.append(f'<rect x="{px-3}" y="330" width="6" height="52" fill="#070920"/><circle cx="{px}" cy="330" r="5" fill="#070920" stroke="#ffc23d" stroke-width="1.2"/>')
    g.append('<path d="M210 334 Q251 352 292 334" stroke="#ff7a98" stroke-width="3" fill="none"/>')
    g.append(sil(236, 392, 1.05))
    g.append(sil(268, 398, 1.1))
    g.append('<rect x="310" y="366" width="30" height="34" rx="5" fill="#070920" stroke="#ffc23d" stroke-width="1.4" stroke-opacity=".6"/><path d="M318 366 v-8 h14 v8" stroke="#ffc23d" stroke-width="1.6" fill="none" opacity=".6"/>')
    g.append(cat_sil(186, 392, 1.05))
    for (x, y, st, n) in [(136, 276, 'done', 1), (156, 40, 'done', 2), (252, 318, 'now', 3), (335, 206, 'boss', 4)]:
        g.append(npin(x, y, st, n))
    svg = (f'<svg width="390" height="420" viewBox="0 0 390 420" role="img" aria-label="The airport at night through a big terminal window: a plane on the lit runway, a glowing flight board, the check-in desk with an agent in silhouette, a queue with two travellers and gate 12. Pins mark four activities: desk and board done, queue next, gate locked for the boss call." '
           f'style="position:absolute;left:0;top:76px;display:block">' + "".join(g) + '</svg>')
    step = lambda n, lab, st: (f'<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px">'
        f'<span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 13px {FONT};'
        + ('background:#3ddba8;color:#0f1230' if st == 'done' else 'background:#ffc23d;color:#0f1230;box-shadow:0 0 0 4px rgba(255,194,61,.25)' if st == 'now' else 'background:#0b0e2a;color:#ffc23d;box-shadow:0 0 0 1.5px #ffc23d inset')
        + '">' + (icon('check', 16, '#0f1230', 3) if st == 'done' else str(n) if st == 'now' else icon('phone', 15, '#ffc23d')) + '</span>'
        f'<span style="font:600 12px {FONT};color:{TXT if st=="now" else MUT}">{lab}</span></div>')
    chip = lambda t: f'<span style="height:30px;padding:0 12px;border-radius:10px;background:rgba(255,255,255,.08);display:flex;align-items:center;font:700 13px {FONT};color:{GOLD}">{t}</span>'
    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{BG};font-family:{FONT};color:{TXT}">
<header style="position:absolute;left:0;right:0;top:0;height:76px;padding:16px 16px 0;box-sizing:border-box;display:flex;align-items:center;gap:12px">
<a href="C-Home.dc.html" aria-label="Back to tower" style="width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.1);display:grid;place-items:center;color:{TXT}">{icon('back',22)}</a>
<div style="flex:1"><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · Room 3</div><h1 style="margin:2px 0 0;font:700 22px/1.1 {HEAD}">Airport</h1></div>
<span style="height:34px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.1);display:flex;align-items:center;font:700 14px {FONT}">2 of 4</span>
</header>
{svg}
<section style="position:absolute;left:0;right:0;top:494px;bottom:0;padding:16px 18px 26px;box-sizing:border-box;background:#151a45;border-top:1px solid rgba(255,255,255,.08);border-radius:28px 28px 0 0;display:flex;flex-direction:column">
<div style="display:flex;gap:4px">{step(1,'Desk','done')}{step(2,'Board','done')}{step(3,'Queue','now')}{step(4,'Gate','boss')}</div>
<div style="height:1px;background:rgba(255,255,255,.1);margin:14px 0"></div>
<div style="font:600 13px {FONT};color:{MUT}">Next up</div>
<h2 style="margin:2px 0 6px;font:700 20px {HEAD}">The queue</h2>
<p style="margin:0 0 12px;font:500 15px/1.45 {FONT};color:{MUT}">Six things travellers carry are hidden in the scene. Tap each one and say it out loud.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap">{chip('Vocabulary')}{chip('2 min')}{chip('+15 XP')}</div>
<a href="#" style="margin-top:auto;height:52px;border-radius:16px;background:#ffc23d;box-shadow:0 5px 0 #c98a00;color:#0f1230;display:flex;align-items:center;justify-content:center;font:700 16px {HEAD};text-decoration:none">Start</a>
</section>
</div>'''
    return page('C · Airport room', FONTS, '', body)

if __name__ == '__main__':
    open(OUT + 'C-Home.dc.html', 'w').write(home())
    open(OUT + 'C-Airport.dc.html', 'w').write(airport())
