"""Prepare the film's assets from assets/gen: stills (JPEG), the two motion clips as frame sequences,
the blank screens' corners in the cartoon stills (for putting the real interfaces on them), and, per frame,
the box of the pop-up the face clip invented (the film covers it with a real notification card)."""
import json, os, subprocess, numpy as np
from PIL import Image
from scipy import ndimage
G = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../assets/gen'))
O = os.path.abspath(os.path.join(os.path.dirname(__file__), '../assets'))
meta = {}
os.makedirs(f'{O}/cartoon', exist_ok=True); os.makedirs(f'{O}/product', exist_ok=True)
from PIL import ImageFilter
for n in ['hook_shop', 'face_hopeful', 'face_flat', 'smile_phone', 'thinking', 'headache', 'laptop', 'packing']:
    # 2x Lanczos with a light unsharp mask: the film pushes in up to ~1.8x, and flat line art holds up well this way
    im = Image.open(f'{G}/cartoon/{n}.png').convert('RGB')
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    im.save(f'{O}/cartoon/{n}.jpg', quality=93)
for n in ['tote_black', 'tote_tan', 'tote_brown', 'scarf_indigo', 'scarf_cream']:
    Image.open(f'{G}/product/{n}.jpg').save(f'{O}/product/{n}.jpg', quality=93)
Image.open(f'{G}/product/hero.png').convert('RGB').save(f'{O}/product/hero.jpg', quality=93)

def screen_quad(name, box):
    a = np.asarray(Image.open(f'{G}/cartoon/{name}.png').convert('RGB')).astype(int)
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1]
    white = (sub.min(2) > 238)
    lab, n = ndimage.label(white)
    k = np.argmax(ndimage.sum(white, lab, range(1, n + 1))) + 1
    ys, xs = np.where(lab == k); xs = xs + x0; ys = ys + y0
    # corners: extremes of x+y and x-y
    s, d = xs + ys, xs - ys
    tl = (int(xs[s.argmin()]), int(ys[s.argmin()])); br = (int(xs[s.argmax()]), int(ys[s.argmax()]))
    tr = (int(xs[d.argmax()]), int(ys[d.argmax()])); bl = (int(xs[d.argmin()]), int(ys[d.argmin()]))
    return {'tl': tl, 'tr': tr, 'br': br, 'bl': bl, 'area': int(len(xs)), 'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]}
meta['screens'] = {'smile_phone': screen_quad('smile_phone', (520, 470, 720, 790)), 'laptop': screen_quad('laptop', (40, 560, 470, 880))}

def frames(name, fps_out=None):
    d = f'{O}/clips/{name}'; os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(f'{d}/{f}')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{G}/clips/{name}.mp4', '-q:v', '2', f'{d}/f_%03d.jpg'], check=True)
    return sorted(os.listdir(d))
meta['clips'] = {}
for name in ['face_fall', 'packing']:
    fl = frames(name)
    w, h = Image.open(f'{O}/clips/{name}/{fl[0]}').size
    meta['clips'][name] = {'n': len(fl), 'fps': 24, 'w': w, 'h': h}

# the invented pop-up in face_fall: light, low-saturation box over the navy shirt
boxes = []
for i in range(meta['clips']['face_fall']['n']):
    a = np.asarray(Image.open(f'{O}/clips/face_fall/f_{i + 1:03d}.jpg').convert('RGB')).astype(int)
    reg = a[1000:1500, 200:900]
    light = (reg.min(2) > 120) & (reg.max(2) - reg.min(2) < 40)
    lab, n = ndimage.label(light)
    best = None
    if n:
        sizes = ndimage.sum(light, lab, range(1, n + 1)); k = int(np.argmax(sizes))
        if sizes[k] > 1500:
            ys, xs = np.where(lab == k + 1); best = [int(xs.min()) + 200, int(ys.min()) + 1000, int(xs.max()) + 200, int(ys.max()) + 1000]
    boxes.append(best)
meta['popup'] = boxes
first = next(i for i, b in enumerate(boxes) if b); print('pop-up first frame', first, boxes[first], 'last', max(i for i, b in enumerate(boxes) if b))
json.dump(meta, open(f'{O}/assets.json', 'w'), indent=1)
print(json.dumps(meta['screens'], indent=1)); print(meta['clips'])
