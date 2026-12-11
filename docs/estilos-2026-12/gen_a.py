import sys
sys.path.insert(0, '/tmp/claude-0/s/279064088888/scratchpad')
from gen_common import *

OUT = '/tmp/claude-0/s/279064088888/scratchpad/canvas/project/'
FONT = "Figtree,system-ui,sans-serif"
HEAD = "Unbounded,system-ui,sans-serif"
FONTS = "family=Unbounded:wght@500;700&family=Figtree:wght@500;600;700"
INK = "#171a3a"; MUT = "#545980"; CO = "#3047e5"; GOLD = "#ffc23d"; MINT = "#0a8562"

COB = ('#8a99ff', '#3047e5', '#1e2ca0')
GLD = ('#ffe08f', '#ffc23d', '#c98a00')
GRS = ('#6fe0b6', '#0a8562', '#08684d')

def maica(x, y, s=1.0, wave=False):
    tail = f'<path d="M{r(x+14*s)} {r(y+20*s)} q{r(18*s)} -2 {r(12*s)} {r(-20*s)}" stroke="{INK}" stroke-width="{r(5*s)}" fill="none" stroke-linecap="round"/>'
    body = f'<ellipse cx="{r(x)}" cy="{r(y+12*s)}" rx="{r(14*s)}" ry="{r(13*s)}" fill="{INK}"/>'
    head = f'<circle cx="{r(x)}" cy="{r(y-6*s)}" r="{r(11*s)}" fill="{INK}"/>'
    ears = (f'<path d="M{r(x-10*s)} {r(y-10*s)} l{r(-2*s)} {r(-12*s)} l{r(9*s)} {r(6*s)}z M{r(x+10*s)} {r(y-10*s)} l{r(2*s)} {r(-12*s)} l{r(-9*s)} {r(6*s)}z" fill="{INK}"/>')
    eyes = (f'<ellipse cx="{r(x-4*s)}" cy="{r(y-7*s)}" rx="{2.4*s:.1f}" ry="{3*s:.1f}" fill="{GOLD}"/>'
            f'<ellipse cx="{r(x+4*s)}" cy="{r(y-7*s)}" rx="{2.4*s:.1f}" ry="{3*s:.1f}" fill="{GOLD}"/>'
            f'<path d="M{x-1.5*s:.1f} {y-2*s:.1f} h{3*s:.1f} l{-1.5*s:.1f} {1.6*s:.1f}z" fill="#ff7a98"/>')
    arm = ''
    if wave:
        arm = f'<path d="M{r(x-10*s)} {r(y+6*s)} q{r(-10*s)} {r(-8*s)} {r(-8*s)} {r(-20*s)}" stroke="{INK}" stroke-width="{r(5*s)}" fill="none" stroke-linecap="round"/>'
    shadow = f'<ellipse cx="{r(x+4*s)}" cy="{r(y+25*s)}" rx="{r(18*s)}" ry="{r(5*s)}" fill="#08684d" opacity=".45"/>'
    return shadow + tail + body + arm + head + ears + eyes

def tree(I, x, y, z=0, sc=1.0):
    t = I.box(x-3, y-3, z, 6, 6, 14*sc, '#c98a00', '#a06a00', '#7a5000')
    t += I.box(x-11*sc, y-11*sc, z+12*sc, 22*sc, 22*sc, 18*sc, *GRS)
    t += I.box(x-7*sc, y-7*sc, z+30*sc, 14*sc, 14*sc, 12*sc, '#8ae8c4', '#12a37a', '#0a8562')
    return t

