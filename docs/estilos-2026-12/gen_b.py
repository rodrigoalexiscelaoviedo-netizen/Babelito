import sys
sys.path.insert(0, '/tmp/claude-0/s/279064088888/scratchpad')
from gen_common import *

OUT = '/tmp/claude-0/s/279064088888/scratchpad/canvas/project/'
FONT = "Figtree,system-ui,sans-serif"
HEAD = "Fredoka,system-ui,sans-serif"
FONTS = "family=Fredoka:wght@600;700&family=Figtree:wght@500;600;700"
INK = "#2a2350"; MUT = "#6b6390"; CO = "#3047e5"; BG = "#f6efff"

CLAY = {
 'co': ('#a9b6ff', '#3047e5'), 'gold': ('#ffe7a8', '#f0a91e'), 'mint': ('#b8f5de', '#12a37a'),
 'rose': ('#ffc9d6', '#de3462'), 'ink': ('#5a5f96', '#1f2246'), 'cream': ('#ffffff', '#e2d9f5'),
 'navy': ('#3a417f', '#151a40'), 'skin': ('#ffe1c7', '#e8a77c'),
}
def defs():
    out = ['<defs>']
    for k, (a, b) in CLAY.items():
        out.append(f'<radialGradient id="g{k}" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>')
    out.append('<filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>')
    out.append('</defs>')
    return "".join(out)

def slab(cx, yb, w, h, k, rx=None, windows=0, win='#ffffff'):
    rx = rx or min(h / 2, 30)
    x = cx - w / 2; y = yb - h
    s = f'<rect x="{r(x+4)}" y="{r(y+8)}" width="{r(w)}" height="{r(h)}" rx="{r(rx)}" fill="#2a2350" opacity=".18" filter="url(#soft)"/>'
    s += f'<rect x="{r(x)}" y="{r(y)}" width="{r(w)}" height="{r(h)}" rx="{r(rx)}" fill="url(#g{k})"/>'
    s += f'<ellipse cx="{r(x+w*.3)}" cy="{r(y+h*.24)}" rx="{r(w*.2)}" ry="{r(h*.12)}" fill="#fff" opacity=".45"/>'
    if windows:
        step = w / (windows + 1)
        for i in range(windows):
            wx = x + step * (i + 1)
            s += f'<rect x="{r(wx-7)}" y="{r(y+h*.34)}" width="14" height="{r(h*.42)}" rx="7" fill="{win}" opacity=".85"/>'
    return s

