import math, json
C30 = math.cos(math.pi/6)

def r(v): return str(int(round(v)))

class Iso:
    def __init__(s, cx, cy, k=1.0):
        s.cx, s.cy, s.k = cx, cy, k
    def p(s, x, y, z=0):
        return (s.cx + (x - y) * C30 * s.k, s.cy + (x + y) * 0.5 * s.k - z * s.k)
    def pts(s, arr):
        return " ".join(r(a) + "," + r(b) for a, b in arr)
    def box(s, x, y, z, w, d, h, top, left, right, extra=""):
        A=s.p(x,y,z+h);B=s.p(x+w,y,z+h);C=s.p(x+w,y+d,z+h);D=s.p(x,y+d,z+h)
        E=s.p(x+w,y+d,z);F=s.p(x,y+d,z);G=s.p(x+w,y,z)
        return (f'<polygon points="{s.pts([D,C,E,F])}" fill="{left}"{extra}/>'
                f'<polygon points="{s.pts([B,G,E,C])}" fill="{right}"{extra}/>'
                f'<polygon points="{s.pts([A,B,C,D])}" fill="{top}"{extra}/>')
    def quad(s, corners, fill, extra=""):
        return f'<polygon points="{s.pts([s.p(*c) for c in corners])}" fill="{fill}"{extra}/>'
    # plane matrices for text/rects drawn flat on a face
    def m_left(s, x, y, z):
        # face at constant y (front-left face), u along +x, v down (-z)
        ox, oy = s.p(x, y, z)
        return f'matrix({C30*s.k:.3f},{0.5*s.k:.3f},0,{s.k:.3f},{ox:.1f},{oy:.1f})'
    def m_right(s, x, y, z):
        # face at constant x (front-right face), u along +y
        ox, oy = s.p(x, y, z)
        return f'matrix({-C30*s.k:.3f},{0.5*s.k:.3f},0,{s.k:.3f},{ox:.1f},{oy:.1f})'
    def m_back_left(s, x, y, z):
        # inner face of a wall at constant x, read left to right (u along -y)
        ox, oy = s.p(x, y, z)
        return f'matrix({C30*s.k:.3f},{-0.5*s.k:.3f},0,{s.k:.3f},{ox:.1f},{oy:.1f})'
    def m_top(s, x, y, z):
        ox, oy = s.p(x, y, z)
        return f'matrix({C30*s.k:.3f},{0.5*s.k:.3f},{-C30*s.k:.3f},{0.5*s.k:.3f},{ox:.1f},{oy:.1f})'

ICONS = {
 'tower': '<path d="M8 21V9l4-5 4 5v12M5 21h14M10 13h4M10 17h4"/>',
 'play': '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01"/>',
 'book': '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
 'me': '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
 'flame': '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
 'bolt': '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 'mic': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 'ear': '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 9a2 2 0 0 1 4 0"/>',
 'cards': '<rect x="4" y="6" width="12" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v13"/>',
 'phone': '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
 'check': '<path d="M5 12l5 5 9-10"/>',
 'back': '<path d="M15 5l-7 7 7 7"/>',
 'lock': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
}
def icon(name, size=22, color='currentColor', sw=2):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')

def page(title, fonts, helmet_css, body, w=390, h=844, props=None, lang='en'):
    props = props or {}
    props['$preview'] = {'width': w, 'height': h}
    dp = json.dumps(props, ensure_ascii=False).replace("&", "&amp;").replace("'", "&#39;")
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
<style>
body{{margin:0}}
{helmet_css}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{dp}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''

def tabbar(active, bg, fg, mut, accent, border, font):
    items = [('tower','Tower'),('play','Play'),('book','Library'),('me','Me')]
    out = []
    for k, lab in items:
        on = k == active
        col = accent if on else mut
        out.append(f'<a href="#" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;color:{col};font:{"700" if on else "600"} 12px {font};min-height:44px;justify-content:center">{icon(k,24,col)}{lab}</a>')
    return (f'<nav aria-label="Main" style="position:absolute;left:0;right:0;bottom:0;height:84px;padding:8px 12px 20px;box-sizing:border-box;'
            f'display:flex;background:{bg};border-top:1px solid {border}">' + "".join(out) + '</nav>')
