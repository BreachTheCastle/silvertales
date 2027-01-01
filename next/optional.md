# Every rule a group can switch. tools/next.py builds "Which Rules You Use" and "Optional Rules" from this, and js/next.js the switches.
# id | badge | on or off when you start.  replaces: a default rule it stands in for.  not: optional rules it can't run beside.  needs: a rule that must be on.
# pages: rules pages that show the "house" line while the choice differs from the start.

## Combat position
id: flank | Tactical | on
short: Standing on opposite sides of a foe helps you both.
pages: 05
house: No bonus for standing on opposite sides of a foe, or for other positions.

## Damage types on a Critical Hit
id: crit | Tactical | on
short: Slashing bleeds, piercing ignores resistance, bludgeoning knocks down.
pages: 04
house: A Critical Hit doubles the damage and does nothing more.

## Momentum
id: momentum | Tactical | on
short: A warrior regains 1 Exertion on the first hit each turn.
pages: 09
house: Hitting a foe gives no Exertion back.

## Fatigue when you fall
id: fallfat | Survival | on
short: Falling to 0 Hit Points gives you 1 Fatigue after the fight.
pages: 07
house: Falling to 0 gives no Fatigue. You still have only 1 AP on the turn after you're healed.

## Early flight limit
id: flight | Tactical | on
short: Until 5th level, you land at the end of each flying Move.
pages: 05
house: Flying heroes can stay in the air at any level.

## Safe Havens
id: haven | Survival | on
short: A Long Rest needs a safe place. In the wild you only get a Camp.
pages: 08
house: You can take a Long Rest anywhere you can sleep for a night.

## Supply
id: supply | Survival | on
short: One number covers food, torches, rope and arrows.
pages: 13, 08
house: Nobody tracks Supply. You have the ordinary things you need.

## Item Slots
id: slots | Survival | on
short: You carry as many things as your Strength, and at least 10.
pages: 13
house: You can carry anything that makes sense.

## Quick crafting
id: craft | Survival | on
short: Combine two tags with one roll to make a one-use item.
pages: 13
house: You only make things with the full crafting rules in Between Adventures.

## Bonds and Depth
id: bonds | Story | on
short: Caring about each other gives you Depth, and Depth becomes a special move.
pages: 11, 12
house: You don't track Depth or Bonds. Skip the question about Depth.

## Trust
id: trust | Story | on
short: The group shares a small pool for helping each other.
pages: 11
house: The group has no Trust pool.

## Pips for levels
id: xp | Core | on
short: You fill in pips for what you did in a session, and full rows are a new level.
pages: 12
house: You don't count pips.

## Destiny
id: destiny | Story | on
short: Your character has a purpose that gives a feature and a reward.
pages: 12
house: Nobody has a destiny. Question 6 is only about Convictions.

## Flaws, Convictions and Favors
id: drives | Story | on
short: Your Flaw, Conviction and Connection earn pips, and people you know can help you out.
pages: 25, 12
house: Nobody tracks Flaws, Convictions or Favors. Skip questions 5 to 7. A level costs 8 pips up to 3rd level and 12 after that, in rows of 4.

## Armor as damage reduction
id: dr | Tactical | off
short: Dexterity makes you hard to hit, and armor makes hits hurt less.
pages: 18, 03, 07
house: Your AC is 10 + Dexterity + shield, and armor takes damage off each weapon hit. Guard gives +2 AC but no extra soak.
| Armor | Damage taken off each hit |
| Light | 1 |
| Medium | 2 |
| Heavy | 4 |
- **Your AC** is 10 + your Dexterity modifier + your shield. Magic armor adds its bonus to the reduction in place of AC.
- **What counts:** Bludgeoning, Piercing and Slashing damage from attacks. A hit always deals at least 1.
- **Critical Hits** ignore the reduction.
- **Guard** gives +2 to AC as usual, but heavy armor doesn't take off anything more.
- **Monsters** keep their AC.
**Watch out for:** below 5th level a goblin can hardly hurt a knight, and a dragon never notices the armor. Give weak monsters one extra ally at those levels.

## Attack penalties
id: map | Tactical | off
short: Strike up to three times a turn, each less likely to hit than the last.
pages: 03, 04
house: You can Strike three times a turn. The second is at -4 and the third at -8. With Extra Attack they are at -2 and -6.
- **You can Strike up to three times a turn.** Your second Strike takes -4 to hit and your third -8. This is in place of the limit of two and of Disadvantage on the second.
- **With Extra Attack,** the penalties are -2 and -6.
- **Basic Maneuvers** count. Take the penalty off your maneuver DC instead.
- **Strikes a feature gives you** have no penalty and don't count, such as a third Strike from Relentless.
- **Monsters** use their page as it is.
**Watch out for:** warriors deal about a fifth to a third more damage if they do nothing but Strike. Give monsters a quarter more Hit Points.

