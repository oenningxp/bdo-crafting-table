"""Reads the game's quest table (quest.dbss + allquestlist.bss): quest id → [(item, count), ...]. Used by make_quests.py and make_journals.py.
quest.dbss holds one record per quest, in allquestlist.bss order; the layout is described in make_quests.py."""
import os, re, struct, sys
def rewards(bdir):
    d = open(os.path.join(bdir, "quest.dbss"), "rb").read()
    a = open(os.path.join(bdir, "allquestlist.bss"), "rb").read()
    ids = struct.unpack_from(f"<{struct.unpack_from('<I', a, 4)[0]}I", a, 8)
    U = lambda o: struct.unpack_from("<I", d, o)[0]
    SLOT = re.compile(rb"\x0f\x00\x00\x00\x00")
    LAYOUTS = [(12, 0, 178, 13), (12, 10, 178, 11), (16, 17, 180, 11)]  # lead, extra, reward size, trailer (last: client 3554, Dec 2026)

    def walk(lead, extra, stride, trailer):
        out, p = {}, 4
        for q in ids:
            p += lead
            for _ in range(2):  # accept / complete scripts
                n = struct.unpack_from("<Q", d, p)[0]
                if n > 20000: return None
                p += 8 + 2 * n
            key = struct.pack("<I", q)
            k = d.find(key, p, p + 20000)
            while k >= 0:  # the id follows the objective text, whose length must end right before the category
                c = k + 8
                n = U(c)
                if n < 200 and d[c + 4 + 2 * n + 8] in (4, 7): break
                k = d.find(key, k + 1, p + 20000)
            if k < 0: return None
            c += 4 + 2 * n + 9 + extra
            rew = []
            for _ in range(2):
                n = U(c); c += 4
                if n > 256: return None
                rew += [(U(c + i * stride + 25), U(c + i * stride + 29)) for i in range(n)]
                c += n * stride
            e = d.find(key, c)
            if e < 0: return None
            # rewards in later blocks (season and class quests): same slot, 0x0f then a zero, right before item and count
            for m in SLOT.finditer(d, c, e):
                rew.append(struct.unpack_from("<II", d, m.end()))
            out[f"{q & 0xFFFF}-{q >> 16}"] = rew
            p = e + 4 + trailer
        return out if p == len(d) else None

    rec = next((r for r in (walk(*l) for l in LAYOUTS) if r), None)
    if not rec: sys.exit("quest.dbss: the record layout changed again — add it to LAYOUTS (see the extractor's quest decoder)")
    return rec
