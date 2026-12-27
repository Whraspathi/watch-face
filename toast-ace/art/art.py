# Toast Ace: every sprite is drawn on a grid of big pixels (1 cell = 4 screen px)
import math, os, sys
from PIL import Image, ImageDraw
S=4
OUT=sys.argv[1] if len(sys.argv)>1 else 'img/'
os.makedirs(OUT,exist_ok=True)
INK='#2b1430'; CREAM='#fff4d6'; BUTTER='#ffd34d'; TOM='#ff4f42'; WALL='#17867e'; WALL2='#1f9a8d'; WALL3='#0f6b69'
FUR='#c9b8e8'; FUR2='#a48fd0'; PINK='#ff9fb0'; PEA='#a6e34b'; PEA2='#6fb52e'; CRUST='#b5612a'; BREAD='#f6b957'; BREAD2='#ffd27f'; SKY='#7fd8f2'
def new(w,h,c=None): return Image.new('RGBA',(w,h),c or (0,0,0,0))
def D(i):
    d=ImageDraw.Draw(i); d.fontmode='1'; return d
def save(i,n,w=None,h=None):
    b=i.resize((i.width*S,i.height*S),0)
    if h: b=b.crop((0,0,w or b.width,h))
    assert b.width%4==0,n
    b.save(OUT+n+'.png')
def outline(i,c=INK,diag=False):
    a=i.getchannel('A').load(); o=i.copy(); p=o.load()
    N=[(1,0),(-1,0),(0,1),(0,-1)]+([(1,1),(-1,1),(1,-1),(-1,-1)] if diag else [])
    from PIL import ImageColor
    col=ImageColor.getrgb(c)+(255,)
    for y in range(i.height):
        for x in range(i.width):
            if a[x,y]==0 and any(0<=x+u<i.width and 0<=y+v<i.height and a[x+u,y+v] for u,v in N): p[x,y]=col
    return o
def bits(rows,col):
    i=new(len(rows[0]),len(rows)); p=i.load()
    from PIL import ImageColor
    m={k:ImageColor.getrgb(v)+(255,) for k,v in (col.items() if isinstance(col,dict) else {'#':col}.items())}
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in m: p[x,y]=m[ch]
    return i