## Saves that grow with your level
id: lvsave | Core | off
short: Add your whole level to your good saves and half of it to the others.
pages: 01, 15
house: Good saves add your whole level, and the others add half of it. Monster DCs go up by a quarter of the heroes' level.
- **Good saves** add your level. **Other saves** add half your level, rounded down. You don't add your Proficiency Bonus or an Expertise Die.
- **The Narrator** adds a quarter of the heroes' level, rounded down, to every monster and trap DC.
| Your level | Good save, now | Good save, this rule | Other save, now | Other save, this rule |
| 5 | 78% | 70% | 45% | 35% |
| 8 | 78% | 80% | 40% | 35% |
| 12 | 78% | 90% | 40% | 35% |
*These are the chances to pass against a typical monster of your level, with your best score on the good save and +0 on the other.*
**Watch out for:** without the higher DCs, a 12th-level hero never fails a good save.

## Wounds in your Item Slots
id: wounds | Survival | off
short: Each wound takes up room in your pack, so hurt heroes have to drop things.
pages: 07, 13, 08
house: Falling to 0, or blocking a Critical Hit, gives you a Wound that fills 1 Item Slot, not Fatigue.
replaces: fallfat
not: injuries
needs: slots
- **You take a Wound** when you fall to 0 Hit Points, or when you turn a Critical Hit into a normal hit without a shield. It fills **1 Item Slot**. You don't gain Fatigue from either.
- **No room?** Drop something at once, or you're Encumbered.
- **All your slots are Wounds?** The next one means you're dying: you wake only with a Long Rest.
- **Healing:** a Long Rest removes 2 Wounds. *Lesser restoration*, or a week with a healer, removes 1.
**Watch out for:** a group that is losing will also lose its gear. Give them a way back to what they dropped.

## Bigger Mana costs
id: mana27 | Core | off
short: Spells cost 2 to 9 Mana from a bigger pool, as spell points used to.
pages: 10
house: Spells cost more Mana than their level, from a bigger pool. The table is on Optional Rules.
| Spell level | 1st | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th | 9th |
| Mana | 2 | 3 | 5 | 6 | 7 | 9 | 10 | 11 | 13 |
**Your pool:**
| You are | Your Mana |
| A full caster | Your levels in full caster classes + 7 |
| A half caster | Half your level in the class + 5 |
| Someone who casts a little | A third of your level in the class + 5 |
- Where a spell says "for each extra Mana", read "for each spell level higher", and pay that level's cost.
- Features that give or cost Mana use the cost of a spell of that level. 1 Mana becomes 2.
- *Counterspell* stops a spell that cost no more than you paid.
- Psionic points don't change.
You get about as many big spells as before, within half a spell. It's more to remember for the same result.

## Deed dice
id: deed | Tactical | off
short: Warriors roll one more die with a Strike, and a 3 or more adds a stunt.
pages: 04, 09
house: Warriors roll a Deed Die with their first Strike each turn. It takes the place of Momentum.
replaces: momentum
not: escalation
Warrior classes get this. Once each turn, roll a **Deed Die** with a Strike. Don't add it to anything. If the Strike hits and the die shows 3 or more, choose one:
- **Shove:** push the target 1 Space
- **Trip:** it falls Prone
- **Rattle:** it can't use its Reaction until your next turn
- **Slip past:** you move 2 Spaces, and it can't make an opportunity attack
- **Sand in the eyes:** its next attack before your next turn has Disadvantage
| Your warrior level | Deed Die | Chance |
| 1 to 4 | d4 | 50% |
| 5 to 10 | d6 | 67% |
| 11 and up | d8 | 75% |
A target more than one size larger than you can't be shoved or tripped this way.
**Watch out for:** it's one more die every turn. Roll it together with the d20.

## The escalation die
id: escalation | Tactical | off
short: Every round the heroes hit harder, so fights speed up at the end.
pages: 03, 04, 09
house: Heroes add the escalation die to attack rolls: +1 in round 2, +2 in round 3, +3 from round 4. It takes the place of Momentum.
replaces: momentum
not: deed
Put a big die where everyone can see it. At the start of the **second round** turn it to 1, then 2, then 3. It stays at 3.
- **Heroes** add it to attack rolls, and to the DC of their spells and maneuvers.
- **Bosses** add it too.
- If the heroes waste a whole round without attacking or doing anything risky, it doesn't go up.
**Watch out for:** it adds about a tenth to the heroes' damage over four rounds. Players will save their best moves for later rounds, which is the idea.

## Popcorn initiative
id: popcorn | Tactical | off
short: Whoever finishes a turn chooses who goes next.
pages: 03
house: Whoever finishes a turn chooses who acts next, friend or foe.
1. Roll Initiative as usual. The best roll goes first, or the enemies if nobody meets their score.
2. When your turn ends, choose who goes next: anyone, on either side, who hasn't acted this round.
3. When everyone has acted, the last one to act chooses who starts the next round. It has to be someone from **the other side**.
- **Bosses** count as two creatures.
- **Several monsters of one kind** count as one choice.
**Watch out for:** if one side goes all at once, the other side then does the same. The rule about the other side keeps anyone from acting twice in a row.