def brick_lines(I, face, x0, y0, z0, length, height, rows=4, col='#c98a00'):
    out = []
    rh = height / rows
    for i in range(1, rows):
        z = z0 + i * rh
        if face == 'L':
            a, b = I.p(x0, y0, z), I.p(x0 + length, y0, z)
        else:
            a, b = I.p(x0, y0, z), I.p(x0, y0 + length, z)
        out.append(f'<line x1="{r(a[0])}" y1="{r(a[1])}" x2="{r(b[0])}" y2="{r(b[1])}" stroke="{col}" stroke-width="1.4" opacity=".7"/>')
    bw = 22
    for i in range(rows):
        za, zb = z0 + i * rh, z0 + (i + 1) * rh
        off = 0 if i % 2 == 0 else bw / 2
        u = off + bw
        while u < length - 4:
            if face == 'L':
                a, b = I.p(x0 + u, y0, za), I.p(x0 + u, y0, zb)
            else:
                a, b = I.p(x0, y0 + u, za), I.p(x0, y0 + u, zb)
            out.append(f'<line x1="{r(a[0])}" y1="{r(a[1])}" x2="{r(b[0])}" y2="{r(b[1])}" stroke="{col}" stroke-width="1.4" opacity=".7"/>')
            u += bw
    return "".join(out)

def windows(I, x0, y0, z, s, h, fill, glow=False):
    out = []
    n = 4 if s > 120 else 3
    step = (s - 24) / n
    for k in range(n):
        u = 12 + k * step + (step - 12) / 2
        out.append(f'<rect x="{u:.1f}" y="{-h+12:.1f}" width="12" height="{h-24:.1f}" rx="6" fill="{fill}" transform="{I.m_left(x0, y0 + s, z)}"/>')
        out.append(f'<rect x="{u:.1f}" y="{-h+12:.1f}" width="12" height="{h-24:.1f}" rx="6" fill="{fill}" opacity=".8" transform="{I.m_right(x0 + s, y0, z)}"/>')
    return "".join(out)

