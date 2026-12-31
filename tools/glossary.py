#!/usr/bin/env python3
"""Builds d/glossary.json, the short explanations shown when a rules word is pointed at.

Every explanation is lifted word for word from the site's own rule entries, so editing a
rule updates its tooltip the next time this runs (tools/bake.py calls it on every publish).
Conditions are picked up by themselves from the "Conditions" rule: one heading, one condition.
"""
import glob, html, json, os, re, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "d")

# name, words that show it (a pattern), rule entry, how the sentences to show start
TERMS = [
 ("Fatigue", r"fatigue(?! track)", "Conditions", ["Fatigue represents", "Cannot Sprint or Dash", "Disadvantage on Strength, Dexterity, and Constitution checks", "Speed halved and unable", "Disadvantage on attack rolls and saving throws using Strength", "Hit Dice halved", "Speed reduced to 5", "Doomed"]),
 ("Strife", r"(?<=of )(?:fatigue (?:or|and) )?strife|strife(?= level| track)|(?<=fatigue (?:or|and) )strife", "Conditions", ["Strife represents", "Disadvantage on Intelligence, Wisdom, and Charisma checks", "Disadvantage on concentration checks", "Can only take a bonus action", "Disadvantage on attack rolls and saving throws using Intelligence", "A creature which reaches the 7th level of the strife"]),
 ("Advantage", r"advantage(?! of)", "The Core Rule", ["Sometimes a circumstance grants", "When that happens, you roll two", "For advantage,", "When you have both advantage"]),
 ("Disadvantage", r"disadvantage", "The Core Rule", ["Sometimes a circumstance grants", "When that happens, you roll two", "For disadvantage,", "When you have both advantage"]),
 ("Expertise die", r"expertise (?:die|dice)", "The Core Rule", ["When you make a d20 roll with which", "You can never roll more than one expertise", "If another class feature or situation grants an expertise"]),
 ("Critical hit", r"critical hits?", "Damage and Recovery", ["When you score a critical hit"]),
 ("Ongoing damage", r"ongoing (?:\w+ )?damage", "Damage and Recovery", ["Some attacks, spells, and effects deal ongoing", "This hit point loss happens", "The ongoing damage continues"]),
 ("Resistance", r"resistan(?:ce|t) to", "Damage and Recovery", ["A creature or an object with resistance"]),
 ("Vulnerability", r"vulnerab(?:ility|le) to", "Damage and Recovery", ["A creature or an object with vulnerability"]),
 ("Temporary hit points", r"temporary hit points?", "Damage and Recovery", ["When you have temporary hit points and take", "Healing can’t restore temporary", "Temporary hit points never stack"]),
 ("Death saving throw", r"death sav(?:ing throw|e)s?", "Damage and Recovery", ["Whenever you start your turn with 0", "Roll a d20.", "If the result is 10", "Otherwise, you fail", "On your third success", "On your third failure"]),
 ("Saving throw", r"(?<!death )saving throws?", "Ability Checks", ["A saving throw (sometimes called a save) represents"]),
 ("Ability check", r"ability checks?", "Ability Checks", ["An ability check tests"]),
 ("Short rest", r"short(?: or long)? rests?", "Resting", ["A short rest is", "At the end of a short rest"]),
 ("Long rest", r"long rests?", "Resting", ["A long rest is", "After a long rest has", "The character also regains", "A character cannot benefit from more"]),
 ("Haven", r"havens?", "Resting", ["A haven is", "While on a journey, adventurers are only"]),
 ("Difficult terrain", r"difficult terrain", "World Bonuses, Penalties, and Cover", ["Every foot of movement you take within", "Multiple hazards that would"]),
 ("Half cover", r"half cover", "World Bonuses, Penalties, and Cover", ["Half cover is", "Half cover provides"]),
 ("Three-quarters cover", r"three-quarters cover", "World Bonuses, Penalties, and Cover", ["Three-quarters cover obscures", "It provides you with a +5"]),
 ("Total cover", r"total cover", "World Bonuses, Penalties, and Cover", ["Total cover keeps", "You cannot be targeted directly"]),
 ("Lightly obscured", r"lightly obscured|dim light", "The Environment", ["A lightly obscured area is", "Dim light creates"]),
 ("Heavily obscured", r"heavily obscured", "The Environment", ["An area that is heavily", "Darkness creates a heavily"]),
 ("Opportunity attack", r"opportunity attacks?", "Making an Attack", ["You can use your reaction to attempt an opportunity", "An opportunity attack is"]),
 ("Surprised", r"surprised", "Surprise and Sudden Actions", ["A surprised creature rolls initiative", "A creature counts as surprised"]),
 ("Hacking", r"(?<!Brasswing )(?<!brasswing )hackers?|hackable|hacking (?:DC|maneuvers?|attempts?)|contested hacks?", "Hacking", ["Hacking is breaking into runes", "A person who does this"]),
 ("Exertion", r"exertion(?: points?)?", "Combat Maneuvers", ["To use a combat maneuver, you must expend", "You have a maximum number of exertion", "You regain any spent exertion"]),
 ("Stance", r"(?:combat )?stances?", "Combat Maneuvers", ["Activating a combat stance", "Once activated, a combat stance"]),
 ("Proficiency bonus", r"proficiency bonus", "Ability Checks", ["Every creature has a proficiency bonus", "When applicable, you add your proficiency", "If two different rules say you can add"]),
 ("Concentration", r"concentrat(?:ion|ing)", "Spellcasting", ["If this concentration ends", "A spellcaster’s concentration can be ended", "The spellcaster chooses to end concentration", "The spellcaster is incapacitated or killed", "The spellcaster successfully casts another", "If the spellcaster takes damage while"]),
 ("Ritual", r"as a ritual|ritual spells?", "Spellcasting", ["If they choose to cast it as a ritual, they", "A spell cast as a ritual can’t"]),
 ("Dash", r"Dash(?: action)?", "Actions in Combat", ["When you take the Dash"]),
 ("Disengage", r"Disengage(?: action)?", "Actions in Combat", ["When you take the Disengage"]),
 ("Dodge", r"Dodge(?: action)?", "Actions in Combat", ["Until the start of your next turn, attacks against you"]),
 ("Help", r"Help action", "Actions in Combat", ["The creature you aid"]),
 ("Hide", r"Hide action", "Actions in Combat", ["When you take the Hide", "If you succeed, you gain"]),
 ("Ready", r"Ready action", "Actions in Combat", ["When you take the Ready", "You first choose"]),
 ("Search", r"Search action", "Actions in Combat", ["When you take the Search"]),
 ("Sprint", r"Sprint(?: action)?", "Actions in Combat", ["When you take the Sprint", "You may not take any other"]),
 ("Press the Attack", r"Press the Attack", "Actions in Combat", ["Before you take the Attack action, you can use", "Until the beginning of your next turn, your melee attacks against that", "When you Press the Attack, your target"]),
 ("Fall Back", r"Fall Back", "Actions in Combat", ["Whenever a creature takes the Press", "You move backwards"]),
 ("Knockdown", r"Knockdown", "Basic Maneuvers", ["You can use the Knockdown", "The target makes"]),
 ("Overrun", r"Overrun", "Basic Maneuvers", ["You can use an action or bonus action to make an Overrun", "Make a Strength saving throw against"]),
 # the new rules, and the words around spells, psionics and gear
 ("Magic action", r"Magic action", "Actions in Combat", ["When you take the Magic"]),
 ("Attack action", r"Attack action", "Actions in Combat", ["Certain class and monster features, like Extra", "Each time you make an attack as part"]),
 ("Study", r"Study action", "Actions in Combat", ["When you take the Study"]),
 ("Influence", r"Influence action", "Actions in Combat", ["When you take the Influence"]),
 ("Drawing and stowing weapons", r"(?:draw|stow|draw or stow) (?:a|one|the|your) weapons?", "Actions in Combat", ["Each time you make an attack as part"]),
 ("Emanation", r"emanations?", "Spellcasting", ["An emanation surrounds", "A 10-foot emanation", "If text calls an effect an aura"]),
 ("Cone", r"(?<=foot )cone|(?<=feet )cone", "Spellcasting", ["A cone extends"]),
 ("Cylinder", r"cylinder", "Spellcasting", ["A cylinder's point of origin", "A cylinder includes"]),
 ("Line", r"(?<=foot )line|(?<=foot-long )line|line(?= that is \d)", "Spellcasting", ["A line extends"]),
 ("Sphere", r"(?<=radius )sphere|(?<=foot )sphere", "Spellcasting", ["A sphere's point of origin", "The sphere's radius"]),
 ("Spell slot", r"spell slots?", "Spellcasting", ["Most spellcasting classes' reserves", "A spell slot is expended", "Taking a long rest restores", "On each turn, you can spend a spell slot"]),
 ("Cantrip", r"cantrips?", "Spellcasting", ["Level 0 spells"]),
 ("Spell attack", r"(?:(?:ranged|melee) )?spell attacks?(?: rolls?| modifier)?", "Spellcasting", ["Ranged and melee spell attacks", "The attack bonus for a spell attack"]),
 ("Potion", r"potions?(?! of)", "Medicinals", ["As an action, you drink a potion", "You don't roll", "As a bonus action, you drink a potion"]),
 ("Psionic points", r"psionic points?", "Psionics", ["To manifest a power of level I", "You regain all of your psionic points"]),
 ("Power rating", r"power rating", "Psionics", ["Your power rating shows", "You can only learn and manifest"]),
 ("Surge", r"surges?(?= costs?| options?)|(?:a|the|this|its) surge", "Psionics", ["Many powers have a surge", "A surge costs more"]),
 ("Psionics save DC", r"psionics? save DC", "Psionics", ["Psionics save DC ="]),
 ("Psionic power", r"psionic powers?", "Psionics", ["Each psionic power has", "Level 0 powers are called", "Psionic powers aren't spells"]),
 ("Inspiration", r"(?<!bardic )inspiration(?! feature| die| dice)", "Destiny", ["Whenever you or an ally you can see makes", "Alternatively, you can spend inspiration", "You either have inspiration"]),
 ("Attunement", r"attun(?:e|es|ed|ing|ement)", "Enchanted Gear", ["The process of attunement requires", "Unless it has a feature or trait that allows it, a creature can be attuned"]),
 ("Skill specialty", r"skill special(?:ty|ties)", "Skills", ["When a character makes an ability check to which"]),
 ("Supply", r"Supply", "Resting", ["Any character that does not consume", "A character recovers from one level"]),
 ("Blindsight", r"blindsight", "The Environment", ["A creature with blindsight"]),
 ("Darkvision", r"darkvision", "The Environment", ["Darkvision allows"]),
 ("Truesight", r"truesight", "The Environment", ["This allows a creature to see in normal or magical darkness", "A creature with truesight can also"]),
 ("Suffocating", r"suffocat(?:e|es|ing|ion)", "The Environment", ["Once a creature is out of breath", "At the start of its next turn, the suffocating"]),
 ("Bright light", r"bright light", "The Environment", ["Bright light is"]),
 ("Grapple", r"Grapple", "Basic Maneuvers", ["You can use the Grapple maneuver to grab", "You must have at least one free hand", "On a failure, you deal basic melee damage and the target becomes grappled"]),
 ("Shove", r"Shove", "Basic Maneuvers", ["You can use the Shove"]),
 ("Disarm", r"Disarm", "Basic Maneuvers", ["You can use the Disarm"]),
 ("Unarmed strike", r"unarmed strikes?", "Making an Attack", ["All creatures are proficient with their natural", "Unless otherwise noted, an unarmed strike"]),
 ("Attack roll", r"attack rolls?", "Making an Attack", ["An attack roll is", "A natural 20 on an attack", "On the flip side"]),
 ("Critical success", r"critical success(?:es)?", "The Core Rule", ["A natural 20 on an ability check", "On a critical success"]),
 ("Critical failure", r"critical failures?", "The Core Rule", ["A natural 1 on an ability check", "On a critical failure"]),
 ("Damage immunity", r"immun(?:e|ity) to (?:\w+, )*(?:and |or )?\w+ damage", "Damage and Recovery", ["Damage immunity does not"]),
 ("Stable", r"(?:is|becomes?|being|and) stable|stabili[sz]es?", "Damage and Recovery", ["A stable creature doesn't", "The creature stops being stable", "A stable creature that isn't healed"]),
 ("Hit Dice", r"hit (?:die|dice)", "Resting", ["At the end of a short rest", "For each Hit Die", "The character also regains expended"]),
 ("Flanking", r"flank(?:s|ed|ing)?", "Movement and Position", ["When you and", "If you are not using a grid"]),
 ("Squeezing", r"squeez(?:e|es|ing)(?= through| into)", "Movement and Position", ["A creature usually has the option to squeeze"]),
 ("Carrying capacity", r"carrying capacity", "Lifting and Carrying", ["Your carrying capacity is", "If you exceed your carrying"]),
 ("Bulky", r"bulky(?: items?)?", "Lifting and Carrying", ["You can carry a number of bulky"]),
 ("Initiative", r"initiative", "Initiative", ["The initiative step sets", "Each participant makes an ability check", "This ability check is"]),
 ("Reaction", r"reactions?", "Turn Order", ["Within a single round, you can take"]),
 ("Action", r"(?!)", "Turn Order", ["Within a single round, you can take"]),
 ("Free object interaction", r"free object interactions?", "Turn Order", ["Within a single round, you can take"]),
 ("Bonus action", r"bonus actions?", "Turn Order", ["Within a single round, you can take"]),
]
CASED = {"Magic action", "Attack action", "Study", "Influence", "Grapple", "Shove", "Disarm", "Supply", "Dash", "Disengage", "Dodge", "Help", "Hide", "Ready", "Search", "Sprint", "Press the Attack", "Fall Back", "Knockdown", "Overrun"}
# words that also have an everyday meaning only count in these uses
CONDITION_WORDS = {"Placid": r"placid condition", "Manic": r"manic condition", "Enraged": r"enraged condition|(?:is|becomes?|are) enraged", "Prone": r"(?<!Being )prone(?! to)", "Slowed": r"slowed(?! by)"}
BLOCK = re.compile(r"</?(?:p|li|ul|ol|h[1-6]|tr|td|th|div|table|tbody|thead|br|hr)\b[^>]*>", re.I)
def lines(h):
    t = html.unescape(re.sub(r"<[^>]+>", "", BLOCK.sub("\n", h))).replace("\xa0", " ")
    t = [re.sub(r"\s+([.,;:)])", r"\1", re.sub(r"\s+", " ", x)).strip() for x in t.split("\n")]
    return [x for x in t if x]
