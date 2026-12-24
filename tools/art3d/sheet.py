import sys; from PIL import Image
fs=sys.argv[3:]; c=int(sys.argv[2]); ims=[Image.open(f).convert('RGBA') for f in fs]; w,h=ims[0].size; im=Image.new('RGB',(c*w,-(-len(ims)//c)*h),(96,120,140))
for i,a in enumerate(ims): im.paste(a,(i%c*w,i//c*h),a)
im.save(sys.argv[1])
