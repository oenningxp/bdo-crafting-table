"""Turns an item description from the game files into plain text (used by prep_game.py and from_extraction.py)."""
import re
KEYS = {"KeyBind:Manufacture": "L", "KeyBind:Attack1": "LMB", "KeyBind:Attack2": "RMB", "KeyBind:Kick": "F", "KeyBind:CrouchOrSkill": "Q",
        "KeyBind:Jump": "Space", "KeyBind:MouseCursorOnOff": "Ctrl", "KeyBind:Interaction": "R", "TextBind:TEXTBIND_INTERACTION": "R",
        "TextBind:TEXTBIND_MY_INFORMATION": "My Information", "TextBind:USING_CLICK_RMB": "Right-click", "TextBind:USE_CLICK_RMB": "Right-click to use",
        "TextBind:CLICK_ON_RMB": "Right-click", "TextBind:LOCATE_CLICK_RMB": "Right-click to locate the NPC", "TextBind:LOAD_CLICK_RMB": "Right-click"}
def clean(d):
    d = re.sub(r"<PA[^>]*>", "", d or "").replace("\r", "")
    d = re.sub(r"\{((?:Key|Text)Bind:[^}]*)\}", lambda m: KEYS.get(m.group(1), m.group(0)), d)
    out = []
    for l in d.split("\n"):
        l = " ".join(l.split())
        if "Bind:" in l:  # a whole paragraph the client fills in from another table
            l = re.sub(r"\{[^}]*\}", "", l).strip(" -※.()")
            if len(l) < 12 or l.endswith(":"): continue
            l = "- " + l if not l.startswith("-") else l
        out.append(l)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()
