"""Build Amaka's Tier 1 rig assets from the official cutout.
Outputs (in assets/amaka):
  amaka-2048.png   the official image, cut out, Lanczos 2x + light sharpen (no redraw)
  weights.png      R head, G presenting arm, B hanging braids, A unused (opaque) (1024 space, smooth)
No blink: two retouch methods (painted lids, curve-following lid warp) were tested and rejected,
because the artwork's lid area is full of painted lash detail that streaks when stretched.
A blink needs a closed-eye frame from the illustrator.
  avatar.png       circular face crop on lime-soft, 512 px
Coordinates below are in the 1024 px source space.
"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
S = 2
im = Image.open(src).convert('RGBA')
assert im.size == (1024, 1024)

def up(img):
    big = img.resize((2048, 2048), Image.LANCZOS)
    rgb = big.convert('RGB').filter(ImageFilter.UnsharpMask(radius=2, percent=55, threshold=2))
    r = rgb.convert('RGBA'); r.putalpha(big.getchannel('A')); return r
base = up(im)
base.save(f'{out}/amaka-2048.png', optimize=True)

def poly_mask(pts, size=1024, scale=1, blur=0):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).polygon([(x*scale, y*scale) for x, y in pts], fill=255)
    if blur: m = m.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(m).astype(np.float32) / 255

# ---------- weight maps (1024 space) ----------
yy1, xx1 = np.mgrid[0:1024, 0:1024].astype(np.float32)
head = poly_mask([(500,120),(522,40),(600,8),(720,12),(822,58),(872,150),(884,300),(842,380),(770,420),(700,446),(600,446),(540,408),(494,300)])
neck_ramp = np.clip((486 - yy1) / 80, 0, 1)
head = ndi.gaussian_filter(head * neck_ramp, 18)
arm = poly_mask([(0,512),(130,512),(205,548),(268,598),(280,650),(322,740),(362,820),(402,900),(398,962),(338,962),(298,880),(250,782),(214,692),(150,668),(60,644),(0,612)])
dist = np.hypot(xx1-365, yy1-935)
arm = ndi.gaussian_filter(arm, 6) * np.clip((dist-50)/140, 0, 1)
braid = poly_mask([(790,360),(1012,360),(1016,1010),(800,1010),(780,700)])
braid = ndi.gaussian_filter(braid * np.clip((yy1-380)/600, 0, 1), 14)
W = np.dstack([head, arm, braid, np.ones_like(head)])
Image.fromarray(np.clip(W*255, 0, 255).astype(np.uint8), 'RGBA').save(f'{out}/weights.png')

# ---------- avatar ----------
crop = base.crop((470*S, 70*S, 830*S, 430*S)).resize((512, 512), Image.LANCZOS)
bg = Image.new('RGBA', (512, 512), (241, 252, 207, 255)); bg.alpha_composite(crop)
mask = Image.new('L', (512*4, 512*4), 0); ImageDraw.Draw(mask).ellipse((0, 0, 512*4-1, 512*4-1), fill=255)
mask = mask.resize((512, 512), Image.LANCZOS)
av = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); av.paste(bg, (0, 0), mask); av.save(f'{out}/avatar.png', optimize=True)
print('ok')