def home():
    I = Iso(195, 262, 0.85)
    g = []
    g.append('<defs><linearGradient id="skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8ff"/><stop offset="1" stop-color="#f3f4fa"/></linearGradient></defs>')
    g.append('<rect width="390" height="420" fill="url(#skyA)"/>')
    g.append('<circle cx="54" cy="58" r="26" fill="#ffd77a"/>')
    g.append('<g fill="#fff" opacity=".9"><ellipse cx="300" cy="70" rx="34" ry="11"/><ellipse cx="322" cy="62" rx="20" ry="10"/><ellipse cx="96" cy="150" rx="26" ry="8"/></g>')
    # island
    g.append(I.box(-110, -110, -34, 220, 220, 34, *GRS))
    g.append(I.box(-110, -110, -34, 220, 220, 0.01, *GRS))
    # stone path
    for i, (x, y) in enumerate([(-64, 96), (-58, 76), (-50, 58), (-40, 44)]):
        g.append(I.box(x - 6, y - 5, 0, 12, 10, 2, '#f3f4fa', '#c4c9e1', '#a9b0d6'))
    # tower shadow (light from left -> shadow to the right)
    sh = [I.p(75, -75, 0), I.p(108, -40, 0), I.p(108, 75, 0), I.p(75, 75, 0)]
    g.append(f'<polygon points="{I.pts(sh)}" fill="#08684d" opacity=".35"/>')
    floors = [('A1', 150, 46, COB, True), ('A2', 132, 44, COB, True), ('B1', 114, 44, GLD, True), ('B2', 96, 40, None, False), ('C1', 78, 38, None, False)]
    z = 0
    labels = []
    for name, s, h, col, solid in floors:
        o = -s / 2
        if solid:
            g.append(I.box(o, o, z, s, s, h, *col))
            if name == 'B1':
                g.append(brick_lines(I, 'L', o, o + s, z, s, h))
                g.append(brick_lines(I, 'R', o + s, o, z, s, h, col='#8a5e00'))
            else:
                g.append(windows(I, o, o, z, s, h, '#c4ceff'))
                # cornice
                g.append(I.box(o - 3, o - 3, z + h - 5, s + 6, s + 6, 5, '#b4bfff', '#4659f0', '#26339f'))
        else:
            A = [I.p(o, o, z + h), I.p(o + s, o, z + h), I.p(o + s, o + s, z + h), I.p(o, o + s, z + h)]
            Bt = [I.p(o, o + s, z), I.p(o + s, o + s, z), I.p(o + s, o, z)]
            g.append(f'<polygon points="{I.pts(A)}" fill="none" stroke="#3047e5" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>')
            g.append(f'<polyline points="{I.pts([Bt[0], A[3]])}" fill="none" stroke="#3047e5" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>')
            g.append(f'<polyline points="{I.pts([Bt[1], A[2]])}" fill="none" stroke="#3047e5" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>')
            g.append(f'<polyline points="{I.pts([Bt[2], A[1]])}" fill="none" stroke="#3047e5" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>')
            g.append(f'<polyline points="{I.pts([Bt[0], Bt[1], Bt[2]])}" fill="none" stroke="#3047e5" stroke-width="1.6" stroke-dasharray="5 5" opacity=".55"/>')
        lx, ly = I.p(o, o + s, z + h / 2)
        labels.append((name, lx, ly, solid, name == 'B1'))
        z += h
    # door on A1
    g.append(f'<path d="M0 0 h18 v-26 a9 9 0 0 0 -18 0z" fill="{INK}" transform="{I.m_left(-75 + 66, 75, 0)}"/>')
    # flag
    tx, ty = I.p(0, 0, z)
    g.append(f'<line x1="{r(tx)}" y1="{r(ty)}" x2="{r(tx)}" y2="{r(ty-44)}" stroke="{INK}" stroke-width="2.5"/><path d="M{r(tx)} {r(ty-44)} l28 8 l-28 8z" fill="{GOLD}"/>')
    # trees
    g.append(tree(I, 80, 80))
    g.append(tree(I, -92, -40, 0, .8))
    g.append(tree(I, 92, 10, 0, .7))
    # floating bricks (3 of today), first one already set -> mint check
    bx = [(80, -70, 158, True), (98, -36, 132, False), (90, 2, 104, False)]
    for i, (x, y, zz, done) in enumerate(bx):
        sx, sy = I.p(x + 10, y + 7, 0)
        g.append(f'<ellipse cx="{r(sx)}" cy="{r(sy)}" rx="12" ry="5" fill="#08684d" opacity=".35"/>')
        if done:
            g.append(I.box(x, y, zz, 30, 16, 15, '#9cf0cf', '#12a37a', '#0a8562'))
        else:
            g.append(I.box(x, y, zz, 30, 16, 15, *GLD))
        cx_, cy_ = I.p(x + 15, y + 8, zz + 15)
        g.append(f'<circle cx="{r(cx_+20)}" cy="{r(cy_-14)}" r="9" fill="{"#0a8562" if done else "#fff"}" stroke="{"none" if done else "#3047e5"}" stroke-width="2"/>')
        g.append(f'<text x="{r(cx_+20)}" y="{r(cy_-10)}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="11" fill="{"#fff" if done else "#3047e5"}">{"✓" if done else i+1}</text>')
    # labels
    for name, lx, ly, solid, cur in []:
        w = 52 if cur else 30
        bg = '#171a3a' if cur else ('#fff' if solid else '#eef0ff')
        fg = '#ffc23d' if cur else ('#3047e5' if solid else '#8a90b8')
        txt = 'B1 · 64%' if cur else name
        if cur: w = 66
        g.append(f'<rect x="{r(lx-w-10)}" y="{r(ly-11)}" width="{w}" height="22" rx="11" fill="{bg}"/>')
        g.append(f'<text x="{r(lx-10-w/2)}" y="{r(ly+4)}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="12" fill="{fg}">{txt}</text>')
    mx, my = I.p(-60, 70, 0)
    g.append(maica(mx, my - 22, 1.15, wave=True))
    svg = (f'<svg width="390" height="420" viewBox="0 0 390 420" role="img" aria-label="Your tower as a small island diorama: floors A1 and A2 built in blue, floor B1 in gold under construction, B2 and C1 outlined. Three bricks float beside B1; one is done. Maica the cat waves by the door." '
           f'style="position:absolute;left:0;top:88px;display:block">' + "".join(g) + '</svg>')

    row = lambda ic, t, sub, state: (
        f'<div style="display:flex;align-items:center;gap:12px;height:52px;padding:0 14px;border-radius:16px;'
        + ('background:#e9fbf3;' if state == 'done' else 'background:#fff;box-shadow:0 0 0 2px #3047e5 inset,0 4px 0 #1e2ca0;' if state == 'next' else 'background:#f3f4fa;')
        + f'"><span style="width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:{"#0a8562" if state=="done" else "#3047e5" if state=="next" else "#dde0ef"};color:{"#fff" if state!="later" else "#545980"}">{icon(ic,18)}</span>'
        f'<span style="flex:1;min-width:0"><span style="display:block;font:700 15px {FONT};color:{INK}">{t}</span><span style="display:block;font:500 13px {FONT};color:{MUT}">{sub}</span></span>'
        + (icon('check', 20, MINT, 3) if state == 'done' else f'<span style="font:700 13px {FONT};color:{CO}">3 min</span>' if state == 'next' else icon('lock', 18, '#8a90b8')) + '</div>')

    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:#f3f4fa;font-family:{FONT};color:{INK}">
