from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
random.seed(4); W,H=1024,2048
f=ImageFont.truetype('hiero.ttf',120); im=Image.new('L',(W,H),255); d=ImageDraw.Draw(im)
# birds, reeds, water, sun, eye, ankh, baskets, animals: everyday signs only
G=[0x13171,0x131CB,0x13216,0x131F3,0x13080,0x132F9,0x1339F,0x13191,0x1308B,0x133CF,0x13153,0x1317F,0x130ED,0x13000+0x18E,0x13254,0x13193,0x13283,0x1331B,0x133E4,0x131A3,0x13079,0x13187]
cols=4; cw=W//cols
for c in range(cols):
    d.rectangle([c*cw+4,0,c*cw+10,H],fill=60)
    y=20
    while y<H-150:
        g=chr(random.choice(G)); b=d.textbbox((0,0),g,font=f); w,h=b[2]-b[0],b[3]-b[1]
        s=min(1.3,170/max(w,1),190/max(h,1)); ff=ImageFont.truetype('hiero.ttf',int(120*s)); b=d.textbbox((0,0),g,font=ff); w,h=b[2]-b[0],b[3]-b[1]
        d.text((c*cw+cw/2+4-w/2-b[0],y-b[1]),g,font=ff,fill=0); y+=h+34
im.filter(ImageFilter.GaussianBlur(1.6)).save('glyphs.png')
