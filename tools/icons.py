from PIL import Image, ImageDraw, ImageFont
B='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
def icon(n,pad_frac=0.0,rounded=True):
    img=Image.new('RGBA',(n,n),(10,9,20,255) if not rounded else (0,0,0,0))
    d=ImageDraw.Draw(img)
    p=int(n*pad_frac)
    # gradient pink->purple square
    sq=Image.new('RGBA',(n-2*p,n-2*p))
    g=ImageDraw.Draw(sq)
    for y in range(n-2*p):
        t=y/(n-2*p);c=(int(255-60*t),int(107-40*t),int(214+20*t),255)
        g.line([(0,y),(n,y)],fill=c)
    mask=Image.new('L',sq.size,0);ImageDraw.Draw(mask).rounded_rectangle([0,0,sq.size[0]-1,sq.size[1]-1],int(sq.size[0]*0.24) if rounded else 0,fill=255)
    img.paste(sq,(p,p),mask)
    f=ImageFont.truetype(B,int((n-2*p)*0.78))
    d.text((n/2,n/2+ (n-2*p)*0.04),'?',font=f,fill='white',anchor='mm')
    return img
icon(512).save('icon-512.png');icon(192).save('icon-192.png')
icon(512,0.12,rounded=False).save('icon-maskable-512.png')
icon(180,0,rounded=False).convert('RGB').save('apple-touch-icon.png')
icon(48).save('favicon.png')
print('ok')
