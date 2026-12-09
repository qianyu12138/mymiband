"""Rasterize the approved 192x490 design for the Band 7 image widgets."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/l66/images'
OUT.mkdir(parents=True, exist_ok=True)
S = 3
BG = '#050709'
INK = '#eef1f4'
MUTED = '#9aa7b5'
ACCENT = '#ff7c43'
FONT = ROOT / 'fonts/Rajdhani-SemiBold.ttf'
CJK = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'

def canvas(w,h):
    im=Image.new('RGB',(w*S,h*S),BG)
    return im, ImageDraw.Draw(im)

def line(d, xy, color, width=1):
    d.line(tuple(v*S for v in xy),fill=color,width=max(1,round(width*S)))

def text(d, value, x,y,size,color=INK,chinese=False,anchor='mm'):
    font=ImageFont.truetype(str(CJK if chinese else FONT),round(size*S))
    d.text((round(x*S),round(y*S)),str(value),font=font,fill=color,anchor=anchor)

def save(im,name):
    im.resize((im.width//S,im.height//S),Image.Resampling.LANCZOS).save(OUT/name)

def arc(d, box,start,end,color,width):
    d.arc(tuple(round(v*S) for v in box),start,end,fill=color,width=round(width*S))

im,d=canvas(192,490)
line(d,(15,304,177,304),'#29343e')
line(d,(15,352,177,352),'#29343e')
line(d,(96,309,96,347),'#29343e')
text(d,':',96,172,38,'#8b99a8')
text(d,'距离',30,315,10,MUTED,True)
text(d,'KM',51,315,9,ACCENT)
text(d,'今日步数',129,315,10,MUTED,True)
text(d,'% 电量',117,56,10,MUTED,True)
colors=['#4099ff','#56b8ef','#72c8dd','#a7d1b6','#e3c174','#f89a54','#ff6949']
cx,cy,r=96,379+81*132/156,58*132/156
for i in range(30):
    a=180+i*6+.7;b=180+(i+1)*6-.7
    arc(d,(cx-r,cy-r,cx+r,cy+r),a,b,colors[min(6,int(i/30*7))],4.2)
for i in range(13):
    a=math.pi+i/12*math.pi
    ra=48*132/156;rb=(43 if i%2==0 else 46)*132/156
    line(d,(cx+math.cos(a)*ra,cy+math.sin(a)*ra,cx+math.cos(a)*rb,cy+math.sin(a)*rb),'#8090a0',.85)
for value,x,y in [('−20',9,86),('0',39,28),('20',106,28),('40',146,86)]:
    text(d,value,30+x*132/156,379+y*132/156,8.5,MUTED)
save(im,'background.png')
# Exact font is embedded as raster glyphs, no device or network font required.
sets=[('time',72,34,78,INK),('second',31,16,38,ACCENT),('battery',25,13,32,INK),('date',28,14,34,INK),('year',13,7,18,MUTED),('metric',28,14,32,INK),('metric_small',24,12,32,INK),('temp',34,17,40,INK)]
# Rows start with a blank glyph. Native current temperature uses only digits and a minus.
symbols = {
    'time': ' ', 'second': ' ', 'battery': ' -', 'date': ' .', 'year': ' ',
    'metric': ' .-', 'metric_small': ' -', 'temp': '-',
}
for name,size,w,h,color in sets:
    for value in '0123456789' + symbols[name]:
        im,d=canvas(w,h)
        if value!=' ':text(d,value,w/2,h/2+1,size,color)
        save(im,f'{name}_{ord(value)}.png')
for i in range(7):
    im,d=canvas(36,22);text(d,['周一','周二','周三','周四','周五','周六','周日'][i],18,11,12,ACCENT,True);save(im,f'week_{i+1}.png')
for name,label,w,h,size in [('celsius','°C',23,40,15),('invalid','--',36,40,28)]:
    im,d=canvas(w,h);text(d,label,w/2,h/2+1,size,MUTED);save(im,name+'.png')
im,d=canvas(54,32)
text(d,'% 电量',27,16,10,MUTED,True)
save(im,'battery_label.png')
# Pre-render tiny dials to avoid native arc angle differences.
for value in range(101):
    im,d=canvas(192,82)
    box=(16,22.4,176,182.4)
    arc(d,box,202.36,337.64,'#25303b',5)
    if value:arc(d,box,202.36,202.36+135.28*value/100,ACCENT,5)
    save(im,f'battery_arc_{value}.png')
for sec in range(60):
    im,d=canvas(72,72)
    arc(d,(1.2,1.2,70.8,70.8),0,360,'#222e39',1.8)
    for i in range(12):
        a=math.radians(i*30-90)
        line(d,(36+math.cos(a)*32.4,36+math.sin(a)*32.4,36+math.cos(a)*28.8,36+math.sin(a)*28.8),'#687a8b',1.2)
    if sec:arc(d,(1.2,1.2,70.8,70.8),-90,-90+sec*6,ACCENT,3)
    save(im,f'second_ring_{sec}.png')
weather=['多云','阵雨','阵雪','晴','阴','小雨','小雪','中雨','中雪','大雪','大雨','沙尘暴','雨夹雪','雾','霾','雷阵雨','暴雪','浮尘','特大暴雨','雨夹冰雹','雷雨冰雹','大暴雨','扬沙','强沙尘暴','暴雨','--','夜间多云','夜间阵雨','夜晴']
for i,label in enumerate(weather):
    im,d=canvas(53,22);text(d,label,16,11,9,ACCENT,True)
    source_index = i+1 if i < 25 else {26:1,27:2,28:4}.get(i)
    if source_index is not None:
        icon=Image.open(ROOT.parent/'classic-watchface/assets/l66/images/weather'/f'{source_index}.png').convert('RGBA').resize((18*S,18*S),Image.Resampling.LANCZOS)
        im.paste(icon,(35*S,2*S),icon)
    save(im,f'weather_{i}.png')
# Install cover uses the same generated assets with explicitly illustrative values.
im=Image.open(OUT/'background.png').resize((192*S,490*S))
d=ImageDraw.Draw(im)
for file,x,y in [('battery_arc_78.png',0,0),('second_ring_26.png',60,215),('weather_3.png',121,360)]:
    tile=Image.open(OUT/file).resize((Image.open(OUT/file).width*S,Image.open(OUT/file).height*S))
    im.paste(tile,(x*S,y*S))
d=ImageDraw.Draw(im)
# Illustrative cover only; the installed face computes these colours in JS.
def temperature_color(value):
    stops=[(-20,0x4099ff),(-10,0x56b8ef),(0,0x72c8dd),(10,0xa7d1b6),(20,0xe3c174),(30,0xf89a54),(40,0xff6949)]
    value=max(-20,min(40,value))
    for (lo,a),(hi,b) in zip(stops,stops[1:]):
        if value<=hi:
            t=(value-lo)/(hi-lo)
            return tuple(math.floor(((a>>s)&255)+(((b>>s)&255)-((a>>s)&255))*t+.5) for s in (16,8,0))
for i in range(31):
    d.rectangle((round((52+i)*S),371*S,round((53+i)*S)-1,375*S-1),fill=temperature_color(2+10*i/30))
for value,x,y,size,color,cjk in [
    ('78',82,56,25,INK,False),('% 电量',126,56,10,MUTED,True),
    ('12.08',53,113,28,INK,False),('周二',117,111,12,ACCENT,True),('2026',160,113,13,MUTED,False),
    ('09',51,172,72,INK,False),('41',141,172,72,INK,False),('26',96,251,31,ACCENT,False),
    ('3.42',49,336,28,INK,False),('4860',138,336,24,INK,False),
    ('2°',29,372,16,temperature_color(2),False),('12°',99,372,16,temperature_color(12),False),
    ('8°C',96,437,34,INK,False),('北京',96,470,12,MUTED,True)]:
    text(d,value,x,y,size,color,cjk)
save(im,'icon.png')