<header style="position:absolute;left:0;right:0;top:0;height:88px;padding:20px 20px 0;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;background:#cfd8ff">
<div><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · 64% built</div><h1 style="margin:4px 0 0;font:700 22px/1.1 {HEAD}">Good evening</h1></div>
<div style="display:flex;gap:6px;margin-top:4px"><span style="display:flex;align-items:center;gap:4px;height:34px;padding:0 10px;border-radius:12px;background:#fff;font:700 14px {FONT}">{icon('flame',18,'#de3462')}12</span><span style="display:flex;align-items:center;gap:4px;height:34px;padding:0 10px;border-radius:12px;background:#fff;font:700 14px {FONT}">{icon('bolt',18,'#c98a00')}1,240</span></div>
</header>
{svg}
<div style="position:absolute;left:14px;top:246px;width:150px;padding:10px 12px;border-radius:16px 16px 16px 4px;background:#fff;box-shadow:0 6px 18px rgba(23,26,58,.14);font:600 14px/1.3 {FONT}">One brick in. Ready for the airport?</div>
<section style="position:absolute;left:0;right:0;top:446px;bottom:84px;padding:18px 16px 14px;box-sizing:border-box;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -10px 30px rgba(23,26,58,.10);display:flex;flex-direction:column;gap:8px">
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px"><h2 style="margin:0;font:700 17px {HEAD}">Today’s bricks</h2><span style="font:700 14px {FONT};color:{MUT}">1 of 3</span></div>
{row('cards','Review','6 words from yesterday','done')}
{row('mic','Airport · Check-in desk','Talk your way to a window seat','next')}
{row('phone','Boss call · Gate agent','Unlocks after the desk','later')}
<a href="A-Airport.dc.html" style="margin-top:6px;height:52px;border-radius:16px;background:#3047e5;box-shadow:0 5px 0 #1e2ca0;color:#fff;display:flex;align-items:center;justify-content:center;font:700 16px {HEAD};text-decoration:none">Enter the airport</a>
</section>
{tabbar('tower', '#fff', INK, '#8a90b8', CO, '#dde0ef', FONT)}
</div>'''
    return page('A · Tower home', FONTS, '', body)

if __name__ == '__main__':
    open(OUT + 'Main.dc.html', 'w').write(home())
    print(len(home()))

def person(x, y, col, s=1.0, head='#f2c6a0', hair=INK):
    return (f'<ellipse cx="{r(x)}" cy="{r(y+2)}" rx="{r(9*s)}" ry="{r(3.5*s)}" fill="#000" opacity=".15"/>'
            f'<rect x="{r(x-7*s)}" y="{r(y-30*s)}" width="{r(14*s)}" height="{r(30*s)}" rx="{r(7*s)}" fill="{col}"/>'
            f'<circle cx="{r(x)}" cy="{r(y-37*s)}" r="{r(7*s)}" fill="{head}"/>'
            f'<path d="M{x-7*s:.1f} {y-38*s:.1f} a7 7 0 0 1 {14*s:.1f} 0 q-7 -3 -14 0z" fill="{hair}"/>')

def pin(x, y, state, num):
    if state == 'done':
        c, inner = '#0a8562', f'<path d="M{x-5} {y} l4 4 l7 -8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    elif state == 'now':
        c, inner = '#3047e5', f'<text x="{x}" y="{y+5}" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="14" fill="#fff">{num}</text>'
    else:
        c, inner = '#171a3a', f'<g transform="translate({x-8},{y-8}) scale(.68)" fill="none" stroke="#ffc23d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{ICONS["phone"]}</g>'
    ring = f'<circle cx="{x}" cy="{y}" r="22" fill="#3047e5" opacity=".18"/>' if state == 'now' else ''
    return (ring + f'<path d="M{x} {y+24} l-6 -10 h12z" fill="{c}"/>'
            f'<circle cx="{x}" cy="{y}" r="15" fill="{c}" stroke="#fff" stroke-width="3"/>' + inner)

def airport():
    I = Iso(195, 236, 0.95)
    g = ['<defs><linearGradient id="skyW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa2ff"/><stop offset="1" stop-color="#ffe3a3"/></linearGradient></defs>',
         '<rect width="390" height="412" fill="#dfe5ff"/>']
    # slab + tiles
    g.append(I.box(-110, -110, -16, 220, 220, 16, '#ffffff', '#c4c9e1', '#a9b0d6'))
    for i in range(6):
        for j in range(6):
            if (i + j) % 2 == 0:
                x0, y0 = -110 + i * 36.67, -110 + j * 36.67
                g.append(I.quad([(x0, y0, 0), (x0 + 36.67, y0, 0), (x0 + 36.67, y0 + 36.67, 0), (x0, y0 + 36.67, 0)], '#eef0ff'))
    # walls
    g.append(I.box(-110, -118, 0, 220, 8, 112, '#8a99ff', '#dde3ff', '#b9c3ff'))
    g.append(I.box(-118, -118, 0, 8, 228, 112, '#8a99ff', '#9fb0ff', '#c9d1ff'))
    # window on left wall (face x=-110)
    g.append(f'<g transform="{I.m_back_left(-110, 0, 96)}"><rect width="96" height="54" rx="6" fill="#171a3a"/><rect x="4" y="4" width="88" height="46" rx="4" fill="url(#skyW)"/>'
             f'<path d="M20 30 h40 l10 -6 h6 l-6 8 h-50z M44 30 l-8 10 h6 l12 -10z" fill="#ffffff"/><rect x="0" y="50" width="96" height="6" fill="#c4c9e1"/></g>')
    # gate on left wall
    g.append(f'<g transform="{I.m_back_left(-110, 96, 92)}"><rect x="2" y="0" width="58" height="16" rx="4" fill="#171a3a"/><text x="31" y="12" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="10" fill="#ffc23d">GATE 12</text>'
             f'<path d="M6 92 v-52 a25 25 0 0 1 50 0 v52z" fill="#1e2ca0"/><path d="M12 92 v-50 a19 19 0 0 1 38 0 v50z" fill="#3047e5"/><rect x="29" y="40" width="4" height="52" fill="#1e2ca0"/></g>')
    # flight board on back wall (face y=-110)
    rows = [('LHR', '18:40', '12', 'BOARDING', '#3ddba8'), ('JFK', '19:05', '8', 'ON TIME', '#ffffff'), ('CDG', '19:30', '3', 'DELAYED', '#ff7a98')]
    b = '<rect width="118" height="60" rx="5" fill="#171a3a"/><text x="8" y="13" font-family="Figtree,sans-serif" font-weight="700" font-size="8" fill="#8a99ff">FLIGHT   TIME    GATE</text>'
    for k, (c1, c2, c3, c4, col) in enumerate(rows):
        yy = 27 + k * 13
        b += (f'<text x="8" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="9" fill="#ffc23d">{c1}</text>'
              f'<text x="32" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="9" fill="#fff">{c2}</text>'
              f'<text x="62" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="9" fill="#fff">{c3}</text>'
              f'<text x="74" y="{yy}" font-family="Figtree,sans-serif" font-weight="700" font-size="7" fill="{col}">{c4}</text>')
    g.append(f'<g transform="{I.m_left(-96, -110, 100)}">{b}</g>')
    # objects (back to front)
    ax, ay = I.p(-2, -98, 30)
    g.append(person(ax, ay, '#1e2ca0', 1.05, hair='#de3462'))
    g.append(I.box(-44, -86, 0, 88, 26, 34, '#fff4d6', '#ffc23d', '#c98a00'))
    g.append(I.box(-46, -88, 34, 92, 30, 4, '#ffffff', '#dde0ef', '#c4c9e1'))
    g.append(f'<g transform="{I.m_left(-30, -60, 26)}"><rect width="60" height="12" rx="3" fill="#171a3a"/><text x="30" y="9" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="700" font-size="8" fill="#ffc23d">CHECK-IN</text></g>')
    g.append(I.box(-24, -84, 38, 14, 10, 12, '#c4ceff', '#3047e5', '#1e2ca0'))
    # plant
    g.append(I.box(78, -100, 0, 18, 18, 18, '#ffffff', '#c4c9e1', '#a9b0d6'))
    for (dx, dy, dz, rr) in [(87, -91, 30, 13), (80, -96, 42, 9), (94, -86, 40, 8)]:
        px, py = I.p(dx, dy, dz)
        g.append(f'<circle cx="{r(px)}" cy="{r(py)}" r="{rr}" fill="#12a37a"/><circle cx="{r(px-3)}" cy="{r(py-3)}" r="{rr*.5:.0f}" fill="#3ddba8"/>')
    # queue posts and belts
    posts = [(20, -20), (20, 70), (100, -20), (100, 70)]
    tops = []
    for (x, y) in posts:
        g.append(I.box(x - 2, y - 2, 0, 4, 4, 30, '#c4c9e1', '#545980', '#171a3a'))
        tops.append(I.p(x, y, 28))
    for a_, b_ in [(0, 1), (2, 3)]:
        A, B = tops[a_], tops[b_]
        g.append(f'<path d="M{r(A[0])} {r(A[1])} Q{r((A[0]+B[0])/2)} {r((A[1]+B[1])/2+8)} {r(B[0])} {r(B[1])}" stroke="#de3462" stroke-width="3" fill="none"/>')
    for (x, y, col, hd, hr) in [(60, 0, '#ffc23d', '#8a5a3c', INK), (60, 40, '#de3462', '#f2c6a0', '#c98a00')]:
        px, py = I.p(x, y, 0)
        g.append(person(px, py, col, 1.0, head=hd, hair=hr))
    g.append(I.box(70, 50, 0, 20, 10, 24, '#ffd0dc', '#de3462', '#a8234a'))
    g.append(I.box(76, 54, 24, 8, 2, 5, '#545980', '#171a3a', '#171a3a'))
    # maica on the slab front
    mx, my = I.p(-70, 70, 0)
    g.append(maica(mx, my - 22, 1.0))
    # pins
    for (x, y, z, st, n) in [(0, -74, 70, 'done', 1), (-36, -110, 122, 'done', 2), (60, 25, 74, 'now', 3), (-110, 62, 120, 'boss', 4)]:
        px, py = I.p(x, y, z)
        g.append(pin(round(px), round(py), st, n))
    svg = (f'<svg width="390" height="412" viewBox="0 0 390 412" role="img" aria-label="The airport room as a diorama: check-in desk with an agent, a flight board, a queue with two travellers and a suitcase, a window and gate 12. Pins mark four activities: desk and board done, queue next, gate locked for the boss call." '
           f'style="position:absolute;left:0;top:76px;display:block">' + "".join(g) + '</svg>')
    step = lambda n, lab, st: (f'<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px">'
        f'<span style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 13px {FONT};'
        + ('background:#0a8562;color:#fff' if st == 'done' else 'background:#3047e5;color:#fff;box-shadow:0 0 0 4px #c4ceff' if st == 'now' else 'background:#171a3a;color:#ffc23d')
        + f'">' + (icon('check', 16, '#fff', 3) if st == 'done' else str(n) if st == 'now' else icon('phone', 15, '#ffc23d')) + f'</span>'
        f'<span style="font:600 12px {FONT};color:{INK if st=="now" else MUT};text-align:center">{lab}</span></div>')
    chip = lambda t: f'<span style="height:30px;padding:0 12px;border-radius:10px;background:#eef0ff;display:flex;align-items:center;font:700 13px {FONT};color:{CO}">{t}</span>'
    body = f'''<div style="position:relative;width:390px;height:844px;overflow:hidden;background:#dfe5ff;font-family:{FONT};color:{INK}">
