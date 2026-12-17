#!/usr/bin/env python3
"""Import a licensed extended 32-bit SPR/DAT pack into New World Ninja.

Requires Python 3.10+ and Pillow. Never mutates gameplay definitions.
"""
import argparse
import base64
import io
import json
import mmap
from pathlib import Path
import struct
from PIL import Image, ImageDraw

ATTR_BYTES = {0: 2, 8: 2, 9: 2, 21: 4, 24: 4, 25: 2, 28: 2, 29: 2, 32: 2}
CATEGORIES = ("item", "outfit", "effect", "missile")

class Pack:
    def __init__(self, spr, dat):
        self.file = open(spr, "rb")
        self.spr = mmap.mmap(self.file.fileno(), 0, access=mmap.ACCESS_READ)
        self.signature, self.count = struct.unpack_from("<II", self.spr)
        if not 0 < self.count <= (len(self.spr) - 8) // 4:
            raise ValueError("Invalid extended SPR index")
        self.index_end = 8 + self.count * 4
        d = Path(dat).read_bytes()
        self.dat_signature, *counts = struct.unpack_from("<I4H", d)
        self.records = {}
        p = 12
        for cat, start, last in zip(CATEGORIES, (100, 1, 1, 1), counts):
            self.records[cat] = {}
            for ident in range(start, last + 1):
                while True:
                    a = d[p]
                    p += 1
                    if a == 255:
                        break
                    if a > 32:
                        raise ValueError(f"Unsupported DAT attribute {a}: {cat} {ident}")
                    p += ATTR_BYTES.get(a, 0)
                w, h = d[p:p+2]
                p += 2
                if w > 1 or h > 1:
                    p += 1
                layers, x, y, z, phases = d[p:p+5]
                p += 5
                n = w*h*layers*x*y*z*phases
                if not 0 < n <= 100000:
                    raise ValueError(f"Invalid DAT dimensions: {cat} {ident}")
                ids = struct.unpack_from(f"<{n}I", d, p)
                p += n*4
                if max(ids) > self.count:
                    raise ValueError(f"DAT references missing sprite: {cat} {ident}")
                self.records[cat][ident] = (w,h,layers,x,y,z,phases,ids)
        if p != len(d):
            raise ValueError(f"Unparsed DAT bytes: {len(d)-p}")

    def close(self):
        self.spr.close()
        self.file.close()

    def tile(self, ident):
        rgba = bytearray(32*32*4)
        if ident:
            if not 1 <= ident <= self.count:
                raise ValueError(f"Invalid sprite ID {ident}")
            off = struct.unpack_from("<I", self.spr, 8+4*(ident-1))[0]
            if off:
                if not self.index_end <= off <= len(self.spr)-5:
                    raise ValueError(f"Invalid SPR offset {ident}")
                p = off+5
                end = p+struct.unpack_from("<H", self.spr, off+3)[0]
                pos = 0
                if end > len(self.spr):
                    raise ValueError("Truncated SPR tile")
                while p < end:
                    if p+4 > end:
                        raise ValueError("Truncated SPR run")
                    skip, count = struct.unpack_from("<HH", self.spr, p)
                    p += 4
                    pos += skip
                    if pos+count > 1024 or p+3*count > end:
                        raise ValueError("Invalid SPR run")
                    for _ in range(count):
                        rgba[pos*4:pos*4+4] = self.spr[p:p+3]+b"\xff"
                        p += 3
                        pos += 1
        return Image.frombytes("RGBA", (32,32), bytes(rgba))

    def frame(self, category, ident, phase=0, direction=0, py=0):
        w,h,layers,x,y,z,phases,ids = self.records[category][ident]
        im = Image.new("RGBA",(w*32,h*32))
        # Outfit layer 1 is commonly a recoloring mask, not visible artwork.
        for layer in range(1 if category=="outfit" else layers):
            for iy in range(h):
                for ix in range(w):
                    idx = (((((phase%phases*z)*y+min(py,y-1))*x+min(direction,x-1))*layers+layer)*h+iy)*w+ix
                    im.alpha_composite(self.tile(ids[idx]),((w-1-ix)*32,(h-1-iy)*32))
        return im

    def outfit_sheet(self, ident):
        w,h,_,x,_,_,phases,_ = self.records["outfit"][ident]
        if x < 4:
            raise ValueError(f"Outfit {ident} does not have 4 cardinal directions")
        # DAT N/E/S/W -> game S/W/E/N; phase 3 is a motion fallback,
        # never claimed to be a dedicated attack animation.
        cell = max(w,h)*32
        sheet = Image.new("RGBA",(cell*4,cell*4))
        for row, direction in enumerate((2,3,1,0)):
            for col, phase in enumerate((0,min(1,phases-1),min(2,phases-1),min(1,phases-1))):
                im = self.frame("outfit",ident,phase,direction)
                sheet.alpha_composite(im,(col*cell+(cell-im.width)//2,row*cell+cell-im.height))
        if not sheet.getbbox():
            raise ValueError(f"Empty outfit {ident}")
        return sheet

    def effect_sheet(self, ident):
        w,h,_,_,_,_,phases,_=self.records["effect"][ident]
        cell=max(w,h)*32
        sheet=Image.new("RGBA",(cell*phases,cell))
        for i in range(phases):
            im=self.frame("effect",ident,i)
            sheet.alpha_composite(im,(i*cell+(cell-im.width)//2,(cell-im.height)//2))
        return sheet

    def item_icon(self, ident):
        im=self.frame("item",ident)
        if not im.getbbox():
            raise ValueError(f"Empty item {ident}")
        im.thumbnail((32,32),Image.Resampling.NEAREST)
        icon=Image.new("RGBA",(32,32))
        icon.alpha_composite(im,((32-im.width)//2,(32-im.height)//2))
        return icon

def export(pack, mappings, root, png=False):
    dest=root/"src/assets/sprites"
    dest.mkdir(parents=True,exist_ok=True)
    bundle={"outfits":{}, "items":{}, "effects":{}}
    def save(category, key, image, path):
        if png:
            image.save(path)
        data=io.BytesIO()
        image.save(data,format="PNG")
        bundle[category][key]="data:image/png;base64,"+base64.b64encode(data.getvalue()).decode("ascii")
    for key, ident in mappings.get("outfits",{}).items():
        if not key.startswith(("monster-","npc-")) or not key.replace("-","").isalnum():
            raise ValueError(f"Invalid outfit key {key}")
        dest.mkdir(parents=True,exist_ok=True)
        save("outfits",key,pack.outfit_sheet(ident),dest/f"{key}.png")
    for key, ident in mappings.get("items",{}).items():
        if not key.isdecimal():
            raise ValueError(f"Invalid game item ID {key}")
        folder=dest/"items"
        folder.mkdir(parents=True,exist_ok=True)
        save("items",key,pack.item_icon(ident),folder/f"{key}.png")
    for key, ident in mappings.get("effects",{}).items():
        if not key.replace("-","").isalnum():
            raise ValueError(f"Invalid effect key {key}")
        folder=dest/"effects"
        folder.mkdir(parents=True,exist_ok=True)
        save("effects",key,pack.effect_sheet(ident),folder/f"{key}.png")
    for key, ident in mappings.get("missiles", {}).items():
        w,h,_,x,y,*_ = pack.records["missile"][ident]
        if (x,y)!=(3,3) or not key.isalnum():
            raise ValueError(f"Invalid directional missile {key}")
        cell=max(w,h)*32
        strip=Image.new("RGBA",(cell*8,cell))
        for i,(dx,dy) in enumerate(((2,1),(2,2),(1,2),(0,2),(0,1),(0,0),(1,0),(2,0))):
            im=pack.frame("missile",ident,direction=dx,py=dy)
            if not im.getbbox():
                raise ValueError(f"Missing direction in {key}")
            im=im.crop(im.getbbox())
            strip.alpha_composite(im,(cell*i+(cell-im.width)//2,(cell-im.height)//2))
        save("effects","shot-"+key,strip,dest/"effects"/f"shot-{key}.png")
    for category, data in bundle.items():
        (dest/f"wonsr-{category}.json").write_text(json.dumps(data,separators=(",",":"))+"\n",encoding="utf-8")

def catalog(pack, category, start, end, output):
    ids=[i for i in pack.records[category] if start<=i<=end]
    if len(ids)>400 or not ids:
        raise ValueError("Choose 1–400 existing DAT IDs per page")
    cols=16
    cell=64
    image=Image.new("RGB",(cols*cell,((len(ids)+cols-1)//cols)*76),(53,55,60))
    draw=ImageDraw.Draw(image)
    for j,ident in enumerate(ids):
        im=pack.frame(category,ident,direction=2 if category=="outfit" else 0)
        im.thumbnail((60,60),Image.Resampling.NEAREST)
        x,y=j%cols*cell,j//cols*76
        image.paste(im,(x+(cell-im.width)//2,y+(cell-im.height)//2),im)
        draw.text((x+2,y+64),str(ident),fill="white")
    output.parent.mkdir(parents=True,exist_ok=True)
    image.save(output)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--spr",required=True,type=Path)
    parser.add_argument("--dat",required=True,type=Path)
    sub=parser.add_subparsers(dest="action",required=True)
    sub.add_parser("inspect")
    ex=sub.add_parser("export")
    ex.add_argument("--mapping",required=True,type=Path)
    ex.add_argument("--root",default=Path.cwd(),type=Path)
    ex.add_argument("--png",action="store_true",help="Also write individual PNGs (use a staging root)")
    ca=sub.add_parser("catalog")
    ca.add_argument("category",choices=CATEGORIES)
    ca.add_argument("start",type=int)
    ca.add_argument("end",type=int)
    ca.add_argument("output",type=Path)
    args=parser.parse_args()
    pack=Pack(args.spr,args.dat)
    try:
        if args.action=="inspect":
            print(json.dumps({"sprites":pack.count,"dat_records":{k:len(v) for k,v in pack.records.items()}},indent=2))
        elif args.action=="export":
            export(pack,json.loads(args.mapping.read_text(encoding="utf-8")),args.root,args.png)
        else:
            catalog(pack,args.category,args.start,args.end,args.output)
    finally:
        pack.close()

if __name__=="__main__":
    main()