def plush(x, y, s=1.0):
    p = []
    p.append(f'<ellipse cx="{r(x+4*s)}" cy="{r(y+44*s)}" rx="{r(40*s)}" ry="{r(9*s)}" fill="#2a2350" opacity=".18" filter="url(#soft)"/>')
    p.append(f'<path d="M{r(x+26*s)} {r(y+34*s)} q{r(34*s)} 2 {r(22*s)} {r(-34*s)}" stroke="url(#gink)" stroke-width="{r(11*s)}" fill="none" stroke-linecap="round"/>')
    p.append(f'<ellipse cx="{r(x)}" cy="{r(y+18*s)}" rx="{r(30*s)}" ry="{r(28*s)}" fill="url(#gink)"/>')
    p.append(f'<ellipse cx="{r(x)}" cy="{r(y+24*s)}" rx="{r(15*s)}" ry="{r(15*s)}" fill="#7a7fb6" opacity=".55"/>')
    p.append(f'<path d="M{r(x-24*s)} {r(y-22*s)} q{r(-6*s)} {r(-26*s)} {r(4*s)} {r(-30*s)} q{r(8*s)} {r(10*s)} {r(14*s)} {r(18*s)}z M{r(x+24*s)} {r(y-22*s)} q{r(6*s)} {r(-26*s)} {r(-4*s)} {r(-30*s)} q{r(-8*s)} {r(10*s)} {r(-14*s)} {r(18*s)}z" fill="url(#gink)"/>')
    p.append(f'<path d="M{r(x-20*s)} {r(y-26*s)} q{r(-2*s)} {r(-14*s)} {r(3*s)} {r(-18*s)} q{r(4*s)} {r(6*s)} {r(8*s)} {r(12*s)}z M{r(x+20*s)} {r(y-26*s)} q{r(2*s)} {r(-14*s)} {r(-3*s)} {r(-18*s)} q{r(-4*s)} {r(6*s)} {r(-8*s)} {r(12*s)}z" fill="#ffb3c6"/>')
    p.append(f'<ellipse cx="{r(x)}" cy="{r(y-14*s)}" rx="{r(28*s)}" ry="{r(24*s)}" fill="url(#gink)"/>')
    for dx in (-10, 10):
        p.append(f'<ellipse cx="{r(x+dx*s)}" cy="{r(y-16*s)}" rx="{r(6*s)}" ry="{r(7*s)}" fill="#ffc23d"/>'
                 f'<ellipse cx="{r(x+dx*s)}" cy="{r(y-15*s)}" rx="{r(3*s)}" ry="{r(5*s)}" fill="#1f2246"/>'
                 f'<circle cx="{r(x+(dx+2)*s)}" cy="{r(y-19*s)}" r="{1.8*s:.1f}" fill="#fff"/>')
        p.append(f'<ellipse cx="{r(x+dx*1.8*s)}" cy="{r(y-6*s)}" rx="{r(5*s)}" ry="{r(3*s)}" fill="#ff8fab" opacity=".7"/>')
    p.append(f'<path d="M{x-2.5*s:.1f} {y-8*s:.1f} h{5*s:.1f} l{-2.5*s:.1f} {2.6*s:.1f}z" fill="#ff8fab"/>')
    p.append(f'<path d="M{x-4*s:.1f} {y-4*s:.1f} q{2*s:.1f} {2.5*s:.1f} {4*s:.1f} 0 q{2*s:.1f} {2.5*s:.1f} {4*s:.1f} 0" stroke="#11142e" stroke-width="{1.4*s:.1f}" fill="none" stroke-linecap="round"/>')
    p.append(f'<ellipse cx="{r(x-12*s)}" cy="{r(y+40*s)}" rx="{r(10*s)}" ry="{r(6*s)}" fill="url(#gink)"/><ellipse cx="{r(x+12*s)}" cy="{r(y+40*s)}" rx="{r(10*s)}" ry="{r(6*s)}" fill="url(#gink)"/>')
    return "".join(p)

def gummy(x, y, w, h, k, rot=0, mark=None):
    s = f'<g transform="rotate({rot} {r(x+w/2)} {r(y+h/2)})">'
    s += f'<rect x="{r(x+3)}" y="{r(y+6)}" width="{w}" height="{h}" rx="10" fill="#2a2350" opacity=".18" filter="url(#soft)"/>'
    s += f'<rect x="{r(x)}" y="{r(y)}" width="{w}" height="{h}" rx="10" fill="url(#g{k})"/>'
    s += f'<rect x="{r(x+6)}" y="{r(y+5)}" width="{r(w*.4)}" height="5" rx="2.5" fill="#fff" opacity=".6"/></g>'
    if mark:
        c, t = mark
        s += f'<circle cx="{r(x+w)}" cy="{r(y)}" r="11" fill="{c}" stroke="#fff" stroke-width="3"/>{t}'
    return s

def bubble_pin(x, y, st, n):
    if st == 'done':
        c = '#12a37a'; inner = f'<path d="M{x-6} {y} l4 4 l8 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    elif st == 'now':
        c = '#3047e5'; inner = f'<text x="{x}" y="{y+6}" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="17" fill="#fff">{n}</text>'
    else:
        c = '#2a2350'; inner = f'<g transform="translate({x-9},{y-9}) scale(.75)" fill="none" stroke="#ffc23d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{ICONS["phone"]}</g>'
    ring = f'<circle cx="{x}" cy="{y}" r="26" fill="#3047e5" opacity=".18"/>' if st == 'now' else ''
    return ring + f'<circle cx="{x}" cy="{y+3}" r="18" fill="#2a2350" opacity=".2" filter="url(#soft)"/><circle cx="{x}" cy="{y}" r="18" fill="{c}" stroke="#fff" stroke-width="4"/>' + inner

