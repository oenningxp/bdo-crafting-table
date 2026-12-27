"""Items the Central Market sells that take part in no recipe the extractor knows, and the recipes the game only writes in an
item description. Run after a new extraction: python3 tools/make_market.py <extraction data folder> <icon sheet folder>
Writes tools/market-items.json and public/icons; tools/prep_market.py puts them in the game file."""
import json, re, collections, sys, os
from PIL import Image
SRC, PK = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X={x['id']:x for x in json.load(open(SRC+'/items.json'))}
G=json.load(open(ROOT+'/public/game.json'));I=G['items'];have={r[0] for r in G['recipes']}
cl=lambda s:re.sub('<[^>]*>','',s or '')
D=lambda i:cl(X[i].get('description'))
BY=collections.defaultdict(list)
for x in X.values():
    if x.get('name'): BY[x['name'].strip()].append(x['id'])
T={'Heating':'HEAT','Simple Alchemy':'SIMPLE_ALCHEMY','Manufacture':'CRAFT','Grinding':'GRIND','Shaking':'SHAKE','Drying':'DRY','Chopping':'FIREWOOD','Filtering':'THINNING','Simple Cooking':'SIMPLE_COOK'}
def pick(n):
    n=n.strip().rstrip('.');L=BY.get(n) or BY.get(re.sub(r's$','',n)) or []
    if not L: return None
    return sorted(L,key=lambda i:(str(i) not in I,not X[i].get('marketable'),i))[0]
out={};bad=collections.Counter()
for i,x in X.items():
    if not x.get('name') or i in have or re.match(r'\[|Resplendent|Beginner|Chapter|Design|Old ',x['name']): continue
    L=D(i).split('\n')
    for k,l in enumerate(L):
        m=re.search(r'How to Obtain[^:]*:.*Processing.*? - (Heating|Simple Alchemy|Manufacture|Grinding|Shaking|Drying|Chopping|Filtering|Simple Cooking)( with the following (materials?|ingredients?))?(.*)$',l)
        if not m or re.search('probab|chance',m[4] or ''): continue
        ins=[];ok=1
        for s in L[k+1:]:
            s=s.strip(' -•')
            if not s:
                if ins: break
                continue
            q=re.match(r'(.+?) x\s?([\d,]+)$',s)
            if not q: 
                if not ins and re.match('Material',s): continue
                break
            p=pick(q[1])
            if not p: ok=0;bad[q[1]]+=1
            ins.append([p,int(q[2].replace(',',''))])
        if ins and ok: out[i]=(T[m[1]],ins)
        break
old = os.path.join(ROOT, "tools/market-items.json")
if os.path.exists(old):   # ours from last time are not "already there"
    o = json.load(open(old)); [I.pop(k, None) for k in o["items"]]; have -= {r[0] for r in o["recipes"]}
SKIP = r"Lavientia|Torn Treasure Map|Moss Remover|Yolun|Memorial Candle|Valkyrie's Old Journal|Trade Voucher|Pouch of Abundant|Secret Book|Oceanteared|Refined Evergreen|Dim Origin|Impeccably|Fine Black Stone Powder|Miracle-Imbued|Shattered Dragon"
rec = {i: r for i, r in out.items() if not re.search(SKIP, X[i]["name"])}
for i in list(rec):   # two versions of the same crystal: the newer one
    if any(X[j]["name"] == X[i]["name"] and j > i for j in rec): del rec[i]
for i in range(767969, 767974):   # "Materials for 10"
    a = pick(D(i).split("Materials for 10:\n")[1].split(" x1\n")[0]); rec[i] = ("SIMPLE_ALCHEMY", [[a, 1], [821183, 10], [820901, 10], [766108, 350]], 10)
NOSALE = {6207,19923,24625,24627,45334,45340,54204,*range(54211,54225),56175,720905}   # flagged for sale, but the market doesn't list them
want = {i for i, x in X.items() if x.get("name") and x.get("marketable") and x.get("marketCategory") not in ("Pearl Item", "Dye") and x.get("marketSubCategory") != "Crafted Clothes" and i not in NOSALE and not x["name"].startswith("[Pet]")}
T4 = json.load(open(ROOT + "/shared/treasures.json"))
want |= {int(k) for k in T4["names"] if k.isdigit()} | set(T4.get("extra", []))
want |= set(rec) | {a for r in rec.values() for a, _ in r[1]}
want = sorted(i for i in want if str(i) not in I)
sheet, at = Image.open(PK + "/items.png").convert("RGBA"), json.load(open(PK + "/items.json"))
items, first, noicon = {}, {}, []
for i in want:
    x = X[i]; e = {"n": x["name"].strip().replace("[Warrior] La Orzeca", "La Orzeca"), "g": x.get("grade") or 0, "c": x.get("category") or "Etc"}
    if x.get("marketCategory") and x.get("marketable") and i not in NOSALE: e["mc"] = x["marketCategory"]; e["ms"] = x.get("marketSubCategory")
    if not e.get("ms"): e.pop("ms", None)
    for a, b in (("buyPrice", "bp"), ("sellPrice", "sv"), ("weight", "wt")):
        if x.get(a): e[b] = x[a]
    p = (x.get("icon") or "").lower(); f = os.path.join(ROOT, "public/icons", f"{i}.webp")
    if os.path.exists(f): e["ic"] = 1; first.setdefault(p, i)
    elif p in first: e["ic"] = 1; e["ii"] = first[p]
    elif p in at:
        n = at[p]; sheet.crop((n % 30 * 44, n // 30 * 44, n % 30 * 44 + 44, n // 30 * 44 + 44)).save(f, quality=90, method=6); e["ic"] = 1; first[p] = i
    else: noicon.append((i, x["name"], p))
    e["d"] = D(i).strip(); items[i] = e
json.dump({"items": items, "recipes": [[i, r[0], "", r[1], r[2] if len(r) > 2 else 1, 1] for i, r in rec.items()]}, open(old, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(items), "items", len(rec), "recipes; no icon:", len(noicon), noicon[:12])
json.dump(sorted({p for _, _, p in noicon}), open("/tmp/noicon.json", "w"))