## Usage dice
id: usage | Survival | off
short: Each kind of supply has a die that shrinks until you run out.
pages: 13, 08
house: Each kind of supply has a usage die. It takes the place of Supply.
replaces: supply
Each kind of supply has its own die: **d12, d10, d8, d6 or d4**.
- **Roll it** after a night's food, after an hour or so of light, or after a fight in which you used that ammunition.
- **On a 1 or 2,** use the next smaller die. On a 1 or 2 with a d4, you've run out.
- **Buying:** one step up costs 1 silver. A new kind starts at d6 for 2 silver.
- **Where a rule says "1 Supply",** roll your food die once.
**Watch out for:** you roll more, and luck decides more.

## Spell backlash
id: backlash | Core | off
short: Cast a spell for less Mana, and risk being hurt by it.
pages: 10
house: You can pay 1 less Mana for a spell and risk a backlash.
When you cast a spell with Mana, you can pay **1 less**, or 2 less with Bigger Mana costs. It can bring the cost to 0. Then roll a d20 + your spellcasting modifier against DC 12 + the spell's level.
- **If you succeed,** nothing happens.
- **If you fail,** the spell still works, but you take 1d6 Psychic damage for each level of the spell. Nothing can reduce it.
- **On a natural 1,** you also gain 1 Strife.
**Watch out for:** 1st-level spells become nearly free for brave casters. Use it once a turn at most.

## Real torches
id: torches | Survival | off
short: A torch burns for one real hour at your table.
pages: 13, 05
house: A torch lasts one real hour. Keep a timer where everyone can see it.
Set a timer for one hour when somebody lights a torch. When it rings, it's Dark until someone lights another for 1 Supply. A lantern lasts two hours. *Light* and other cantrips count as a torch, and the caster has to cast them again.
Stop the timer in breaks and when you look up a rule.
**Don't use this** if anyone in your group needs more time to read, talk or decide.

## Spell themes
id: themes | Core | off
short: Choose two themes, such as Fire or Shadow, and you know your spells.
pages: 10
house: You can pick themes in place of single spells. See Spell Themes.
A simpler way to choose spells. No spell is gone, and one player can use it while another picks spells one by one. The lists are on Spell Themes.

## Lasting injuries
id: injuries | Survival | off
short: Falling to 0 can leave a mark that stays.
pages: 07
house: Roll on the table in Injuries when you fall to 0 Hit Points.
not: wounds
When you fall to 0 Hit Points, roll on the table in Injuries. Use at most one for each hero in each fight.

## Week-long rests
id: weekrest | Survival | off
short: A Short Rest takes a night and a Long Rest takes a week.
pages: 08
house: A Short Rest takes a night, and a Long Rest takes a week in a Safe Haven.
A **Short Rest** takes a night, and a **Long Rest** takes a week in a Safe Haven. There is no Camp.
**Watch out for:** you no longer recover after each fight. Use one fight where you'd normally use two or three.

## Milestones
id: milestones | Core | off
short: The group goes up a level when the story says so.
pages: 12
house: The Narrator says when everyone goes up a level.
replaces: xp
The Narrator says when everyone goes up a level, usually after a chapter of the story.

## Levels 13 to 20
id: high | Core | off
short: Play on after 12th level, with 7th to 9th level spells.
pages: 12, 10
house: Your group plays past 12th level.
Every class page keeps its features up to 20th level, and every spell up to 9th level is still here. Agree on it before you reach 12th level. See Experience and Levels.

## Two callings
id: cap | Core | off
short: Nobody takes more than half the game's levels in one class, so everyone mixes.
pages: 23, 12
house: At most 6 levels in one class, or 10 if you play to 20th level.
| You play to | Most levels in one class |
| 12th level | 6 |
| 20th level | 10 |
- **To go further,** take levels in another class. There are no requirements. See More Than One Class.
- **A Commoner** keeps all 8 levels, because the last one is free.
- **Motif classes** stop at 6 too in the 12-level game.
- **Heroes who are already past it** keep what they have and take their next levels elsewhere.
**Watch out for:** nobody reaches the strongest features of a class. Agree on it before you start.

## Social combat
id: social | Story | off
short: Turn an argument that matters into a fight with words.
pages: 14
house: Big arguments use Social Combat, not a Clock.
See Social Combat. Use it for a trial or a debate at court. A Clock is enough for the rest.

## Mass combat
id: mass | Tactical | off
short: Lead armies against each other.
pages: 15
house: Battles between armies use Mass Combat.
See Mass Combat.

## Prestige
id: prestige | Story | off
short: Your fame is a number that opens doors and brings followers.
pages: 11
house: Your fame is a number. See Prestige Rating.
See Prestige Rating and Followers. If it's off, the most followers you can have is your Proficiency Bonus.

## Corruption
id: corruption | Story | off
short: Dark power leaves a mark on you.
pages: 07
house: Dark places and dark magic use the Corruption page.
See Corruption.
