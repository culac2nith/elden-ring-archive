"""Draw the original vector plate used on the archive's cover. Standard-library only."""
from math import sin,cos,radians,pi
from pathlib import Path
from random import Random
rng=Random(73391)
out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 260" fill="none">']
def path(d,color='#e9c98a',w=1,opacity=1,fill='none'):
    out.append(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{w:.2f}" opacity="{opacity:.2f}" stroke-linejoin="round" stroke-linecap="round"/>')
def circle(x,y,r,col,w,alpha):
    out.append(f'<circle cx="{x}" cy="{y}" r="{r}" stroke="{col}" stroke-width="{w}" opacity="{alpha}"/>')
# Fine engraved rings recall the arcs of the Elden Ring. Break the outer arc at the roots.
for r,w,a in [(99,.65,.48),(95,.4,.43),(76,.5,.35)]:
    circle(206,121,r,'#f6d99b',w,a)
for i in range(72):
    angle=i*pi/36;x,y=cos(angle),sin(angle);a=100;b=103 if i%6 else 108
    path(f'M{206+x*a:.1f},{121+y*a:.1f}l{x*(b-a):.1f},{y*(b-a):.1f}',w=.82,opacity=.48)
for x,y,size in [(206,9,5),(320,121,4),(93,121,4),(206,233,4),(56,122,2.3),(356,122,2.3)]:
    path(f'M{x} {y-size}q.6 {size-1} {size} {size}q-{size-1} .6 -{size} {size}q-.7 -{size-1} -{size} -{size}q{size-1} -.6 {size} -{size}Z',w=.4,fill='#ead295',opacity=.86)
def twig(x,y,ang,length,width,depth,bias=0):
    ex=x+cos(ang)*length;ey=y+sin(ang)*length
    bend=rng.uniform(-.12,.12)*length
    cx=x+(ex-x)*.5-sin(ang)*bend;cy=y+(ey-y)*.5+cos(ang)*bend
    path(f'M{x:.1f} {y:.1f}Q{cx:.1f} {cy:.1f} {ex:.1f} {ey:.1f}',w=width,opacity=.91 if depth>1 else .77)
    if not depth:
        for _ in range(2):
            lx=ex+rng.uniform(-3.5,3.5);ly=ey+rng.uniform(-2.3,1.8)
            dx=rng.uniform(1.6,3.7)*(1 if cos(ang)>0 else -1);dy=-rng.uniform(1,3)
            path(f'M{lx:.1f} {ly:.1f}q{dx*.3:.1f} {dy*1.1:.1f} {dx:.1f} {dy:.1f}q{-.1*dx:.1f} {-dy*.76:.1f} {-dx:.1f} {-dy:.1f}Z',w=.19,fill='#ebcf8c',opacity=rng.uniform(.46,.9))
        return
    for s in [-1,1]:
        turn=rng.uniform(.24,.72)*s
        child=ang+turn+bias
        if child< -3.18:child+=.29
        if child>.03:child-=.32
        twig(ex,ey,child,length*rng.uniform(.61,.79),max(.42,width*.64),depth-1,bias*.5)
for x,y,a,l,w,d in [(199,140,-153,33,4.2,4),(195,126,-122,31,3.8,4),(199,110,-100,27,2.5,4),(203,135,-62,32,4.1,4),(209,121,-32,39,4.2,4),(218,112,-54,28,2.9,4),(186,143,-169,22,2.8,4),(210,139,-18,27,2.7,3)]:
    twig(x,y,radians(a),l,w,d)
# Ribbons follow the twist of the trunk and then spread into its roots.
for d in ['M162 211Q195 196 191 171Q192 153 185 143Q174 132 164 124Q183 131 195 145Q196 129 190 115Q204 127 201 146Q208 142 219 121Q220 117 224 110Q223 132 210 150Q203 162 206 170Q209 196 238 209Q216 205 205 196Q202 202 205 214Q197 209 197 196Q179 209 162 211Z']:
    path(d,w=.85,fill='#b99962',opacity=.95)
for d in ['M171 207Q200 193 196 168Q196 156 191 151','M182 205Q201 194 200 170Q198 159 203 146','M191 206Q202 194 202 179','M209 199Q203 188 203 176Q200 158 213 139','M221 204Q211 198 206 188','M134 216Q152 210 160 211Q179 207 188 198','M152 221Q159 218 173 214Q183 213 194 203','M177 224Q185 217 190 216Q198 211 199 204','M226 215Q215 209 209 202','M253 216Q241 210 236 211Q221 208 215 201','M201 222Q202 216 199 211']:
    path(d,w=.82)
for x,y in [(135,84),(271,63),(138,125),(247,41),(283,96),(164,55),(268,145),(88,151),(303,75)]:
    circle(x,y,.85,'#f6d99b',.5,.65)
out.append('</svg>')
dest=Path(__file__).resolve().parents[1]/'frontend/src/art/erdtree.svg'
dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(('\n'.join(out)+'\n').encode('utf8'))