def sentences(h): return [s.strip() for x in lines(h) for s in re.split(r"(?<=[.!?])\s+(?=[A-Z“])", x)]

def main(out_dir=None):
    rules = {}
    for f in sorted(glob.glob(os.path.join(D, "Rule.[0-9]*.json"))):
        for r in json.load(open(f, encoding="utf-8")): rules.setdefault(r["name"], r)
    out, missing = [], []
    c = rules.get("Conditions")
    if c:
        parts = re.split(r"<h2\b[^>]*>(.*?)</h2>", c["description"], flags=re.S | re.I)
        for name, body in zip(parts[1::2], parts[2::2]):
            name = " ".join(lines(name)); ls = lines(body)
            if not re.fullmatch(r"[A-Z][a-z]+", name) or not ls: continue
            ls = [x for x in ls if name != "Fixated" or re.match("A (?:fixated )?creature", x)]
            out.append({"n": name, "k": "Condition", "m": CONDITION_WORDS.get(name, name.lower()), "t": ls[:7], "r": c["id"]})
    sk = rules.get("Skills")
    if sk:
        parts = re.split(r"<h[2-4]\b[^>]*>(.*?)</h[2-4]>", sk["description"], flags=re.S | re.I)
        for name, body in zip(parts[1::2], parts[2::2]):
            name = " ".join(lines(name)); ls = [x for x in sentences(body) if not x.startswith("Specialties")]
            if re.fullmatch(r"[A-Z][a-z]+(?: (?:of )?[A-Z][a-z]+)*", name) and "Specialties:" in " ".join(lines(body)) and ls: out.append({"n": name, "k": "Skill", "m": rf"{name}(?= (?:checks?|skills?|proficiency))|(?<=\()(?:{name})(?=[),])|(?<=proficien(?:t|cy) (?:in|with) (?:the )?){name}", "t": ls[:3], "r": sk["id"], "c": 1})
    for name, pat, rule, starts in TERMS:
        r = rules.get(rule); got = []
        if r:
            ss = sentences(r["description"])
            for s in starts:
                hit = next((x for x in ss if x.startswith(s) or x.replace("’", "'").startswith(s.replace("’", "'"))), None)
                if hit and hit not in got: got.append(hit)
                elif not hit: missing.append(f"{name}: {s}")
        if name in ("Fatigue", "Strife"): got = [got[0]] + [f"Level {i}: {x}" if not x.startswith("A creature which") else x for i, x in enumerate(got[1:], 1)]
        if got: out.append({"n": name, "k": rule, "m": pat, "t": got, "r": r["id"], **({"c": 1} if name in CASED else {})})
    txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(out_dir or D, "glossary.json"), "w", encoding="utf-8").write(txt)
    print(len(out), "rules words explained.")
    for m in missing: print("  no sentence starts with ->", m)

if __name__ == "__main__": main()
