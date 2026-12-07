from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
W,H=1200,630
img=Image.new('RGB',(W,H),'#0a0914')
d=ImageDraw.Draw(img)
# vertical space gradient
for y in range(H):
    t=y/H; r=int(10+30*t); g=int(9+10*t); b=int(20+50*t)
    d.line([(0,y),(W,y)],fill=(r,g,b))
random.seed(7)
for _ in range(260):
    x,y=random.randrange(W),random.randrange(H);s=random.choice([1,1,1,2,2,3]);a=random.randint(120,255)
    d.ellipse([x,y,x+s,y+s],fill=(a,a,min(255,a+20)))
B='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
big=ImageFont.truetype(B,118); mid=ImageFont.truetype(B,40); sm=ImageFont.truetype(B,30); chip=ImageFont.truetype(B,28)
# question mark badge
bx,by=110,95
glow=Image.new('RGBA',(W,H),(0,0,0,0));gd=ImageDraw.Draw(glow)
gd.rounded_rectangle([bx-10,by-10,bx+150,by+150],40,fill=(255,107,214,110))
img.paste(Image.alpha_composite(img.convert('RGBA'),glow.filter(ImageFilter.GaussianBlur(25))).convert('RGB'))
d=ImageDraw.Draw(img)
d.rounded_rectangle([bx,by,bx+140,by+140],34,fill='#ff6bd6')
d.text((bx+70,by+66),'?',font=ImageFont.truetype(B,110),fill='white',anchor='mm')
# title: Who's + gradient "that?"
tx,ty=290,165
d.text((tx,ty),"Who’s ",font=big,fill='white',anchor='lm')
w=d.textlength("Who’s ",font=big)
mask=Image.new('L',(W,H),0);ImageDraw.Draw(mask).text((tx+w,ty),'that?',font=big,fill=255,anchor='lm')
grad=Image.new('RGB',(W,H));gdd=ImageDraw.Draw(grad)
stops=[(255,227,110),(255,107,214),(122,215,255)]
x0,x1=int(tx+w),int(tx+w+d.textlength('that?',font=big))
for x in range(W):
    t=min(1,max(0,(x-x0)/max(1,x1-x0)))
    a,b,f=(stops[0],stops[1],t*2) if t<.5 else (stops[1],stops[2],(t-.5)*2)
    gdd.line([(x,0),(x,H)],fill=tuple(int(a[i]+(b[i]-a[i])*f) for i in range(3)))
img.paste(grad,(0,0),mask)
d=ImageDraw.Draw(img)
d.text((110,320),'Name a fictional character for each clue.',font=mid,fill='#e9e6ff')
d.text((110,372),'The more obscure your pick, the higher you fly.',font=mid,fill='#b9b4e8')
tiers=[('Rookie','#8a6a4a','#fff'),('Skilled','#2fb36a','#fff'),('Pro','#3b82f6','#fff'),('Veteran','#a855f7','#fff'),('God','#ffc21a','#3a2000')]
x=110;y=470
for n,c,fc in tiers:
    tw=d.textlength(n,font=chip)+44
    d.rounded_rectangle([x,y,x+tw,y+56],28,fill=c)
    d.text((x+tw/2,y+28),n,font=chip,fill=fc,anchor='mm')
    x+=tw+18
d.text((110,565),'A new puzzle every day  ·  Darth Vader is Rookie. Can you hit God tier?',font=sm,fill='#8f89c9')
img.save('og.png',optimize=True)
print(img.size)