def home():
    g = [defs(), f'<rect width="390" height="430" fill="{BG}"/>',
         '<circle cx="200" cy="210" r="170" fill="#ece0ff"/>',
         '<g fill="#ffc23d"><path d="M58 92 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z"/><path d="M332 70 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z"/></g>',
         '<g fill="#ff8fab" opacity=".7"><circle cx="80" cy="200" r="4"/><circle cx="350" cy="180" r="5"/><circle cx="310" cy="300" r="3"/></g>']
    # platform
    g.append('<ellipse cx="195" cy="384" rx="176" ry="34" fill="#0d7a59"/><ellipse cx="195" cy="370" rx="176" ry="34" fill="url(#gmint)"/>')
    g.append('<ellipse cx="140" cy="360" rx="60" ry="9" fill="#fff" opacity=".35"/>')
    # tower
    g.append(slab(195, 372, 230, 66, 'co', windows=4, win='#dfe5ff'))
    g.append(slab(195, 310, 204, 62, 'co', windows=4, win='#dfe5ff'))
    gold = slab(195, 252, 178, 60, 'gold')
    for i, xx in enumerate(range(118, 262, 36)):
        gold += f'<rect x="{xx}" y="{204 + (i % 2) * 4}" width="30" height="16" rx="7" fill="#fff" opacity=".28"/>'
        gold += f'<rect x="{xx+16}" y="{226 - (i % 2) * 2}" width="30" height="14" rx="7" fill="#fff" opacity=".2"/>'
    g.append(gold)
    g.append('<rect x="119" y="140" width="152" height="54" rx="27" fill="none" stroke="#3047e5" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".5"/>')
    g.append('<rect x="138" y="88" width="114" height="50" rx="25" fill="none" stroke="#3047e5" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".5"/>')
    g.append('<path d="M195 88 v-40" stroke="#2a2350" stroke-width="4" stroke-linecap="round"/><path d="M197 48 q18 -4 30 6 q-12 10 -30 6z" fill="url(#ggold)"/>')
    # door
    g.append('<path d="M170 372 v-28 a14 14 0 0 1 28 0 v28z" fill="url(#gnavy)"/>')
    # bricks
    chk = lambda x, y: f'<path d="M{x-5} {y} l3 4 l7 -8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    num = lambda x, y, n: f'<text x="{x}" y="{y+4}" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="12" fill="#3047e5">{n}</text>'
    g.append(gummy(300, 140, 46, 28, 'mint', -8, ('#12a37a', chk(346, 140))))
    g.append(gummy(312, 196, 46, 28, 'gold', 6, ('#fff', num(358, 196, 2))))
    g.append(gummy(292, 250, 46, 28, 'gold', -4, ('#fff', num(338, 250, 3))))
    # trees
    for (tx, ty, sc) in [(330, 356, 1.0), (62, 362, .8)]:
        g.append(f'<rect x="{r(tx-4*sc)}" y="{r(ty-18*sc)}" width="{r(8*sc)}" height="{r(20*sc)}" rx="4" fill="#c98a00"/>'
                 f'<circle cx="{tx}" cy="{r(ty-34*sc)}" r="{r(22*sc)}" fill="url(#gmint)"/><circle cx="{r(tx-7*sc)}" cy="{r(ty-41*sc)}" r="{r(6*sc)}" fill="#fff" opacity=".45"/>')
    g.append(plush(92, 318, 1.15))
    svg = (f'<svg width="390" height="430" viewBox="0 0 390 430" role="img" aria-label="Your tower in soft clay: two blue floors built, a butter-yellow floor under construction and two floors drawn as dotted outlines. Three jelly bricks float beside it; one is done. Maica, a plush cat, sits in front." '
           f'style="position:absolute;left:0;top:80px;display:block">' + "".join(g) + '</svg>')
    row = lambda ic, t, sub, st: (
        f'<div style="display:flex;align-items:center;gap:12px;height:54px;padding:0 14px;border-radius:22px;'
        + ('background:#dcf8ec;' if st == 'done' else 'background:#ffffff;box-shadow:0 0 0 3px #3047e5 inset,0 6px 0 #c7cdf9;' if st == 'next' else 'background:#f1eafc;')
        + f'"><span style="width:34px;height:34px;border-radius:14px;display:grid;place-items:center;background:{"#12a37a" if st=="done" else "#3047e5" if st=="next" else "#e2d9f5"};color:{"#fff" if st!="later" else MUT}">{icon(ic,18)}</span>'
        f'<span style="flex:1;min-width:0"><span style="display:block;font:700 15px {FONT};color:{INK}">{t}</span><span style="display:block;font:500 13px {FONT};color:{MUT}">{sub}</span></span>'
        + (icon('check', 20, '#12a37a', 3) if st == 'done' else f'<span style="font:700 13px {FONT};color:{CO}">3 min</span>' if st == 'next' else icon('lock', 18, '#9a92bd')) + '</div>')
    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{BG};font-family:{FONT};color:{INK}">