# ---------- type ----------
F35={'A':'010101111101101','B':'110101110101110','C':'011100100100011','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'011100101101011','H':'101101111101101','I':'111010010010111','J':'001001001101010','L':'100100100100111','M':'101111111101101','N':'110101101101101','O':'010101101101010','P':'110101110100100','R':'110101110101101','S':'011100010001110','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','Y':'101101010010010','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110','Z':'111001010100111','-':'000000111000000','°':'110110000000000'}
def word(t,c,gap=1):
    i=new(len(t)*(3+gap)-gap,5)
    for k,ch in enumerate(t): i.paste(bits([F35[ch][r*3:r*3+3].replace('1','#') for r in range(5)],c),(k*(3+gap),0))
    return i
N47=['.##.#..##..##..##..##..#.##.','..#..##...#...#...#...#..###','.##.#..#...#..#..#..#...####','###....#...#.##....#...####.','#..##..##..#####...#...#...#','#####...#...###....#...####.','.##.#...#...###.#..##..#.##.','####...#..#...#..#...#...#..','.##.#..##..#.##.#..##..#.##.','.##.#..##..#.###...#...#.##.']
def num(n,c): return bits([N47[n][r*4:r*4+4] for r in range(7)],c)
# big digits, 13 x 20, strokes 4 wide
B={'0':[(0,0,13,20,1),(4,4,5,12,0)],'2':[(0,0,13,20,1),(0,4,9,4,0),(4,12,9,4,0)],'3':[(0,0,13,20,1),(0,4,9,4,0),(0,12,9,4,0)],'4':[(0,0,13,20,1),(4,0,5,8,0),(0,12,9,8,0)],'5':[(0,0,13,20,1),(4,4,9,4,0),(0,12,9,4,0)],'6':[(0,0,13,20,1),(4,4,9,4,0),(4,12,5,4,0)],'7':[(0,0,13,20,1),(0,4,9,16,0)],'8':[(0,0,13,20,1),(4,4,5,4,0),(4,12,5,4,0)],'9':[(0,0,13,20,1),(4,4,5,4,0),(0,12,9,4,0)],'1':[(4,0,5,20,1),(1,3,4,4,1),(1,16,11,4,1)]}
def big(n,line=False):
    i=new(15,24); m=new(13,20); p=m.load()
    for x,y,w,h,on in B[n]:
        for a in range(x,x+w):
            for b in range(y,y+h): p[a,b]=(255,244,214,255) if on else (0,0,0,0)
    for a,b in ((0,0),(12,0),(0,19),(12,19)): p[a,b]=(0,0,0,0)
    if n in '23': p[0,3]=(0,0,0,0)
    if n=='7': p[8,19]=(0,0,0,0)
    if line:
        o=m.copy(); q=o.load()
        for a in range(13):
            for b in range(20):
                if p[a,b][3] and all(0<=a+u<13 and 0<=b+v<20 and p[a+u,b+v][3] for u,v in((1,0),(-1,0),(0,1),(0,-1))): q[a,b]=(0,0,0,0)
        i.paste(o,(1,1)); return i
    for a in range(13):          # butter melting up from the bottom
        for b in range(20):
            if p[a,b][3] and b>=14+[0,1,1,0,-1,-1,0,1,2,1,0,0,1][a]: p[a,b]=(255,211,77,255)
    i.paste(m,(1,1)); o=outline(i,INK,True)
    s=new(15,24); s.paste(Image.composite(new(15,24,INK),new(15,24),o.getchannel('A')),(0,2)); s.alpha_composite(o); return s
# ---------- hero ----------
def hero(pose):
    i=new(34,34); d=D(i); dy={'idle1':1,'shoot':0,'cheer':0}.get(pose,0); dx=-1 if pose=='shoot' else 0
    X=lambda *a:[v+(dx if k%2==0 else dy) for k,v in enumerate(a)]
    # tail
    for x,y in ((4,29),(3,28),(2,27),(2,26),(2,25),(3,24),(4,24)): d.point((x,y),PINK); d.point((x+1,y),PINK)
    # body and feet
    d.ellipse(X(7,20,20,31),fill=FUR); d.ellipse(X(11,23,19,31),fill=CREAM)
    d.rectangle((8,31,11,32),fill=PINK); d.rectangle((16,31,19,32),fill=PINK)
    # ears, head
    d.ellipse(X(1,1,10,10),fill=FUR); d.ellipse(X(3,3,8,8),fill=PINK)
    d.ellipse(X(17,0,26,9),fill=FUR); d.ellipse(X(19,2,24,7),fill=PINK)
    d.ellipse(X(3,6,25,21),fill=FUR); d.rectangle(X(8,19,18,20),fill=FUR2)
    d.ellipse(X(17,13,27,20),fill=CREAM)
    # headset
    d.arc(X(5,3,23,20),200,335,fill=BUTTER); d.arc(X(5,4,23,21),200,335,fill=BUTTER)
    d.rounded_rectangle(X(5,10,10,17),1,fill=BUTTER); d.rectangle(X(7,12,8,15),fill=TOM)
    d.line(X(8,17,11,20),fill=INK); d.line(X(11,20,15,20),fill=INK); d.point(X(16,20),TOM)
    # bandana
    d.rectangle(X(8,21,19,22),fill=TOM); d.polygon(X(9,23,4,26,7,22),fill=TOM)
    # face
    if pose=='blink': d.line(X(13,14,15,14),fill=INK); d.line(X(20,14,22,14),fill=INK)
    elif pose=='cheer':
        for x in(13,20): d.point(X(x,14),INK); d.point(X(x+1,13),INK); d.point(X(x+2,14),INK)
        d.rectangle(X(20,17,23,19),fill=INK); d.rectangle(X(21,18,22,19),fill=TOM)
    elif pose=='shoot':
        d.line(X(13,12,15,13),fill=INK); d.line(X(13,14,15,14),fill=INK); d.line(X(20,13,22,12),fill=INK); d.line(X(20,14,22,14),fill=INK)
    else:
        for x in(13,20): d.rectangle(X(x,12,x+1,15),fill=INK); d.point(X(x+1,12),'#ffffff')
        d.line(X(12,10,14,11),fill=INK); d.line(X(20,11,22,10),fill=INK)
    d.rectangle(X(26,14,27,15),fill=TOM); d.rectangle(X(14,17,15,17),fill=PINK)
    if pose=='cheer':
        d.line((6,23,3,17),fill=FUR,width=2); d.line((20,23,27,22),fill=FUR,width=2)
        for k in range(9): d.rectangle((27,22-k*2,28,23-k*2),fill=TOM if k%2 else CREAM)
    else:
        for k in range(6): d.rectangle(X(19+k*2,23,20+k*2,24),fill=CREAM if k%2 else TOM)   # straw
        d.rectangle(X(20,25,23,28),fill=PEA); d.point(X(21,26),CREAM); d.rectangle(X(22,27,23,28),fill=PEA2)
        d.rectangle(X(17,23,20,25),fill=FUR)
    return outline(i)
def crown(): return outline(bits(['...........','.B...B...B.','.BB.BBB.BB.','.BBBBBBBBB.','.BTBBTBBTB.','...........'],{'B':BUTTER,'T':TOM}))
# ---------- toast ----------
def toast(m='mad'):
    i=new(15,15); d=D(i)
    d.rounded_rectangle((1,1,13,7),3,fill=CRUST); d.rectangle((2,5,12,13),fill=CRUST)
    d.rounded_rectangle((2,2,12,6),2,fill=BREAD2); d.rectangle((3,5,11,12),fill=BREAD2); d.rectangle((3,11,11,12),fill=BREAD)
    if m=='mad':
        d.line((4,5,6,6),fill=INK); d.line((10,5,8,6),fill=INK)
        d.rectangle((5,7,5,8),fill=INK); d.rectangle((9,7,9,8),fill=INK); d.line((6,10,8,10),fill=INK); d.point((5,11),INK); d.point((9,11),INK)
        d.point((3,9),TOM); d.point((11,9),TOM)
    else:
        for x in(4,8): d.rectangle((x,5,x+2,8),fill='#ffffff'); d.point((x+1,6),INK)
        d.rectangle((6,10,8,11),fill=INK); d.ellipse((8,1,12,4),fill=PEA)
    return outline(i)
def burst(k):
    i=new(15,15); d=D(i); r=[4,6,7][k]
    if k==0: d.ellipse((3,3,11,11),fill=PEA); d.ellipse((5,5,9,9),fill=CREAM)
    for a in range(8):
        x=7+r*math.cos(a*math.pi/4+k*.3); y=7+r*math.sin(a*math.pi/4+k*.3)+k
        d.rectangle((x,y,x+(k<2),y+(k<2)),fill=[BREAD2,CRUST,PEA][a%3])
    return i
def pip(dead):
    r=['.CCCCC.','CBBBBBC','CBIBIBC','CBBBBBC','.CBBBC.','.CCCCC.'] 
    return bits(r,{'C':WALL3,'B':WALL3,'I':WALL}) if dead else outline_in(bits(r,{'C':CRUST,'B':BREAD2,'I':INK}))
def outline_in(i): return i
# ---------- squad (spectating ghosts) ----------
def ghost(kind):
    i=new(13,14); d=D(i); c={'frog':'#c9f59a','chick':'#fff0a0','cat':'#ffc9a3','bun':'#ffd6ea'}[kind]
    d.rounded_rectangle((2,3,10,10),3,fill=c); d.rectangle((2,7,10,10),fill=c)
    for x in(2,3,6,9,10): d.point((x,11),c)
    if kind=='frog': d.rectangle((2,1,4,3),fill=c); d.rectangle((8,1,10,3),fill=c)
    if kind=='chick': d.rectangle((6,1,7,3),fill=c)
    if kind=='cat': d.polygon((2,4,2,1,5,3),fill=c); d.polygon((10,4,10,1,7,3),fill=c)
    if kind=='bun': d.rectangle((3,0,4,4),fill=c); d.rectangle((8,0,9,4),fill=c)
    for x in(4,8): d.point((x,6),INK); d.point((x-1,7),INK); d.point((x+1,7),INK)
    d.rectangle((6,8,6,9),fill=TOM if kind!='chick' else '#ff9a2e')
    return outline(i)
# ---------- world ----------
def world():
    i=new(117,117,WALL); d=D(i)
    for x in range(0,117,12): d.rectangle((x,0,x+5,117),fill=WALL2)
    d.rectangle((0,70,117,72),fill=WALL3)
    for y in range(73,96):      # gingham table
        for x in range(117):
            a=(x//5)%2; b=((y-73)//5)%2
            d.point((x,y),[ '#ffe9e0','#ff9c90',TOM][a+b])
    d.rectangle((0,73,117,73),fill='#fff8f0')
    d.rectangle((0,96,117,117),fill=INK); d.rectangle((0,96,117,96),fill=BUTTER)
    for x0,w in((6,40),(46,16),(60,14),(72,31)):   # contact shadows
        d.rectangle((x0,94,x0+w,95),fill='#c9352f')
    return i
def props():
    i=new(117,40)       # origin y=58
    m=new(16,36); d=D(m)      # milk carton, site A
    d.polygon((2,8,14,8,12,3,4,3),fill=SKY); d.rectangle((4,1,12,3),fill='#ffffff'); d.rectangle((2,8,14,34),fill='#ffffff'); d.rectangle((12,8,14,34),fill='#cfe6f2')
    d.rectangle((2,28,14,34),fill=SKY)
    a=['..####..','.##..##.','.##..##.','.######.','.##..##.','.##..##.','.##..##.']
    m.alpha_composite(bits([''.join(r) for r in a],TOM),(3,13)); i.alpha_composite(outline(m),(45,2))
    j=new(14,18); d=D(j)      # jam jar
    d.rectangle((2,1,11,4),fill=BUTTER); d.rounded_rectangle((1,5,12,16),2,fill='#c2185b'); d.rectangle((3,9,10,13),fill=CREAM); d.rectangle((5,10,8,12),fill='#c2185b'); d.line((3,6,3,7),fill='#ff8fb8')
    i.alpha_composite(outline(j),(61,20))
    t=new(34,24); d=D(t)      # toaster
    d.rounded_rectangle((2,3,30,21),3,fill=BUTTER); d.rectangle((2,16,30,21),fill='#f0a92c'); d.rectangle((3,3,29,4),fill='#fff0b0')
    d.rectangle((4,3,15,3),fill=INK); d.rectangle((17,3,28,3),fill=INK)
    d.rectangle((31,8,32,11),fill=TOM); d.rectangle((5,22,8,22),fill=INK); d.rectangle((24,22,27,22),fill=INK)
    d.ellipse((13,8,19,14),fill=CREAM); d.line((16,11,17,9),fill=TOM); d.rectangle((6,8,8,9),fill='#fff0b0')
    i.alpha_composite(outline(t),(72,14))
    return i
def cover():
    i=new(22,14); d=D(i)
    for x,y in((1,6),(9,6),(5,-1)):
        if y<0: continue
        d.rectangle((x,y,x+7,y+6),fill='#ffffff'); d.rectangle((x,y+5,x+7,y+6),fill='#cfe6f2'); d.rectangle((x+7,y,x+7,y+6),fill='#cfe6f2'); d.point((x+2,y+2),'#cfe6f2')
    o=outline(i); d=D(o); d.line((8,6,8,12),fill=INK); return o
def cross():
    i=new(21,21); d=D(i)
    for b in((10,1,10,4),(10,16,10,19),(1,10,4,10),(16,10,19,10),(3,3,5,3),(3,3,3,5),(15,3,17,3),(17,3,17,5),(3,17,5,17),(3,15,3,17),(15,17,17,17),(17,15,17,17)): d.rectangle(b,fill='#ffffff')
    return outline(i,INK,True)
def banner():
    i=new(46,18); d=D(i); d.polygon((4,1,44,1,41,16,1,16),fill=TOM); d.polygon((4,1,44,1,43,3,4,3),fill='#ff8a78')
    L={'A':['.#####.','##...##','##...##','#######','##...##','##...##','##...##','##...##'],'C':['.######','##.....','##.....','##.....','##.....','##.....','##.....','.######'],'E':['#######','##.....','##.....','######.','##.....','##.....','##.....','#######'],'!':['.##.','.##.','.##.','.##.','.##.','....','.##.','.##.']}
    x=8
    for ch in 'ACE!': g=bits(L[ch],CREAM); s=bits(L[ch],INK); i.alpha_composite(s,(x,6)); i.alpha_composite(g,(x,5)); x+=g.width+2
    return outline(i,INK,True)
def sleeper():     # always-on: only outlines
    h=hero('blink'); o=new(34,34); p=h.load(); q=o.load(); a=h.getchannel('A').load()
    from PIL import ImageColor
    ink=ImageColor.getrgb(INK)+(255,)
    for y in range(34):
        for x in range(34):
            if p[x,y]==ink: q[x,y]=(140,122,180,255)
    return o
def pad(i,w,h,x=0,y=0): o=new(w,h); o.alpha_composite(i,(x,y)); return o
def build():
    save(world(),'bg',468,466); save(props(),'props'); save(cover(),'cover'); save(cross(),'cross'); save(banner(),'banner'); save(crown(),'crown')
    for p in('idle0','idle1','blink','shoot','cheer'): save(hero(p),'hero_'+p)
    save(toast(),'toast_mad'); save(toast('hit'),'toast_hit')
    for k in range(3): save(burst(k),f'burst_{k}')
    save(pip(0),'pip_1'); save(pip(1),'pip_0')
    for g in('frog','chick','cat','bun'): save(ghost(g),'ghost_'+g)
    pe=new(5,5); D(pe).rectangle((1,1,3,3),fill=PEA); D(pe).point((1,1),CREAM); save(outline(pe),'pea')
    for n in range(10):
        save(big(str(n)),f'time_{n}'); save(big(str(n),True),f'line_{n}')
        for k,c in(('hr',PINK),('hp',PEA),('gold',BUTTER)): save(pad(num(n,c),5,7),f'{k}_{n}')
        for k,c in(('w',CREAM),('d','#a08cc0')): save(pad(word(str(n),c),4,5),f'{k}_{n}')
    for k,c in(('hr',PINK),): save(pad(bits(['##.##'],c),6,7,0,3),k+'_none')
    for k,c in(('w',CREAM),('d','#a08cc0')):
        for a,b in enumerate('MON TUE WED THU FRI SAT SUN'.split()): save(pad(word(b,c),12,5),f'{k}_day_{a+1}')
        for a,b in enumerate('JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()): save(pad(word(b,c),12,5),f'{k}_month_{a+1}')
    save(pad(word('°',BUTTER),4,5),'w_deg'); save(pad(word('-',CREAM),4,5),'w_minus'); save(pad(word('--',CREAM),8,5),'w_none')
    save(word('AM',BUTTER),'am'); save(word('PM',BUTTER),'pm')
    c=new(5,24); d=D(c); d.rectangle((1,6,3,8),fill=CREAM); d.rectangle((1,13,3,15),fill=BUTTER); save(outline(c,INK,True),'colon')
    c=new(5,24); d=D(c); d.rectangle((1,6,3,8),fill=CREAM); d.point((2,7),(0,0,0,0)); d.rectangle((1,13,3,15),fill=CREAM); d.point((2,14),(0,0,0,0)); save(c,'colon_line')
    save(bits(['.#.#.','#####','#####','.###.','..#..'],PINK),'ic_hr'); save(bits(['.###.','.###.','#####','#####','#####'],PEA),'x_'); os.remove(OUT+'x_.png')
    save(bits(['.###.','#####','#...#','#.#.#','#.#.#','#...#','#####'],PEA),'ic_hp')
    save(outline(bits(['.......','..BBB..','.BBCBB.','.BCCBB.','.BBCBB.','..BBB..','.......'],{'B':BUTTER,'C':'#c97a12'}),'#c97a12'),'ic_gold')
    for n in range(8):
        i=new(28,5)
        for k in range(7):
            g=bits(['.#.','###','.#.'],SKY if k<n else '#5a3a63'); i.alpha_composite(g,(k*4,1))
        save(i,f'orb_{n}')
    save(sleeper(),'sleeper'); save(pad(word('ZZ','#a08cc0',2),12,5),'zz'); save(new(20,14),'tap')
if __name__=='__main__':
    build()
    z=Image.new('RGBA',(1200,620),'#17867e'); x=y=6;h=0
    import glob
    for f in sorted(glob.glob(OUT+'*.png')):
        if any(k in f for k in('bg','_day','_month','line_','hr_','hp_','gold_','/w_','/d_')): continue
        t=Image.open(f)
        if x+t.width>1190: x=6;y+=h+6;h=0
        z.alpha_composite(t,(x,y)) if y+t.height<620 else None; x+=t.width+6;h=max(h,t.height)
    z.save('sheet.png')