<header style="position:absolute;left:0;right:0;top:0;height:76px;padding:16px 16px 0;box-sizing:border-box;display:flex;align-items:center;gap:12px">
<a href="Main.dc.html" aria-label="Back to tower" style="width:44px;height:44px;border-radius:14px;background:#fff;display:grid;place-items:center;color:{INK}">{icon('back',22)}</a>
<div style="flex:1"><div style="font:600 13px {FONT};color:{MUT}">Floor B1 · Room 3</div><h1 style="margin:2px 0 0;font:700 22px/1.1 {HEAD}">Airport</h1></div>
<span style="height:34px;padding:0 12px;border-radius:12px;background:#fff;display:flex;align-items:center;font:700 14px {FONT}">2 of 4</span>
</header>
{svg}
<section style="position:absolute;left:0;right:0;top:494px;bottom:0;padding:16px 18px 26px;box-sizing:border-box;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -10px 30px rgba(23,26,58,.10);display:flex;flex-direction:column">
<div style="display:flex;gap:4px">{step(1,'Desk','done')}{step(2,'Board','done')}{step(3,'Queue','now')}{step(4,'Gate','boss')}</div>
<div style="height:1px;background:#dde0ef;margin:14px 0"></div>
<div style="font:600 13px {FONT};color:{MUT}">Next up</div>
<h2 style="margin:2px 0 6px;font:700 20px {HEAD}">The queue</h2>
<p style="margin:0 0 12px;font:500 15px/1.45 {FONT};color:{MUT}">Six things travellers carry are hidden in the scene. Tap each one and say it out loud.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap">{chip('Vocabulary')}{chip('2 min')}{chip('+15 XP')}</div>
<a href="#" style="margin-top:auto;height:52px;border-radius:16px;background:#3047e5;box-shadow:0 5px 0 #1e2ca0;color:#fff;display:flex;align-items:center;justify-content:center;font:700 16px {HEAD};text-decoration:none">Start</a>
</section>
</div>'''
    return page('A · Airport room', FONTS, '', body)

open(OUT + 'A-Airport.dc.html', 'w').write(airport())