<header style="position:absolute;left:0;right:0;top:0;height:80px;padding:20px 20px 0;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between">
<div><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · 64% built</div><h1 style="margin:0;font:700 28px/1.15 {HEAD}">Good evening</h1></div>
<div style="display:flex;gap:6px;margin-top:4px"><span style="display:flex;align-items:center;gap:4px;height:36px;padding:0 12px;border-radius:18px;background:#fff;box-shadow:0 4px 0 #e2d9f5;font:700 14px {FONT}">{icon('flame',18,'#de3462')}12</span><span style="display:flex;align-items:center;gap:4px;height:36px;padding:0 12px;border-radius:18px;background:#fff;box-shadow:0 4px 0 #e2d9f5;font:700 14px {FONT}">{icon('bolt',18,'#c98a00')}1,240</span></div>
</header>
{svg}
<div style="position:absolute;left:14px;top:250px;width:150px;padding:10px 14px;border-radius:22px 22px 22px 6px;background:#fff;box-shadow:0 8px 20px rgba(42,35,80,.14);font:600 14px/1.3 {FONT}">One brick in. Airport next?</div>
<section style="position:absolute;left:0;right:0;top:470px;bottom:84px;padding:16px 16px 12px;box-sizing:border-box;background:#fff;border-radius:34px 34px 0 0;box-shadow:0 -10px 30px rgba(42,35,80,.10);display:flex;flex-direction:column;gap:7px">
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2px"><h2 style="margin:0;font:700 20px {HEAD}">Today’s bricks</h2><span style="font:700 14px {FONT};color:{MUT}">1 of 3</span></div>
{row('cards','Review','6 words from yesterday','done')}
{row('mic','Airport · Check-in desk','Talk your way to a window seat','next')}
{row('phone','Boss call · Gate agent','Unlocks after the desk','later')}
<a href="B-Airport.dc.html" style="margin-top:auto;height:52px;border-radius:26px;background:#3047e5;box-shadow:0 6px 0 #1e2ca0;color:#fff;display:flex;align-items:center;justify-content:center;font:700 18px {HEAD};text-decoration:none">Enter the airport</a>
</section>
{tabbar('tower', '#fff', INK, '#9a92bd', CO, '#efe8fb', FONT)}
</div>'''
    return page('B · Tower home', FONTS, '', body)

def bean(x, y, k, s=1.0, hair='#2a2350'):
    return (f'<ellipse cx="{r(x)}" cy="{r(y+2)}" rx="{r(16*s)}" ry="{r(5*s)}" fill="#2a2350" opacity=".18" filter="url(#soft)"/>'
            f'<rect x="{r(x-13*s)}" y="{r(y-42*s)}" width="{r(26*s)}" height="{r(44*s)}" rx="{r(13*s)}" fill="url(#g{k})"/>'
            f'<circle cx="{r(x)}" cy="{r(y-52*s)}" r="{r(12*s)}" fill="url(#gskin)"/>'
            f'<path d="M{x-12*s:.1f} {y-53*s:.1f} a12 12 0 0 1 {24*s:.1f} 0 q-12 -6 -24 0z" fill="{hair}"/>'
            f'<circle cx="{x-4*s:.1f}" cy="{y-51*s:.1f}" r="{1.6*s:.1f}" fill="#2a2350"/><circle cx="{x+4*s:.1f}" cy="{y-51*s:.1f}" r="{1.6*s:.1f}" fill="#2a2350"/>')

def airport():
    g = [defs(), f'<rect width="390" height="420" fill="#ece0ff"/>',
         '<rect x="0" y="300" width="390" height="120" fill="#e2d4fb"/>',
         '<ellipse cx="195" cy="352" rx="190" ry="42" fill="#d6c6f7"/>']
    # round window with plane
    g.append('<circle cx="86" cy="112" r="58" fill="url(#gcream)"/><circle cx="86" cy="112" r="46" fill="#9fb0ff"/>'
             '<circle cx="86" cy="112" r="46" fill="#ffe7a8" opacity=".45"/><path d="M50 124 h44 l14 -10 h8 l-8 13 h-58z M74 124 l-10 14 h8 l16 -14z" fill="#fff"/>'
             '<ellipse cx="70" cy="92" rx="14" ry="5" fill="#fff" opacity=".8"/>')
    # flight board
    rows = [('LHR', '18:40', '12', 'Boarding', '#7ff0c4'), ('JFK', '19:05', '8', 'On time', '#ffffff'), ('CDG', '19:30', '3', 'Delayed', '#ff9db5')]
    b = '<rect x="168" y="54" width="190" height="104" rx="22" fill="url(#gnavy)"/><text x="186" y="80" font-family="Fredoka,sans-serif" font-weight="600" font-size="11" fill="#a9b6ff">Flight   Time    Gate</text>'
    for k, (a, t, gt, st, col) in enumerate(rows):
        yy = 102 + k * 20
        b += (f'<text x="186" y="{yy}" font-family="Fredoka,sans-serif" font-weight="700" font-size="13" fill="#ffc23d">{a}</text>'
              f'<text x="222" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="13" fill="#fff">{t}</text>'
              f'<text x="266" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="13" fill="#fff">{gt}</text>'
              f'<text x="288" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="{col}">{st}</text>')
    g.append(b)
    # gate arch right edge
    g.append('<path d="M330 330 v-110 a40 40 0 0 1 80 0 v110z" fill="url(#gco)"/><path d="M344 330 v-104 a26 26 0 0 1 52 0 v104z" fill="#1e2ca0"/>'
             '<rect x="322" y="166" width="72" height="22" rx="11" fill="url(#gnavy)"/><text x="358" y="182" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="12" fill="#ffc23d">Gate 12</text>')
    # agent + desk
    g.append(bean(170, 236, 'co', 1.0, hair='#de3462'))
    g.append('<rect x="104" y="226" width="150" height="70" rx="26" fill="#2a2350" opacity=".18" filter="url(#soft)"/>'
             '<rect x="100" y="218" width="150" height="72" rx="26" fill="url(#ggold)"/><rect x="94" y="208" width="162" height="22" rx="11" fill="url(#gcream)"/>'
             '<rect x="140" y="246" width="70" height="20" rx="10" fill="url(#gnavy)"/><text x="175" y="260" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="11" fill="#ffc23d">Check-in</text>'
             '<ellipse cx="140" cy="218" rx="40" ry="4" fill="#fff" opacity=".6"/>')
    # plant
    g.append('<rect x="18" y="268" width="40" height="40" rx="14" fill="url(#gcream)"/><circle cx="38" cy="248" r="22" fill="url(#gmint)"/><circle cx="24" cy="262" r="14" fill="url(#gmint)"/><circle cx="31" cy="240" r="6" fill="#fff" opacity=".45"/>')
    # queue
    for px in (196, 296):
        g.append(f'<rect x="{px-6}" y="300" width="12" height="62" rx="6" fill="url(#gink)"/><circle cx="{px}" cy="298" r="9" fill="url(#gink)"/><ellipse cx="{px}" cy="364" rx="16" ry="5" fill="#2a2350" opacity=".25"/>')
    g.append('<path d="M204 304 Q246 330 288 304" stroke="#de3462" stroke-width="7" fill="none" stroke-linecap="round"/>')
    g.append(bean(226, 376, 'gold', 1.0, hair='#2a2350'))
    g.append(bean(268, 384, 'rose', 1.05, hair='#c98a00'))
    g.append('<rect x="296" y="350" width="40" height="44" rx="12" fill="url(#grose)"/><path d="M308 350 v-10 h16 v10" stroke="#2a2350" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="302" y="364" width="28" height="4" rx="2" fill="#fff" opacity=".5"/>')
    g.append(plush(80, 352, .9))
    for (x, y, st, n) in [(250, 208, "done", 1), (330, 52, 'done', 2), (246, 290, 'now', 3), (370, 150, 'boss', 4)]:
        g.append(bubble_pin(x, y, st, n))
    svg = (f'<svg width="390" height="420" viewBox="0 0 390 420" role="img" aria-label="The airport room in soft clay: a round window with a plane, a flight board, a check-in desk with an agent, a queue with two travellers and a suitcase, and gate 12. Pins mark four activities: desk and board done, queue next, gate locked for the boss call." '
           f'style="position:absolute;left:0;top:76px;display:block">' + "".join(g) + '</svg>')
    step = lambda n, lab, st: (f'<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px">'
        f'<span style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 14px {HEAD};'
        + ('background:#12a37a;color:#fff' if st == 'done' else 'background:#3047e5;color:#fff;box-shadow:0 0 0 4px #c7cdf9' if st == 'now' else 'background:#2a2350;color:#ffc23d')
        + '">' + (icon('check', 16, '#fff', 3) if st == 'done' else str(n) if st == 'now' else icon('phone', 15, '#ffc23d')) + '</span>'
        f'<span style="font:600 12px {FONT};color:{INK if st=="now" else MUT}">{lab}</span></div>')
    chip = lambda t: f'<span style="height:32px;padding:0 14px;border-radius:16px;background:#f1eafc;display:flex;align-items:center;font:700 13px {FONT};color:{CO}">{t}</span>'
    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:#ece0ff;font-family:{FONT};color:{INK}">
<header style="position:absolute;left:0;right:0;top:0;height:76px;padding:16px 16px 0;box-sizing:border-box;display:flex;align-items:center;gap:12px">
<a href="Main.dc.html" aria-label="Back to tower" style="width:44px;height:44px;border-radius:22px;background:#fff;box-shadow:0 4px 0 #d6c6f7;display:grid;place-items:center;color:{INK}">{icon('back',22)}</a>
<div style="flex:1"><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · Room 3</div><h1 style="margin:0;font:700 26px/1.1 {HEAD}">Airport</h1></div>
<span style="height:36px;padding:0 14px;border-radius:18px;background:#fff;box-shadow:0 4px 0 #d6c6f7;display:flex;align-items:center;font:700 14px {FONT}">2 of 4</span>
</header>
{svg}
<section style="position:absolute;left:0;right:0;top:494px;bottom:0;padding:16px 18px 26px;box-sizing:border-box;background:#fff;border-radius:34px 34px 0 0;box-shadow:0 -10px 30px rgba(42,35,80,.10);display:flex;flex-direction:column">
<div style="display:flex;gap:4px">{step(1,'Desk','done')}{step(2,'Board','done')}{step(3,'Queue','now')}{step(4,'Gate','boss')}</div>
<div style="height:2px;border-radius:1px;background:#f1eafc;margin:14px 0"></div>
<div style="font:600 13px {FONT};color:{MUT}">Next up</div>
<h2 style="margin:0 0 6px;font:700 22px {HEAD}">The queue</h2>
<p style="margin:0 0 12px;font:500 15px/1.45 {FONT};color:{MUT}">Six things travellers carry are hidden in the scene. Tap each one and say it out loud.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap">{chip('Vocabulary')}{chip('2 min')}{chip('+15 XP')}</div>
<a href="#" style="margin-top:auto;height:52px;border-radius:26px;background:#3047e5;box-shadow:0 6px 0 #1e2ca0;color:#fff;display:flex;align-items:center;justify-content:center;font:700 18px {HEAD};text-decoration:none">Start</a>
</section>
</div>'''
    return page('B · Airport room', FONTS, '', body)

if __name__ == '__main__':
    open(OUT + 'B-Home.dc.html', 'w').write(home())
    open(OUT + 'B-Airport.dc.html', 'w').write(airport())
