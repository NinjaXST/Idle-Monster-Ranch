/* ============================================================
   Idle Monster Ranch — prototype
   Data-driven design: species, types, moves and encounters are
   defined as data below so new content can be added without
   touching game logic.
   ============================================================ */

"use strict";

/* ---------------- Game data (data-driven) ---------------- */

// 8 game types (COMBAT_MECHANICS.md §7). Resistance is percentage-based now,
// so the old Fire>Grass>Water>Fire strength cycle is gone — each type's
// strength comes from its monsters' resistance stats instead.
// NOTE: there is no "physical" type. Physical is an attack CATEGORY only
// (every monster of every type has access to physical attacks); it is not a
// monster type. Monsters are Fire, Water, Grass, Earth, Electric, Ice,
// Poison or Psychic.
const TYPES = {
  fire:     { name: "Fire",     emoji: "🔥" },
  water:    { name: "Water",    emoji: "💧" },
  grass:    { name: "Grass",    emoji: "🍃" },
  earth:    { name: "Earth",    emoji: "⛰️" },
  electric: { name: "Electric", emoji: "⚡" },
  ice:      { name: "Ice",      emoji: "❄️" },
  poison:   { name: "Poison",   emoji: "☠️" },
  psychic:  { name: "Psychic",  emoji: "🔮" },
};

// Starting moves (COMBAT_MECHANICS.md §4): every monster spawns from an egg
// with EXACTLY ONE move. `cat` is the attack category (Physical or Special —
// decides which stats are used for hit rolls), `type` is the damage type
// (decides which resistance applies), `cost` is the energy cost — {type: n}
// energy of that type per use (COMBAT_MECHANICS.md §3/§4). Every starting
// All starting moves cost no energy (cost: null — free), shown as
// "Cost: Free" in the text boxes. No move has type "physical": Physical is a category, not a type. A move's
// type is always one of the 8 monster types, and its resistance is looked up
// under that type (COMBAT_MECHANICS.md §6/§7).
const MOVES = {
  rock_throw:   { id: "rock_throw",   name: "Rock Throw",   cat: "Physical", type: "earth",    power: 40, cost: null,
                  flavor: "Hurls a jagged stone that chips whatever it strikes." },
  // Boulderhorn's ability (Tommy): "Horn Attack" — a plain Earth PHYSICAL
  // attack that costs nothing, power 50. No rider (same shape as Hot Talons).
  // No `rules` field (Tommy): plain striker, nothing to remind about.
  horn_attack:  { id: "horn_attack",  name: "Horn Attack",  cat: "Physical", type: "earth",    power: 50, cost: null,
                  flavor: "A charging bullrush that drives the horn straight through." },
  // Mudtusk's ability (Tommy): "Nasal Goo" — a free Earth SPECIAL attack,
  // power 35, whose rider is the Tangle debuff: on a HIT it applies 1 Tangle
  // stack to the target (same web engine as Web Shot / Silk Shot — each
  // stack reduces the target's Physical Attack by 1, stacks last the whole
  // encounter). NO `rules` field (Tommy): the "+1 Tangle" rider in the meta
  // line already tells the story.
  nasal_goo:    { id: "nasal_goo",    name: "Nasal Goo",    cat: "Special",  type: "earth",    power: 35, cost: null,
                  web: 1,
                  flavor: "A glob of thick goo that snags the target and weighs it down." },
  // Emberkit's ability (Tommy): "Flaming Fur" — a Fire SPECIAL attack that
  // costs nothing, power 30, whose rider is the HEAT buff: using it gives the
  // user 1 Heat stack (hit or miss — like Puff Up / Icicle Field, only a
  // cancelled ✕ never applies it). Heat is Chill's opposite: each stack
  // BUFFS the monster by +1 Physical Attack AND +1 Special Attack
  // (effectivePatk / effectiveSatk, read-time). Stacks stack indefinitely and
  // last for the whole encounter (reset per stage, like Chill).
  flaming_fur:  { id: "flaming_fur",  name: "Flaming Fur",  cat: "Special",  type: "fire",     power: 30, cost: null,
                  heat: 1,
                  // NO `rules` field (Tommy): the Heat rider in the meta line
                  // already tells the story — a rules line repeating it is
                  // unwanted duplication in the move boxes. Future abilities
                  // follow the same shape: no reminder/rules text.
                  flavor: "Its warm coat blazes — the fiercer the fight, the hotter the fur." },
  // Flaremingo's starting ability (Tommy): "Fiery Peck" — a Fire PHYSICAL
  // attack that costs nothing, power 35, and whose rider is the Burn debuff:
  // on a HIT it applies 5 Burn stacks to the target (the same burn engine as
  // Flaming Feathers — stacks tick at the start of each turn and burn down).
  // No `rules` field (Tommy): the "· +5 Burn" rider in the meta line already
  // tells the story.
  fiery_peck:   { id: "fiery_peck",   name: "Fiery Peck",   cat: "Physical", type: "fire",     power: 35, cost: null,
                  burn: 5,
                  flavor: "A scorching peck that leaves feathers smoldering on the foe." },
  // Blazecrest's ability (Tommy): "Hot Talons" — a Fire PHYSICAL attack that
  // costs nothing, power 50. A plain striker with no rider.
  hot_talons:   { id: "hot_talons",   name: "Hot Talons",   cat: "Physical", type: "fire",     power: 50, cost: null,
                  flavor: "Searing talons strike twice as hot as any ordinary claw." },
  // Pyronix's starting ability (Tommy): a Fire special attack that costs 1
  // Fire energy, power 10 — and whose bite is the Burn debuff: on a HIT it
  // applies 20 Burn stacks to the target. Burn ticks at the START of EACH
  // turn (BOTH monsters' turns, not just the burned monster's): the burned
  // monster loses 1 HP per current stack and the stacks then drop by one —
  // a 20-stack burn deals 20+19+…+1 over twenty turns. Like poison, burn CAN KO
  // and stacks reset per encounter (nextEncounter).
  flaming_feathers: { id: "flaming_feathers", name: "Flaming Feathers", cat: "Special", type: "fire", power: 10, cost: { fire: 1 },
                  burn: 20,
                  // NO `rules` field (Tommy): the Burn rider in the meta line
                  // already tells the story — a rules line repeating it is
                  // unwanted duplication in the move boxes.
                  flavor: "A burst of blazing feathers that clings and smolders." },
  // Ribblet's new ability (Tommy): "Magic Ribbit" — a free Water SPECIAL
  // attack, power 45 (replaces Splash). A plain striker with no rider (same
  // shape as the old Splash).
  magic_ribbit: { id: "magic_ribbit", name: "Magic Ribbit", cat: "Special",  type: "water",    power: 45, cost: null,
                  flavor: "A spell-charmed croak that ripples into a burst of water." },
  // Spraysel's new ability (Tommy): "Tail Splash" — a Water PHYSICAL attack
  // that costs nothing, power 35, whose rider is the Drown debuff: on a HIT
  // it applies 1 Drown stack to the target (same Drown engine as Gush —
  // stacks tick at the start of EVERY turn, both monsters').
  // NO `rules` field (Tommy): the "+1 Drown" rider in the meta line already
  // tells the story.
  tail_splash:  { id: "tail_splash",  name: "Tail Splash",  cat: "Physical", type: "water",    power: 35, cost: null,
                  drown: 1,
                  flavor: "A mighty flick of the tail that sends water crashing down." },
  // Whalsplash's new ability (Tommy): "Gush" — a Water SPECIAL attack that
  // costs 1 Water energy, power 30 (nerfed from 40), whose rider is the Drown debuff: on a HIT
  // it applies 2 Drown stacks to the target. Drown ticks like Burn at the
  // start of EVERY turn (BOTH monsters' turns): the drowning monster loses
  // 10% of its MAX HP (rounded), then the stacks drop by one. Like every
  // other debuff it can KO and stacks reset per encounter (nextEncounter).
  gush:         { id: "gush",         name: "Gush",         cat: "Special",  type: "water",    power: 30, cost: { water: 1 },
                  drown: 2,
                  // NO `rules` field (Tommy): the "+2 Drown" rider in the meta
                  // line already tells the story — no reminder text.
                  flavor: "A towering wave crashes over the target and drags it under." },
  // Reefclaw's ability (Tommy): "Crab Claw" — a free Water PHYSICAL attack,
  // power 50. A plain striker with no rider (same shape as Hot Talons /
  // Antler Crash / Ice Claws).
  crab_claw:    { id: "crab_claw",    name: "Crab Claw",    cat: "Physical", type: "water",    power: 50, cost: null,
                  flavor: "A mighty snap of the claw that cracks shell and stone alike." },
  // Vine Whip is a physical hit — the user lashes with its vine like a whip
  // (contact attack), so it is Physical, not a Special "shoots energy" move.
  vine_whip:    { id: "vine_whip",    name: "Vine Whip",    cat: "Physical", type: "grass",    power: 40, cost: null,
                  flavor: "Lashes the target with a supple vine, whip-crack fast." },
  // Sproutail's new move (Tommy): "Silk Shot" — a free Grass SPECIAL attack,
  // power 35, whose rider is the Tangle debuff: on a HIT it applies 1 Tangle
  // stack to the target (same web engine as Web Shot — each stack reduces the
  // target's Physical Attack by 1, stacks last the whole encounter).
  silk_shot:    { id: "silk_shot",    name: "Silk Shot",    cat: "Special",  type: "grass",    power: 35, cost: null,
                  web: 1,
                  // NO `rules` field (Tommy): the "+1 Tangle" rider in the meta
                  // line already tells the story — no reminder text.
                  flavor: "Spits a thread of fine silk that snags and weighs down the target." },
  // Carabark's new ability (Tommy): "Shell Smash" — a Grass PHYSICAL attack
  // that costs nothing, power 40, whose rider is the ARMOR buff: using it
  // gives the user 5 Armor stacks (hit or miss — like Heat, only a cancelled
  // ✕ never applies it). Each Armor stack reduces ALL damage that combatant
  // receives from ENEMY ATTACKS by 1 (flat, applied after resistance in
  // calcDamage). Status damage (poison, burn) is NOT reduced by Armor. Like
  // Heat, stacks stack indefinitely and last for the whole encounter (reset
  // per encounter, like poison/Heat).
  shell_smash:  { id: "shell_smash",  name: "Shell Smash",  cat: "Physical", type: "grass",    power: 40, cost: null,
                  armor: 5,
                  // NO `rules` field (Tommy): the "+5 Armor" rider in the meta
                  // line already tells the story — no reminder text.
                  flavor: "Crunches its own shell into a layer of hardened armor plates." },
  // `flavor` (Tommy): short flavor text shown under the Power/Cost line in
  // the combat attack popup's move box. Every move now has one.
  leaf_claw:    { id: "leaf_claw",    name: "Leaf Claw",    cat: "Physical", type: "grass",    power: 40, cost: null,
                  flavor: "Rakes the target with a razor-sharp leaf hardened like a claw." },
  // Twigecko's ability (Tommy): "Gecko Spit" — a Grass SPECIAL attack that
  // costs nothing, power 35, whose rider is the Corrode debuff: on a HIT it
  // applies 1 Corrode stack to the target. Each Corrode stack is a −1
  // penalty to BOTH defense stats (effectivePdef / effectiveSdef) — Chill's
  // defense mirror. Like Chill/Tangle, stacks never tick, last for the whole
  // encounter (reset per stage) and stack indefinitely. No `rules` field
  // (Tommy): the "· +1 Corrode" rider in the meta line already tells the
  // story.
  gecko_spit:   { id: "gecko_spit",   name: "Gecko Spit",   cat: "Special",  type: "grass",    power: 35, cost: null,
                  acid: 1,
                  flavor: "A glob of bitter sap that eats through scales and hide alike." },
  // Stagsprout's starting move (Tommy): "Antler Crash" — a free Grass PHYSICAL
  // attack, power 50. No rider.
  antler_crash: { id: "antler_crash", name: "Antler Crash", cat: "Physical", type: "grass",    power: 50, cost: null,
                  flavor: "Bulls straight in, leaf-burdened antlers slamming into the target." },
  mud_slap:     { id: "mud_slap",     name: "Mud Slap",     cat: "Physical", type: "earth",    power: 40, cost: null,
                  flavor: "A sloppy slap of thick mud that weighs the target down." },
  // Dusthog's ability (Tommy): "Dust Quills" — a free Earth SPECIAL attack,
  // power 45. A plain striker with no rider. It REPLACED Mud Slap as
  // Dusthog's startMove.
  dust_quills:  { id: "dust_quills",  name: "Dust Quills",  cat: "Special",  type: "earth",    power: 45, cost: null,
                  flavor: "Sends a burst of dust-hardened quills scattering into the target." },
  // Burrowbad's ability (Tommy): "Burrowing Claws" — a free Earth PHYSICAL
  // attack, power 50. A plain striker with no rider. It REPLACED the shared
  // Mud Slap as Burrowbad's startMove.
  burrowing_claws: { id: "burrowing_claws", name: "Burrowing Claws", cat: "Physical", type: "earth", power: 50, cost: null,
                  flavor: "Tunnel-hardened claws rake the target and dig deep into its hide." },
  spark:        { id: "spark",        name: "Spark",        cat: "Special",  type: "electric", power: 45, cost: null,
                  flavor: "A crackling spark that jolts the target with static." },
  // Joltpaw's new ability (Tommy): "Charge Up" — a free Electric SPECIAL
  // attack, power 30. Using it GAINS the user 1 Charge stack (hit OR miss —
  // like the self-buff moves, only a cancelled ✕ never applies it). THEN, if
  // the user carries 2 or more Charge stacks (the new one included), 2 are
  // SPENT for +35 extra damage on this attack's hit (flat, after the
  // resistance/armor pipeline, never below 0). Charge stacks reset to 0 for
  // every fresh encounter (nextEncounter) and stack indefinitely.
  charge_up:    { id: "charge_up",    name: "Charge Up",    cat: "Special",  type: "electric", power: 30, cost: null,
                  charge: 1, chargeSpend: 2, chargeBonus: 35,
                  flavor: "Static builds with every crackle — until it finally lets go." },
  // Cracklecone's ability (Tommy): "Charged Acorn" — a free Electric SPECIAL
  // attack, power 45. A plain striker with no rider. It REPLACED the shared
  // Spark as Cracklecone's startMove.
  charged_acorn: { id: "charged_acorn", name: "Charged Acorn", cat: "Special", type: "electric", power: 45, cost: null,
                  flavor: "Flinging a crackling acorn cone, it zaps the target with bottled static." },
  // Gallovolt's ability (Tommy): "Thunder Hoof" — a free Electric PHYSICAL
  // attack, power 50. A plain striker with no rider (same shape as Hot Talons
  // / Crab Claw / Ice Claws). It REPLACED the shared Spark as Gallovolt's
  // startMove. No `rules` field (Tommy): plain striker, nothing to remind about.
  thunder_hoof:  { id: "thunder_hoof",  name: "Thunder Hoof",  cat: "Physical", type: "electric", power: 50, cost: null,
                  flavor: "A thunderous hoof-stomp that cracks the ground with static." },
  // Stormwing's ability (Tommy): "Lightning Dive" — a free Electric PHYSICAL
  // attack, power 65, whose rider is the EXPOSED debuff on the USER: using
  // it gives the user 1 Exposed stack (hit OR miss — like Heat/Armor, only a
  // cancelled ✕ never applies it). Each Exposed stack is a −1 penalty to
  // BOTH defense stats (effectivePdef / effectiveSdef) — Corrode's shape —
  // but the stacks TICK: at the beginning of the monster's own turn it loses
  // 1 stack. Stacks stack indefinitely and reset per encounter, like the
  // other debuffs. No `rules` field (Tommy): the "· +1 Exposed" rider in the
  // meta line already tells the story.
  lightning_dive: { id: "lightning_dive", name: "Lightning Dive", cat: "Physical", type: "electric", power: 65, cost: null,
                  exposed: 1,
                  flavor: "Folds its wings and falls from the storm — a crackling electric plunge." },
  // Frostbun's starting ability (Tommy): a free Ice SPECIAL attack, power 40,
  // whose rider is a SELF BUFF — using it raises the user's Special Defense
  // (+4) until the beginning of its next turn. Like Puff Up the buff rides
  // the move itself, HIT or MISS (only a cancelled ✕ never applies it), and
  // is stored as a turn deadline read through isFrostVeil (effectiveSdef).
  icicle_field: { id: "icicle_field", name: "Icicle Field", cat: "Special",  type: "ice",      power: 40, cost: null,
                  // NO `rules` field (Tommy): the "Gain Icicle Field" state
                  // word and its tip already carry the text — no reminder.
                  // The state the move puts the user into (Tommy): the card's
                  // inline word is "Icicle Field" — its hover/tap tip describes
                  // the BUFF ("|"-separated tip lines, like the badge tips).
                  state:  { name: "Icicle Field", tip: "Icicle Field: +4 Special Defense until your next turn" },
                  flavor: "A ring of glittering icicles rises from the frost — hide behind them." },
  // Icewaddle's starting ability (Tommy): a free Ice special attack whose
  // rider is the Chill debuff — on a HIT it applies Chill stacks to the
  // target (a miss applies nothing, like poison/web). Each Chill stack is a
  // −1 penalty to BOTH attack stats (effectivePatk / effectiveSatk), like
  // Tangle stacks on patk. Stacks last for the whole encounter (reset per
  // stage, like poison/web) and stack indefinitely.
  frosty_flippers: { id: "frosty_flippers", name: "Frosty Flippers", cat: "Special", type: "ice", power: 30, cost: null,
                  chill: 1,
                  // NO `rules` field (Tommy): the Chill rider in the meta line
                  // ("Cost: Free · Power 30 · +1 Chill") already tells the
                  // story — the old rule line repeated it as a white word
                  // under the move box, an unwanted reminder in combat. Every
                  // ability follows this shape: no reminder/rules text.
                  flavor: "A slapping wave of frozen flippers that sinks its chill into the bones." },
  // Woolmane's starting ability (Tommy): the PHYSICAL mirror of Icicle Field
  // — a free Ice Physical attack whose rider is a SELF BUFF: using it raises
  // the user's Physical Defense (+4) until the beginning of its next turn.
  // Same deadline shape as the puff and the icicle field, read through
  // isRimed (effectivePdef), hit or miss (only a cancelled ✕ never applies).
  rime_charge:  { id: "rime_charge",  name: "Rime Charge",  cat: "Physical", type: "ice",      power: 40, cost: null,
                  // NO `rules` field (Tommy): the "Gain Rime Charge" state
                  // word and its tip already carry the text — no reminder.
                  // The state the move puts the user into (Tommy): the card's
                  // inline word is "Rime Charge" — its hover/tap tip describes
                  // the BUFF ("|"-separated tip lines, like the badge tips).
                  state:  { name: "Rime Charge", tip: "Rime Charge: +4 Physical Defense until your next turn" },
                  flavor: "Lowers its head and charges — frost crusts its shaggy coat into armor." },
  // Glaciemaw's starting ability (Tommy): a free Ice PHYSICAL attack, power 50.
  ice_claws:    { id: "ice_claws",    name: "Ice Claws",    cat: "Physical", type: "ice",      power: 50, cost: null,
                  flavor: "Rakes the target with frost-rimed claws that bite like ice." },
  poison_sting: { id: "poison_sting", name: "Poison Sting", cat: "Special",  type: "poison",   power: 40, cost: null,
                  flavor: "A venom-tipped jab that seeps toxicity into the wound." },
  // Puffsting's starting ability (Tommy): a Poison attack (power 35, costs 1
  // Poison energy) whose real bite is the puff — using it puffs the user up
  // (hit or miss): +2 Physical Defense and +2 Special Defense until the
  // beginning of its next turn. While the puff holds, every PHYSICAL attack
  // that hits it poisons its attacker with 10 stacks (a miss does not
  // trigger it).
  puff_up:      { id: "puff_up",      name: "Puff Up",      cat: "Special",  type: "poison",   power: 35, cost: { poison: 1 },
                  // NO `rules` field (Tommy): the "Gain Puffed Up" state word
                  // and its tip already carry the text — no reminder.
                  // The state the move puts the user into (Tommy): the card's
                  // inline word is "Puffed Up" — its hover/tap tip describes
                  // the BUFF ("|"-separated tip lines, like the badge tips).
                  state:  { name: "Puffed Up", tip: "Puffed Up: +2 Physical Defense and +2 Special Defense until your next turn.|Monsters that hit you with a 👊 Physical attack get 10 Poison" },
                  flavor: "Puffs up into a spiky balloon — touch it and it bites back." },
  // Miaskunk's starting ability (Tommy): a free Poison special attack whose
  // real bite is the debuff — on a HIT it applies `poison` stacks to the
  // target. Poison ticks at the START of the poisoned monster's turn: it
  // loses 1 HP per stack, reduced by its Poison Resistance (applyResist).
  // Stacks persist until the battle/encounter ends; poison CAN KO (Tommy).
  stinky_miasma: { id: "stinky_miasma", name: "Stinky Miasma", cat: "Special", type: "poison", power: 25, cost: null,
                  poison: 5,
                  // NO `rules` field (Tommy): the "+5 Poison" rider in the meta
                  // line already tells the story — no reminder text.
                  flavor: "A foul cloud of miasma that clings and seeps into the lungs." },
  // Gloomfang's starting ability (Tommy): a Poison PHYSICAL contact attack
  // that costs 1 Poison energy, power 30 — and whose bite carries a heavy
  // debuff: on a HIT it applies 10 Poison stacks to the target.
  viper_snap:    { id: "viper_snap",    name: "Viper Snap",    cat: "Physical", type: "poison",   power: 30, cost: { poison: 1 },
                  poison: 10,
                  // NO `rules` field (Tommy): the "+10 Poison" rider in the
                  // meta line already tells the story — no reminder text.
                  flavor: "A lightning-fast fang snap that injects a burning dose of venom." },
  // Websnap's starting ability (Tommy): a free Poison special attack whose
  // bite is the Tangle debuff — on a HIT it applies Tangle stacks to the target.
  // Tangle stacks LAST for the whole encounter (reset per stage, like poison)
  // and each stack reduces the target's Physical Attack (patk) by 1 — the
  // stat feeds the Physical hit roll (§5), so a tangled monster rolls its
  // physical attacks with the penalty. Stacks stack indefinitely.
  web_shot:     { id: "web_shot",     name: "Web Shot",     cat: "Special",  type: "poison",   power: 35, cost: null,
                  web: 1,
                  // NO `rules` field (Tommy): the "+1 Tangle" rider in the meta
                  // line already tells the story — no reminder text.
                  flavor: "A glob of sticky silk that snags the target and weighs down its limbs." },
  // Somnadrift's NEW ability (Tommy): "Mind Tendrils" — a free Psychic
  // PHYSICAL contact attack, power 30 (REPLACES Confuser Ray as its
  // starting move). Its rider is the Tendrils effect: on a HIT the target
  // gets −2 Special Attack AND the user gains +2 Special Attack — both
  // stored as ONE turn deadline (battle.tendrilsUntil + battle.tendrilsBy,
  // turnNumber + 2 at use): the effect holds through the opponent's next
  // turn AND the user's own next turn, and drops at the END of the user's
  // next turn (isTendrilled: turnNumber <= deadline — Tommy).
  mind_tendrils: { id: "mind_tendrils", name: "Mind Tendrils", cat: "Physical", type: "psychic", power: 30, cost: null,
                  tendrils: 2,
                  // NO `rules` field (Tommy): the "Tendrils" rider in the
                  // meta line already tells the story — no reminder text.
                  flavor: "Psychic tendrils lash the target's mind and siphon its focus." },
  // Mesmerplume's ability (Tommy): "Feather Dance" — a free Psychic SPECIAL
  // attack, power 25 (REPLACES Confuser Ray as Mesmerplume's starting move).
  // Its rider is the Daze debuff — on a HIT it applies +2 Daze stacks to the
  // target (same Daze engine as Hypnotic Gaze: −1 attack-roll modifier per
  // stack, 1 stack lost at the end of the dazed monster's turn, stacks reset
  // per encounter). No `rules` field (Tommy): the "+2 Daze" rider in the meta
  // line already tells the story.
  feather_dance: { id: "feather_dance", name: "Feather Dance", cat: "Special", type: "psychic", power: 25, cost: null,
                  daze: 2,
                  flavor: "A dazzling swirl of eye-fan feathers that leaves the target entranced." },
  confuser_ray: { id: "confuser_ray", name: "Confuser Ray", cat: "Special",  type: "psychic",  power: 45, cost: null,
                  flavor: "A strange ray that scrambles the target's senses." },
  // Hootwise's ability (Tommy): "Hypnotic Gaze" — a free Psychic SPECIAL
  // attack, power 35, whose rider is the Daze debuff: on a HIT it applies
  // 1 Daze stack to the target. A dazed monster rolls its ATTACKS with a
  // -1 modifier per stack (either category — a roll-time modifier read in
  // openHitRollPopup, the stats themselves are never changed) and loses
  // 1 stack at the END of its turn (dropped in doPlayerMove / runEnemyTurn).
  // Like the other debuffs the stacks reset per encounter (nextEncounter)
  // and stack indefinitely. No `rules` field (Tommy): the "+1 Daze" rider
  // in the meta line already tells the story.
  hypnotic_gaze: { id: "hypnotic_gaze", name: "Hypnotic Gaze", cat: "Special", type: "psychic", power: 35, cost: null,
                  daze: 1,
                  flavor: "A swirling, glittering stare that leaves the target swimming." },
  // Noctpurr's starting ability (Tommy): a free Psychic PHYSICAL contact
  // attack — a slap of shadowed paws. No rider, just the hit.
  night_paws:   { id: "night_paws",   name: "Night Paws",   cat: "Physical", type: "psychic",  power: 50, cost: null,
                  flavor: "Silent paws slip through the dark and strike from the shadows." },
  // Training Slime's exclusive basic attack — free, so it always acts
  // (COMBAT_MECHANICS.md §4). A normal power-based Physical move (base
  // power 10), rolled for like any other attack (§5); the dummy has no
  // resistances, so resistance never modifies it in practice. No elemental
  // type (Tommy): Physical is a category only — no elemental badge is shown.
  tackle:       { id: "tackle",       name: "Tackle",       cat: "Physical", type: null,       power: 10, cost: null,
                  flavor: "A full-body tackle. Sometimes the simplest hit is the best one." },
};

// ---- ELEMENTAL BOOSTER MOVES (Tommy): placeholder move set ----
//
// Three moves per elemental type, offered by the elemental Booster (1 of 3
// of the monster's own type). Deliberately SIMPLE placeholders — Tommy will
// rename and re-balance them later, so the shape matters more than the
// numbers:
//   MOVE 1 — Physical attack, power 50, costs 1 energy of its own type.
//   MOVE 2 — Special attack,  power 50, costs 1 energy of its own type.
//   MOVE 3 — SELF BUFF: +2 Physical Defense and +2 Special Defense to the
//            user, lasting until the end of combat; costs 1 energy of its
//            own type. A self buff is NOT an attack, so it never rolls the
//            dice (COMBAT_MECHANICS.md §5).
// MOVE 3 IS DATA ONLY for now (Tommy): the buff system does not exist yet,
// so clicking it in battle spends the energy and does nothing else. The
// `buff` field records the intended effect for when it is implemented —
// combat code must NOT read it yet.
// No move has type "physical": Physical is a category, not a type.
const BOOSTER_MOVES = {};
for (const [type, t] of Object.entries(TYPES)) {
  const label = t.name.toUpperCase(); // FIRE, WATER, GRASS, …
  BOOSTER_MOVES[`${type}_move_1`] = {
    id: `${type}_move_1`, name: `${label} MOVE 1`, cat: "Physical", type,
    power: 50, cost: { [type]: 1 },
    flavor: `A placeholder ${label} attack.`,
  };
  BOOSTER_MOVES[`${type}_move_2`] = {
    id: `${type}_move_2`, name: `${label} MOVE 2`, cat: "Special", type,
    power: 50, cost: { [type]: 1 },
    flavor: `A placeholder ${label} attack.`,
  };
  BOOSTER_MOVES[`${type}_move_3`] = {
    id: `${type}_move_3`, name: `${label} MOVE 3`, cat: null, type,
    power: 0, cost: { [type]: 1 },
    // The intended effect, NOT yet implemented (see the block above).
    buff: { pdef: 2, sdef: 2, until: "endOfCombat" },
    flavor: `A placeholder ${label} buff.`,
  };
}
Object.assign(MOVES, BOOSTER_MOVES);

// Energy helpers (COMBAT_MECHANICS.md §3): a combatant's energy pool is a
// {type: amount} map. Type levels drive generation — at battle start every
// monster has level 1 of its own type (typeLevels), so it gains exactly 1
// energy of that type at the beginning of each of its turns. Unspent energy
// accumulates across turns.
const energyTotal = (energy) => Object.values(energy || {}).reduce((a, b) => a + b, 0);
function canAfford(energy, cost) {
  if (!cost) return true; // free move
  return Object.entries(cost).every(([t, n]) => (energy?.[t] || 0) >= n);
}
function payCost(energy, cost) {
  if (!cost) return;
  for (const [t, n] of Object.entries(cost)) energy[t] = (energy[t] || 0) - n;
}
function gainTypeEnergy(energy, typeLevels) {
  // "A monster gains energy for each type it has, based on that type's level."
  for (const [t, lvl] of Object.entries(typeLevels || {})) {
    energy[t] = (energy[t] || 0) + lvl;
  }
}

// Resistance helpers. Every monster has the 8 elemental resistances PLUS a
// Physical Resistance: monsters are never Physical-typed, but they ALL use
// Physical-category attacks, so every monster needs a stat that reduces
// damage from them (COMBAT_MECHANICS.md §6). A Physical-category move is
// reduced by the defender's Physical Resistance; other moves use the
// resistance matching the move's type. R() builds the full 9-key map from
// overrides; 0% is the neutral baseline (MONSTERS.md design rule).
// "physical" is FIRST so the stats page lists Physical Resistance above Fire.
const RES_KEYS = ["physical", ...Object.keys(TYPES)];
const R = (o = {}) => Object.fromEntries(RES_KEYS.map((k) => [k, o[k] || 0]));

// Monster species (MONSTERS.md) — 11 in the prototype, spread over the 8
// game types. Full stat schema per COMBAT_MECHANICS.md §8: core stats, 8
// resistances, and the exploration stats (scouting / looting).
// Resilience (Tommy): a species' bulk stat. Each point grants 10 max HP
// (see baseStatsFor) — the species `base.hp` values used to be raw HP;
// they are now Resilience points instead. ROLLED_RESILIENCE spreads the
// roster around the average starting Resilience of ~10: bigger monsters
// carry more, smaller ones less.
const RESILIENCE_HP = 10;
const SPECIES = [
  // No monster has the Physical type — every Earth monster below is Earth.
  { id: "mudtusk",   name: "Mudtusk",   emoji: "🐗", type: "earth", startMove: "nasal_goo",
    base: { hp: 13, spd: 5,  patk: 13, pdef: 14, satk: 6,  sdef: 8 },
    // Birth rolls (Tommy): the same individual generation process as
    // Blazecrest — Resilience ±1 around the base, every resistance rolled
    // inside its own range (own type 50-75, Physical 0-25, counters -75--25,
    // secondaries ±25 around the species map, neutrals -10..10) — and
    // fertility / scouting / looting ranges (max 5).
    resRange: { resilience: [12, 14] },
    physicalResRange: [0, 25],
    resRollRanges: {
      earth: [50, 75], fire: [-75, -25], water: [-75, -25], electric: [-75, -25],
      grass: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [3, 4],
    // Wild foes roll too (Tommy) — the fixed map just gives the species'
    // characteristic read; it sits inside the ranges above.
    res: R({ earth: 60, fire: -50, water: -50, electric: -50, grass: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 3, looting: 4,
    desc: "A tusked rooter that bulldozes through mud and stone." },
  { id: "emberkit",  name: "Emberkit",  emoji: "🦊", type: "fire", startMove: "flaming_fur",
    base: { hp: 8, spd: 9,  patk: 7,  pdef: 6,  satk: 12, sdef: 7 },
    resRange: { resilience: [7, 9] },
    physicalResRange: [0, 25],
    resRollRanges: {
      fire: [50, 75], water: [-75, -25], grass: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-25, 0], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [3, 4], lootingRange: [3, 4],
    res: R({ fire: 60, water: -50, grass: 0, earth: 0, electric: 0, ice: -10, poison: 0, psychic: 0 }),
    scouting: 4, looting: 4,
    desc: "A lively fox kit with a warm tail." },
  { id: "blazecrest", name: "Blazecrest", emoji: "🐓", type: "fire", startMove: "hot_talons",
    base: { hp: 9, spd: 12, patk: 13, pdef: 5,  satk: 7,  sdef: 6 },
    // Resilience rebalance (Tommy): a freshly generated Blazecrest rolls its
    // Resilience as an explicit range — 9 (90 HP) or 10 (100 HP) — instead of
    // the generic ±statVariance multiplier. Other stats keep the normal roll.
    resRange: { resilience: [9, 10] },
    // Resistance ranges (Tommy): a freshly generated Blazecrest rolls EVERY
    // resistance as an integer inside its own range instead of the species'
    // fixed map value — Physical [0, 25] plus one range per elemental type
    // (see RES_ROLL_KEYS). Wild foes keep the species' fixed map, which is
    // chosen inside these same ranges.
    physicalResRange: [0, 25],
    resRollRanges: {
      fire: [50, 75], water: [-75, -25], grass: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-25, 0], poison: [-10, 10], psychic: [0, 25],
    },
    // Fertility / Scouting / Looting ranges (Tommy): the three exploration
    // traits roll inside an explicit per-species range instead of the
    // standard rolls (fertility 1-4; scouting/looting are species-fixed).
    // The individual's birth roll lands on the monster (m.fertility /
    // m.scouting / m.looting) and is read via effectiveScouting/
    // effectiveLooting — mutation bonuses add on top.
    fertRange: [2, 3], scoutingRange: [1, 2], lootingRange: [1, 3],
    // Wild foes take the species' fixed map (makeWild) — kept inside the
    // birth-roll ranges above so wild Blazecrests read the same as individuals.
    res: R({ fire: 60, water: -50, grass: 0, earth: 0, electric: 0, ice: -15, poison: 0, psychic: 15 }),
    scouting: 6, looting: 3,
    desc: "A proud rooster whose crow sets the embers aglow." },
  { id: "ribblet",   name: "Ribblet",   emoji: "🐸", type: "water", startMove: "magic_ribbit",
    base: { hp: 10, spd: 7,  patk: 9,  pdef: 9,  satk: 9,  sdef: 9 },
    resRange: { resilience: [9, 11] },
    physicalResRange: [0, 25],
    resRollRanges: {
      water: [50, 75], electric: [-75, -25], fire: [-10, 10], earth: [-10, 10],
      grass: [-25, 0], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [3, 4], lootingRange: [4, 5],
    res: R({ water: 60, electric: -50, fire: 0, earth: 0, grass: -10, ice: 0, poison: 0, psychic: 0 }),
    scouting: 4, looting: 5,
    desc: "A calm frog that splashes invaders." },
  { id: "sproutail", name: "Sproutail", emoji: "🐛", type: "grass", startMove: "silk_shot",
    base: { hp: 9, spd: 6,  patk: 8,  pdef: 10, satk: 10, sdef: 10 },
    resRange: { resilience: [8, 10] },
    physicalResRange: [0, 25],
    resRollRanges: {
      grass: [50, 75], fire: [-75, -25], water: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-10, 10], poison: [-25, 0], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ grass: 60, fire: -50, water: 0, earth: 0, electric: 0, ice: 0, poison: -10, psychic: 0 }),
    scouting: 5, looting: 5,
    desc: "A shy grub with a leafy tail." },
  { id: "stagsprout", name: "Stagsprout", emoji: "🦌", type: "grass", startMove: "antler_crash",
    base: { hp: 12, spd: 8,  patk: 12, pdef: 9,  satk: 6,  sdef: 7 },
    resRange: { resilience: [11, 13] },
    physicalResRange: [0, 25],
    resRollRanges: {
      grass: [50, 75], fire: [-75, -25], water: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-25, 0],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ grass: 60, fire: -50, water: 0, earth: 0, electric: 0, ice: 0, poison: 0, psychic: -10 }),
    scouting: 5, looting: 5,
    desc: "A young stag whose antlers burst into leaf each spring." },
  { id: "dusthog",   name: "Dusthog",   emoji: "🦔", type: "earth", startMove: "dust_quills",
    base: { hp: 11, spd: 6,  patk: 11, pdef: 12, satk: 6,  sdef: 8 },
    resRange: { resilience: [10, 12] },
    physicalResRange: [0, 25],
    resRollRanges: {
      earth: [50, 75], water: [-75, -25], grass: [-75, -25], fire: [-10, 10],
      electric: [-25, 0], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [4, 5],
    res: R({ earth: 60, water: -50, grass: -50, fire: 0, electric: -10, ice: 0, poison: 0, psychic: 0 }),
    scouting: 3, looting: 5,
    desc: "A sturdy little digger that thrives in tunnels." },
  { id: "burrowbad", name: "Burrowbad", emoji: "🦡", type: "earth", startMove: "burrowing_claws",
    base: { hp: 11, spd: 5,  patk: 12, pdef: 11, satk: 6,  sdef: 8 },
    resRange: { resilience: [10, 12] },
    physicalResRange: [0, 25],
    resRollRanges: {
      earth: [50, 75], water: [-75, -25], grass: [-75, -25], fire: [-10, 10],
      electric: [-25, 0], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [3, 4], lootingRange: [4, 5],
    res: R({ earth: 60, water: -50, grass: -50, fire: 0, electric: -10, ice: 0, poison: 0, psychic: 0 }),
    scouting: 4, looting: 5,
    desc: "A determined digger whose claws can sink into solid clay." },
  { id: "boulderhorn", name: "Boulderhorn", emoji: "🦏", type: "earth", startMove: "horn_attack",
    base: { hp: 14, spd: 4,  patk: 12, pdef: 13, satk: 5,  sdef: 7 },
    resRange: { resilience: [13, 15] },
    physicalResRange: [0, 25],
    resRollRanges: {
      earth: [50, 75], fire: [-75, -25], water: [-75, -25], electric: [-75, -25],
      grass: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [1, 2], lootingRange: [4, 5],
    res: R({ earth: 60, fire: -50, water: -50, electric: -50, grass: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 2, looting: 5,
    desc: "A walking boulder on legs that charges like a landslide." },
  { id: "joltpaw",   name: "Joltpaw",   emoji: "🐆", type: "electric", startMove: "charge_up",
    base: { hp: 8, spd: 13, patk: 9,  pdef: 6,  satk: 12, sdef: 6 },
    resRange: { resilience: [7, 9] },
    physicalResRange: [0, 25],
    resRollRanges: {
      electric: [50, 75], grass: [-75, -25], water: [-25, 0], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ electric: 60, grass: -50, water: -10, fire: 0, earth: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A spotted sprinter whose stripes snap with static." },
  { id: "gallovolt", name: "Gallovolt", emoji: "🐎", type: "electric", startMove: "thunder_hoof",
    base: { hp: 9, spd: 13, patk: 11, pdef: 7,  satk: 9,  sdef: 6 },
    resRange: { resilience: [8, 10] },
    physicalResRange: [0, 25],
    resRollRanges: {
      electric: [50, 75], grass: [-75, -25], water: [-25, 0], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-25, 0],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ electric: 60, grass: -50, water: -10, fire: 0, earth: 0, ice: 0, poison: 0, psychic: -10 }),
    scouting: 5, looting: 5,
    desc: "A galloping streak that outruns its own thunder." },
  { id: "stormwing", name: "Stormwing", emoji: "🦅", type: "electric", startMove: "lightning_dive",
    base: { hp: 7, spd: 12, patk: 8,  pdef: 6,  satk: 14, sdef: 7 },
    resRange: { resilience: [6, 8] },
    physicalResRange: [0, 25],
    resRollRanges: {
      electric: [50, 75], grass: [-75, -25], water: [-25, 0], fire: [-10, 10],
      earth: [-10, 10], ice: [-25, 0], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ electric: 60, grass: -50, water: -10, fire: 0, earth: 0, ice: -10, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A thunderbird that rides storm fronts from above." },
  { id: "cracklecone", name: "Cracklecone", emoji: "🐿️", type: "electric", startMove: "charged_acorn",
    base: { hp: 6, spd: 14, patk: 7,  pdef: 6,  satk: 14, sdef: 6 },
    resRange: { resilience: [5, 7] },
    physicalResRange: [0, 25],
    resRollRanges: {
      electric: [50, 75], grass: [-75, -25], water: [-25, 0], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ electric: 60, grass: -50, water: -10, fire: 0, earth: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A jittery squirrel flinging crackling acorn cones." },
  { id: "frostbun",  name: "Frostbun",  emoji: "🐇", type: "ice", startMove: "icicle_field",
    base: { hp: 9, spd: 8,  patk: 8,  pdef: 8,  satk: 12, sdef: 10 },
    resRange: { resilience: [8, 10] },
    physicalResRange: [0, 25],
    resRollRanges: {
      ice: [50, 75], fire: [-75, -25], grass: [-10, 10], water: [-10, 10],
      earth: [-10, 10], electric: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ ice: 60, fire: -50, grass: 0, water: 0, earth: 0, electric: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A cool-headed bunny that puffs freezing air." },
  { id: "icewaddle",  name: "Icewaddle",  emoji: "🐧", type: "ice", startMove: "frosty_flippers",
    base: { hp: 7, spd: 9,  patk: 7,  pdef: 7,  satk: 13, sdef: 9 },
    resRange: { resilience: [6, 8] },
    physicalResRange: [0, 25],
    resRollRanges: {
      ice: [50, 75], fire: [-75, -25], grass: [-10, 10], water: [-10, 10],
      earth: [-10, 10], electric: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ ice: 60, fire: -50, grass: 0, water: 0, earth: 0, electric: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 5,
    desc: "A waddling puffin-penguin that slips on thin ice." },
  { id: "glaciemaw",  name: "Glaciemaw",  emoji: "🐻\u200d❄️", type: "ice", startMove: "ice_claws",
    base: { hp: 13, spd: 4,  patk: 12, pdef: 13, satk: 6,  sdef: 8 },
    resRange: { resilience: [12, 14] },
    physicalResRange: [0, 25],
    resRollRanges: {
      ice: [50, 75], fire: [-75, -25], grass: [-10, 10], water: [-10, 10],
      earth: [-10, 10], electric: [-25, 0], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [4, 5],
    res: R({ ice: 60, fire: -50, grass: 0, water: 0, earth: 0, electric: -10, poison: 0, psychic: 0 }),
    scouting: 3, looting: 5,
    desc: "A glacier bear whose bite chills to the bone." },
  { id: "woolmane",   name: "Woolmane",   emoji: "🦬", type: "ice", startMove: "rime_charge",
    base: { hp: 11, spd: 6,  patk: 11, pdef: 11, satk: 7,  sdef: 9 },
    resRange: { resilience: [10, 12] },
    physicalResRange: [0, 25],
    resRollRanges: {
      ice: [50, 75], fire: [-75, -25], grass: [-10, 10], water: [-25, 0],
      earth: [-10, 10], electric: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [3, 4], lootingRange: [4, 5],
    res: R({ ice: 60, fire: -50, grass: 0, water: -10, earth: 0, electric: 0, poison: 0, psychic: 0 }),
    scouting: 4, looting: 5,
    desc: "A shaggy ox that charges through blizzards unbothered." },
  { id: "gloomfang",  name: "Gloomfang",  emoji: "🐍", type: "poison", startMove: "viper_snap",
    base: { hp: 8, spd: 9,  patk: 9,  pdef: 7,  satk: 12, sdef: 8 },
    resRange: { resilience: [7, 9] },
    physicalResRange: [0, 25],
    resRollRanges: {
      poison: [50, 75], grass: [-10, 10], water: [-10, 10], fire: [-10, 10],
      earth: [-10, 10], electric: [-10, 10], ice: [-10, 10], psychic: [-25, 0],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ poison: 60, grass: 0, water: 0, fire: 0, earth: 0, electric: 0, ice: 0, psychic: -10 }),
    scouting: 5, looting: 5,
    desc: "A sly serpent whose dripping fangs seep with venom." },
  { id: "websnap",    name: "Websnap",    emoji: "🕷️", type: "poison", startMove: "web_shot",
    base: { hp: 6, spd: 11, patk: 10, pdef: 6,  satk: 10, sdef: 6 },
    resRange: { resilience: [5, 7] },
    physicalResRange: [0, 25],
    resRollRanges: {
      poison: [50, 75], grass: [-10, 10], water: [-10, 10], fire: [-10, 10],
      earth: [-10, 10], electric: [-25, 0], ice: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ poison: 60, grass: 0, water: 0, fire: 0, earth: 0, electric: -10, ice: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A quick-webbing spider that strikes before you see it." },
  { id: "miaskunk",   name: "Miaskunk",   emoji: "🦨", type: "poison", startMove: "stinky_miasma",
    base: { hp: 11, spd: 5,  patk: 8,  pdef: 12, satk: 9,  sdef: 9 },
    resRange: { resilience: [10, 12] },
    physicalResRange: [0, 25],
    resRollRanges: {
      poison: [50, 75], fire: [-75, -25], grass: [-10, 10], water: [-10, 10],
      earth: [-10, 10], electric: [-10, 10], ice: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [4, 5],
    res: R({ poison: 60, fire: -50, grass: 0, water: 0, earth: 0, electric: 0, ice: 0, psychic: 0 }),
    scouting: 3, looting: 5,
    desc: "A shuffling stinker whose miasma clears the room." },
  { id: "puffsting",  name: "Puffsting",  emoji: "🐡", type: "poison", startMove: "puff_up",
    base: { hp: 9, spd: 6,  patk: 7,  pdef: 13, satk: 10, sdef: 10 },
    resRange: { resilience: [8, 10] },
    physicalResRange: [0, 25],
    resRollRanges: {
      poison: [50, 75], electric: [-75, -25], grass: [-10, 10], water: [-10, 10],
      fire: [-10, 10], earth: [-10, 10], ice: [-25, 0], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [3, 4], lootingRange: [4, 5],
    res: R({ poison: 60, electric: -50, grass: 0, water: 0, fire: 0, earth: 0, ice: -10, psychic: 0 }),
    scouting: 4, looting: 5,
    desc: "A grumpy pufferfish that puffs up and stings." },
  { id: "somnadrift", name: "Somnadrift",  emoji: "🪼", type: "psychic", startMove: "mind_tendrils",
    base: { hp: 6, spd: 8,  patk: 6,  pdef: 7,  satk: 15, sdef: 10 },
    resRange: { resilience: [5, 7] },
    physicalResRange: [0, 25],
    resRollRanges: {
      psychic: [50, 75], ice: [-25, 0], fire: [-10, 10], water: [-10, 10],
      grass: [-10, 10], earth: [-10, 10], electric: [-10, 10], poison: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ psychic: 60, ice: -10, fire: 0, water: 0, grass: 0, earth: 0, electric: 0, poison: 0 }),
    scouting: 5, looting: 5,
    desc: "A drifting jellyfish whose sting lingers in the mind." },
  { id: "hootwise",   name: "Hootwise",   emoji: "🦉", type: "psychic", startMove: "hypnotic_gaze",
    base: { hp: 8, spd: 9,  patk: 7,  pdef: 8,  satk: 14, sdef: 9 },
    resRange: { resilience: [7, 9] },
    physicalResRange: [0, 25],
    resRollRanges: {
      psychic: [50, 75], electric: [-25, 0], fire: [-10, 10], water: [-10, 10],
      grass: [-10, 10], earth: [-10, 10], ice: [-10, 10], poison: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ psychic: 60, electric: -10, fire: 0, water: 0, grass: 0, earth: 0, ice: 0, poison: 0 }),
    scouting: 5, looting: 5,
    desc: "A wise old owl that sees a turn before it happens." },
  { id: "mesmerplume", name: "Mesmerplume", emoji: "🦚", type: "psychic", startMove: "feather_dance",
    base: { hp: 8, spd: 10, patk: 9,  pdef: 8,  satk: 12, sdef: 8 },
    resRange: { resilience: [7, 9] },
    physicalResRange: [0, 25],
    resRollRanges: {
      psychic: [50, 75], fire: [-25, 0], water: [-10, 10], grass: [-10, 10],
      earth: [-10, 10], electric: [-10, 10], ice: [-10, 10], poison: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ psychic: 60, fire: -10, water: 0, grass: 0, earth: 0, electric: 0, ice: 0, poison: 0 }),
    scouting: 5, looting: 5,
    desc: "A showy peacock whose fan of eyes never stops staring." },
  { id: "noctpurr",   name: "Noctpurr",   emoji: "🐈\u200d⬛", type: "psychic", startMove: "night_paws",
    base: { hp: 7, spd: 12, patk: 10, pdef: 7,  satk: 11, sdef: 7 },
    resRange: { resilience: [6, 8] },
    physicalResRange: [0, 25],
    resRollRanges: {
      psychic: [50, 75], ice: [-25, 0], fire: [-10, 10], water: [-10, 10],
      grass: [-10, 10], earth: [-10, 10], electric: [-10, 10], poison: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [4, 5],
    res: R({ psychic: 60, ice: -10, fire: 0, water: 0, grass: 0, earth: 0, electric: 0, poison: 0 }),
    scouting: 5, looting: 5,
    desc: "A black cat that walks through walls at midnight." },
  // Former expedition foes, now collectible monsters — the wild foes on
  // quests are drawn from this same roster.
  { id: "carabark",   name: "Carabark",   emoji: "🪲", type: "grass", startMove: "shell_smash",
    base: { hp: 5, spd: 12, patk: 8,  pdef: 5,  satk: 9,  sdef: 6 },
    resRange: { resilience: [4, 6] },
    physicalResRange: [0, 25],
    resRollRanges: {
      grass: [50, 75], fire: [-75, -25], water: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-25, 0], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [2, 3],
    res: R({ grass: 60, fire: -50, water: 0, earth: 0, electric: 0, ice: -10, poison: 0, psychic: 0 }),
    scouting: 5, looting: 3,
    desc: "A shelled beetle that outpaces most predators." },
  { id: "spraysel",   name: "Spraysel",   emoji: "🦭", type: "water", startMove: "tail_splash",
    base: { hp: 12, spd: 4,  patk: 7,  pdef: 12, satk: 8,  sdef: 11 },
    resRange: { resilience: [11, 13] },
    physicalResRange: [0, 25],
    resRollRanges: {
      water: [50, 75], electric: [-75, -25], grass: [-75, -25], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [1, 2], lootingRange: [4, 5],
    res: R({ water: 60, electric: -50, grass: -50, fire: 0, earth: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 2, looting: 5,
    desc: "A soggy little seal that shrugs off most hits." },
  { id: "whalsplash", name: "Whalsplash", emoji: "🐋", type: "water", startMove: "gush",
    base: { hp: 14, spd: 3,  patk: 10, pdef: 12, satk: 9,  sdef: 10 },
    resRange: { resilience: [13, 15] },
    physicalResRange: [0, 25],
    resRollRanges: {
      water: [50, 75], electric: [-75, -25], grass: [-75, -25], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [1, 2], lootingRange: [4, 5],
    res: R({ water: 60, electric: -50, grass: -50, fire: 0, earth: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 2, looting: 5,
    desc: "A gentle giant that sings tides into the shallows." },
  { id: "pyronix",    name: "Pyronix",    emoji: "🐦\u200d🔥", type: "fire", startMove: "flaming_feathers",
    base: { hp: 7, spd: 13, patk: 8,  pdef: 6,  satk: 11, sdef: 7 },
    resRange: { resilience: [6, 8] },
    physicalResRange: [0, 25],
    resRollRanges: {
      fire: [50, 75], water: [-75, -25], grass: [-10, 10], earth: [-10, 10],
      electric: [-25, 0], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ fire: 60, water: -50, grass: 0, earth: 0, electric: -10, ice: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A reborn bird trailing embers in its wake." },
  { id: "twigecko",   name: "Twigecko",   emoji: "🦎", type: "grass", startMove: "gecko_spit",
    base: { hp: 12, spd: 6,  patk: 13, pdef: 11, satk: 6,  sdef: 7 },
    resRange: { resilience: [11, 13] },
    physicalResRange: [0, 25],
    resRollRanges: {
      grass: [50, 75], fire: [-75, -25], water: [-10, 10], earth: [-10, 10],
      electric: [-10, 10], ice: [-25, 0], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [4, 5],
    res: R({ grass: 60, fire: -50, water: 0, earth: 0, electric: 0, ice: -10, poison: 0, psychic: 0 }),
    scouting: 3, looting: 5,
    desc: "A twiggy gecko that swings from branch to branch." },
  { id: "reefclaw",   name: "Reefclaw",   emoji: "🦀", type: "water", startMove: "crab_claw",
    base: { hp: 12, spd: 5,  patk: 12, pdef: 13, satk: 7,  sdef: 9 },
    resRange: { resilience: [11, 13] },
    physicalResRange: [0, 25],
    resRollRanges: {
      water: [50, 75], electric: [-75, -25], grass: [-75, -25], fire: [-10, 10],
      earth: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [2, 3], lootingRange: [4, 5],
    res: R({ water: 60, electric: -50, grass: -50, fire: 0, earth: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 3, looting: 5,
    desc: "An armored tide-cracker with a snapping claw." },
  { id: "flaremingo", name: "Flaremingo", emoji: "🦩", type: "fire", startMove: "fiery_peck",
    base: { hp: 9, spd: 11, patk: 12, pdef: 7,  satk: 8,  sdef: 6 },
    resRange: { resilience: [8, 10] },
    physicalResRange: [0, 25],
    resRollRanges: {
      fire: [50, 75], water: [-75, -25], grass: [-10, 10], earth: [-25, 0],
      electric: [-10, 10], ice: [-10, 10], poison: [-10, 10], psychic: [-10, 10],
    },
    fertRange: [1, 4], scoutingRange: [4, 5], lootingRange: [3, 4],
    res: R({ fire: 60, water: -50, grass: 0, earth: -10, electric: 0, ice: 0, poison: 0, psychic: 0 }),
    scouting: 5, looting: 4,
    desc: "A graceful wader with a flame-lit plumage." },
];

// ---- LOOTING (Tommy): DNA, the main currency, is scavenged AFTER a won
// battle. The victory popup's "Begin Looting" button opens the looting phase
// for the defeated monster: a base DNA reward the player ALWAYS gets, plus a
// bonus check — the PLAYER'S monster rolls 2d6 and adds it to its LOOTING
// stat. The defeated monster's own Looting skill plays no role here.
// Per-stage loot data lives on the stage definition. Tiers are checked
// top-down: the highest threshold the total reaches wins.
const LOOT_TUTORIAL_SLIME = {
  base: 3,               // guaranteed DNA reward — the player always gets at least this
  bonus: [               // checked top-down against (2d6 + the player monster's Looting)
    { at: 12, dna: 2 },  // 12 or higher → +2 bonus DNA (total 5)
    { at: 10, dna: 1 },  // 10 or higher → +1 bonus DNA (total 4)
  ],
};

// The stage-2 Training Piñata pays better: 5 base DNA plus a single bonus
// threshold — hit 12+ on the loot roll and an extra +3 DNA lands on top.
const LOOT_TRAINING_PINATA = {
  base: 5,
  bonus: [
    { at: 12, dna: 3 },  // 12 or higher → +3 bonus DNA (total 8)
  ],
};

// Quest tab: dungeons (aka adventures). The player switches between them,
// unlocking more as the game progresses. A dungeon is a fixed path of
// stages; the last stage is always a wild boss. Only the first dungeon is
// open at the start — the rest are locked placeholders shown on the map.
const DUNGEONS = [
  {
    // The starter/tutorial run — Professor Herb's own lab.
    id: "tutorial", name: "Professor Herb’s Home Grown Lab", emoji: "🧪",
    difficulty: 1.25,      // stat scale for wild monsters vs. player monsters
    desc: "A gentle trail to learn the ropes.",
    // 5 stages: a training dummy first, then wild encounters ramping up,
    // then a boss finale.
    stages: [
      // Stages 1 and 2 are the tutorial dummies with loot phases (Tommy):
      // the Training Slime pays 3 base DNA and the Training Piñata 5 base
      // DNA, each with a bonus dice check. The other stages skip looting
      // for now.
      // Every stage carries the Mutation Lab (`mutations: true` — Tommy):
      // after the win (and looting, when the stage has a loot table) the
      // DNA shop opens before the next battle begins.
      // Stage 1 also carries the scripted elemental booster (Tommy): the
      // FIRST mutation shop visit (right after the Training Slime) always
      // shows "<Type> Booster" as its first card — the 2 remaining slots
      // stay random (shop total is still 3 cards).
      { name: "Practice Ring", dummy: true, loot: LOOT_TUTORIAL_SLIME, mutations: true, booster: true },
      // Stage 2 is a second custom dummy (Tommy): the Training Piñata —
      // Training Slime stats but 30 HP and 0 Speed, no wild species.
      // Stage 2 also carries the scripted ELEMENTAL MUTATION (Tommy): its
      // mutation shop (right after the looting roll) always shows
      // "Elemental Mutation" as its FIRST card (rainbow text, 5 DNA) — the
      // 2 remaining random slots stay HIDDEN until it is bought (same gate
      // shape as stage 1's booster visit).
      { name: "Murky Pond",  dummy: true, pinata: true, loot: LOOT_TRAINING_PINATA, mutations: true, elemental: true },
      { name: "Smoky Cave",  speciesId: "pyronix",    level: 3, mutations: true },
      { name: "Thorn Thicket", speciesId: "twigecko",  level: 4, mutations: true },
      { name: "Ember Den",   speciesId: "blazecrest", level: 6, boss: true, mutations: true },
    ],
  },
  // Future dungeons — unlock conditions TBD. For now the launch roster is
  // just the Tutorial Dungeon; add new locked placeholders here as needed.
];

const dungeonById = (id) => DUNGEONS.find((d) => d.id === id);
const isDungeonUnlocked = (d) => !d.locked && !!d.stages.length;

// (Battle gold rewards were removed entirely at Tommy's request: defeating
// enemies, clearing stages and clearing a dungeon all pay NOTHING. Gone with
// them: stageGoldReward(), DUNGEON_CLEAR_BONUS and battle.goldEarned. Gold
// now comes only from releasing monsters — see the release buttons.)

// The tutorial's stage-1 Training Slime — not a wild species, just a
// punching bag: 20 HP (Tommy: lowered from 100 to make testing faster),
// low stats, and a free basic attack (its own 10-power Tackle) so the
// player can learn the combat flow safely.
// Speed -10 (Tommy): the dummy always loses the initiative roll, so the
// player goes first in that fight.
const TRAINING_DUMMY = {
  name: "Training Slime", emoji: "🫠",
  maxHp: 20, spd: -10, patk: 3, pdef: 3, satk: 0, sdef: 3,
  moveId: "tackle",
  energyTutorial: true, // only the Slime gets Professor Herb's energy lesson
};

// The stage-2 Training Piñata (Tommy): a second custom dummy — not a wild
// species, just a punching bag like the Training Slime. Like the Slime but
// Speed 0, 30 HP (Tommy: lowered from 120 to make testing faster), and a
// defensive buff: 4 Physical Attack, 4 Physical
// Defense and 4 Special Defense (the Speed difference is cosmetic: with
// 0 Speed it still loses nearly every initiative roll to a real monster).
const TRAINING_PINATA = {
  name: "Training Piñata", emoji: "🪅",
  maxHp: 30, spd: 0, patk: 4, pdef: 4, satk: 0, sdef: 4,
  moveId: "tackle",
};

// A fresh encounter list for a run: one wild monster per dungeon stage,
// drawn from SPECIES. Stages are pre-authored for the tutorial; future
// dungeons can fall back to random rolls if `stages` is empty.
function rollDungeon(dungeon) {
  if (dungeon.stages.length) return dungeon.stages.map((s) => ({ ...s }));
  const n = 5;
  return Array.from({ length: n }, (_, i) => ({
    name: `Stage ${i + 1}`,
    speciesId: pick(SPECIES).id,
    level: Math.max(1, 1 + Math.round(i * dungeon.difficulty)),
    boss: false,
  })).concat([{ name: "Boss", speciesId: pick(SPECIES).id,
    level: 5 + Math.round(dungeon.difficulty * 2), boss: true }]);
}

// ---- MUTATION SHOP (Tommy): the DNA shop phase between battles ----
//
// After the looting phase of a WON stage, and BEFORE the next battle, the
// Mutation Lab opens: 3 random DISTINCT mutations are offered from the pool
// (re-rolled every visit). Buying one spends DNA from the player's balance
// and applies the mutation to their monster PERMANENTLY — it is stored on
// the monster (m.mutations) and every place a stat is read (battle, monster
// cards, breeding snapshots, loot rolls) adds the mutation bonus on top of
// the base stats. Each offer can be bought only ONCE per visit — buying it
// removes it from the shop, leaving the remaining offers. The player can
// buy several different mutations in one visit or skip entirely (DNA is
// never forced to be spent).
// No per-mutation emojis (Tommy): the pool will grow a lot, and there are
// not enough icons to go around — every mutation is presented as a lime
// (.mut-tag) pill instead, the same tag shape as the elemental type badges.
const MUTATIONS = [
  { id: "muscle",    name: "Muscle Fibers",     desc: "+1 Physical Attack",      cost: 1, apply: { patk: 1 } },
  { id: "hide",      name: "Tough Hide",        desc: "+1 Physical Defense",      cost: 1, apply: { pdef: 1 } },
  { id: "glands",    name: "Big Glands",        desc: "+1 Special Attack",        cost: 1, apply: { satk: 1 } },
  { id: "mucus",     name: "Thick Mucus",       desc: "+1 Special Defense",       cost: 1, apply: { sdef: 1 } },
  { id: "twitch",    name: "Fast Twitch Fibers", desc: "+2 Speed",                 cost: 2, apply: { spd: 2 } },
  { id: "density",   name: "Dense Cell Mass",   desc: "+12 Max HP",               cost: 2, apply: { maxHp: 12, heal: 12 } },
  { id: "claws",     name: "Sharpened Claws",   desc: "+2 Physical Attack",       cost: 3, apply: { patk: 2 } },
  { id: "plates",    name: "Plated Cells",      desc: "+2 Physical Defense",       cost: 3, apply: { pdef: 2 } },
  { id: "scent",     name: "Scent Glands",      desc: "+2 Looting",               cost: 2, apply: { looting: 2 } },
  { id: "eyes",      name: "Alert Eyes",        desc: "+2 Scouting",               cost: 2, apply: { scouting: 2 } },
];
const mutById = (id) => MUTATIONS.find((x) => x.id === id);

// The scripted elemental booster's price (Tommy): 3 DNA — it is a shop item
// like the mutations, not a free reward.
const BOOSTER_COST = 3;

// The scripted elemental mutation's price (Tommy): 5 DNA — the stage-2
// Training Piñata shop's "Elemental Mutation" card. Buys +1 level of a new
// elemental type (see openElementalChooser).
const ELEMENTAL_MUTATION_COST = 5;

// A monster's move-set cap (Tommy): 6 moves maximum. The booster teaches one
// move at a time, so a monster at the cap cannot learn anything more (its
// booster card is disabled).
const MAX_MOVES = 6;
const moveCapReached = (monsterId) => {
  const m = state.monsters.find((x) => x.id === monsterId);
  return !!m && (m.moves || []).length >= MAX_MOVES;
};

// The mutation bonus stats a monster carries: sums of every bought
// mutation's apply map ("heal" is one-shot on purchase, not a stat).
function mutationBonus(m) {
  const acc = { patk: 0, pdef: 0, satk: 0, sdef: 0, spd: 0, maxHp: 0, resilience: 0, looting: 0, scouting: 0 };
  // Resilience carries the flat-HP mutations as resilience points (Tommy):
  // a mutation's `maxHp` bonus is folded into `resilience` (RESILIENCE_HP
  // each) so the breakdown tip, the live bake and inheritance all agree.
  for (const id of (m && m.mutations) || []) {
    const def = mutById(id);
    if (!def) continue;
    for (const [k, v] of Object.entries(def.apply)) {
      if (k === "maxHp") { acc.maxHp += v; continue; }
      if (k in acc) acc[k] += v;
    }
  }
  acc.resilience = mutHpToResilience(acc.maxHp);
  return acc;
}
// Convenience: the mutation-baked Looting/Scouting bonuses (the species
// traits themselves stay variance-free; only the bought mutations stack).
const bonusLooting = (m) => mutationBonus(m).looting;
const bonusScouting = (m) => mutationBonus(m).scouting;

// Stat-breakdown tip data (Tommy): hovering/tapping a stat line in the
// detail popup shows how the sum is built, one entry per line:
//   Base: 7
//   Thick Mucus +1
//   Total: 8
// (Tommy: the base stat is its own line, each mutation is its own line —
// no more single run-on line.) Each line is a .brk-line span: every line
// is WHITE except the Total line, which stays lime (.brk-total) — see the
// showMutationTip build. Returns null when the monster carries no mutation
// touching that stat key (the plain number stands on its own). `base` is
// the mutation-free stat line; `total` is what the popup displays
// (base + bonuses).
function statBreakdownHtml(m, key, base, total, parts) {
  const ids = (m && m.mutations) || [];
  if (!ids.length) return null;
  if (parts == null) {
    parts = [];
    for (const id of ids) {
      const def = mutById(id);
      if (!def || !def.apply[key]) continue;
      parts.push(`${def.name} +${def.apply[key]}`);
    }
  }
  if (!parts.length) return null;
  const lines = [`Base: ${base}`, ...parts, `Total: ${total}`];
  return `<span class="stat-brk" data-stat-breakdown="${escapeAttr(lines.join("\n"))}">${total}</span>`;
}

// The FULL combat breakdown for one attack-stat line in the battle stat
// popup (Tommy): the SAME tip shape as the mutation sums (statBreakdownHtml),
// listing the mutations AND every combat modifier the line carries —
//   Base: 10
//   Muscle Fibers +1
//   Tangle −2
//   Total: 9
// `mods` is the ordered list of combat-modifier lines for THIS stat, e.g.
//   [{ name: "Tangle", delta: -2 }, { name: "Heat", delta: 1 }]
// — an empty list gives the mutation-only sum. `live` mirrors
// monsterStatBreakdown: live=true (mid-run champion) takes the base from the
// species variance line; otherwise m[statKey] IS the base. The total is the
// live stat the popup displays (base + mutations + every mod).
function combatBreakdownHtml(m, species, statKey, mods, live) {
  const mb = mutationBonus(m);
  const base = species && m.variance && live ? baseStatsFor(species, m.variance)[statKey]
    : (m[statKey] || 0);
  const parts = [];
  for (const id of (m && m.mutations) || []) {
    const def = mutById(id);
    if (!def || !def.apply[statKey]) continue;
    parts.push(`${def.name} +${def.apply[statKey]}`);
  }
  const delta = (mods || []).reduce((s, mo) => s + mo.delta, 0);
  const total = Math.max(0, base + (mb[statKey] || 0) + delta);
  const lines = [`Base: ${base}`, ...parts,
    ...(mods || []).map((mo) => `${mo.name} ${mo.delta >= 0 ? "+" : "−"}${Math.abs(mo.delta)}`),
    `Total: ${total}`];
  return `<span class="stat-brk" data-stat-breakdown="${escapeAttr(lines.join("\n"))}">${total}</span>`;
}

// Builds the whole `breakdown` map for one monster (used by the ranch modal
// and the battle popup). `live` tells where the stats come from:
//  - live=false (roster monster): mon.patk etc. are the TRUE BASE line, the
//    total is base + the mutation bonus;
//  - live=true (champion mid-run): mon.patk etc. already carry the baked
//    bonuses, so the base is the species variance line when available.
// Every stat a bought mutation touches gets a tip; untouched stats stay plain.
function monsterStatBreakdown(m, species, live) {
  const out = {};
  if (!m || !m.mutations || !m.mutations.length) return out;
  const mb = mutationBonus(m);
  const base = species && m.variance ? baseStatsFor(species, m.variance) : null;
  for (const k of STAT_KEYS) {
    let b, total;
    if (live) {
      total = m[k];
      b = base ? base[k] : total - (mb[k] || 0);
    } else {
      b = base ? base[k] : m[k];
      total = b + (mb[k] || 0);
    }
    if (k === "resilience") {
      // Resilience (Tommy): the base line is the species Resilience, each
      // flat-HP mutation adds its own line, and the total is the max HP it
      // grants (Resilience × 10).
      const bRes = mb.resilience ? Math.max(0, b - mb.resilience) : b;
      // Each flat-HP mutation gets its own line: the HP it grants, shown
      // as resilience points.
      const resParts = [];
      for (const id of m.mutations || []) {
        const def = mutById(id);
        if (def && def.apply.maxHp) {
          resParts.push(`${def.name} +${mutHpToResilience(def.apply.maxHp)}`);
        }
      }
      const html = statBreakdownHtml(m, "resilience", bRes,
        `${bRes + (mb.resilience || 0)} (${total * RESILIENCE_HP} HP)`, resParts);
      if (html) out.resilience = html;
      continue;
    }
    const html = statBreakdownHtml(m, k, b, total);
    if (html) out[k] = html;
  }
  if (species) {
    // The base line is the individual's birth roll when the species rolls
    // one (ranged species — m.scouting / m.looting), else the species trait.
    const sBase = effectiveScouting(species, m);
    const lBase = effectiveLooting(species, m);
    const sHtml = statBreakdownHtml(m, "scouting", sBase, sBase + mb.scouting);
    const lHtml = statBreakdownHtml(m, "looting", lBase, lBase + mb.looting);
    if (sHtml) out.scouting = sHtml;
    if (lHtml) out.looting = lHtml;
  }
  return out;
}

// Attribute-string escaping for the data-* tip payloads (mutation names are
// developer-controlled, but the payload rides in an HTML attribute). Newlines
// become &#10; — a literal newline inside an attribute would be normalized
// to a space by the HTML parser and collapse the stacked tip lines.
const escapeAttr = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/\n/g, "&#10;");
// The inverse of escapeAttr for the escaped *_TIP_TEXT constants — the
// inline Poison word in a tip line needs the RAW payload for its own
// data-poison-tip attribute (Tommy).
const unescapeAttr = (s) => String(s)
  .replace(/&#10;/g, "\n").replace(/&gt;/g, ">").replace(/&lt;/g, "<")
  .replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// The mutation tags shown in the monster detail popups — a purchased
// mutation is permanent, so the popup lists what the monster carries.
// Each mutation is a lime .mut-tag pill (same tag shape as the elemental
// type badges, one shared color) — no per-mutation icons, and no "Mutations:"
// label either (Tommy): the lime tags alone communicate what they are.
// Every tag is a reminder (Tommy): hovering or tapping/clicking one shows
// what that mutation gave the monster (its desc, e.g. "+1 Physical Attack")
// via showMutationTip() — the title attribute covers desktop hover natively,
// the click/tap path covers touch devices. Wired via event delegation in
// init() — the popups are rebuilt on every open, so the markup carries only
// the data.
// The SAME tip mechanism also serves the stat-breakdown values (.stat-brk,
// Tommy): hovering/tapping a stat total in the detail popup shows how the
// sum is built — one line per entry (base, each mutation, total) — see
// statBreakdownHtml.
function mutationsLineHtml(m) {
  const ids = (m && m.mutations) || [];
  if (!ids.length) return "";
  const parts = ids.map((id) => {
    const d = mutById(id);
    return d ? `<span class="mut-tag" title="${d.name}: ${d.desc}" data-mut-desc="${d.desc}">${d.name}</span>` : null;
  }).filter(Boolean);
  return parts.length ? `<div class="mut-line">${parts.join(" ")}</div>` : "";
}

// ---- MUTATION TAG REMINDER (Tommy) ----
// Hover (desktop) or click/tap (mobile) a .mut-tag pill in any stat popup
// and a small lime-bordered tip appears under it, reminding the player what
// the mutation gave the monster (the mutation's desc). One shared tip
// element (#mut-tip, appended to <body>) so it floats above the modal;
// auto-dismisses after a few seconds, hides on any other tap, and is
// removed with the popup (closeModal).
function showMutationTip(tag) {
  // A nested tip (Tommy): a tip opened FROM INSIDE another tip (the inline
  // Poison word in the Puffed Up tip) gets its OWN floating #mut-tip2 box
  // instead of replacing the outer tip's content — the outer window stays
  // open while the definition is read, and the definition is placed under
  // its word like any tip. #mut-tip2 sits above #mut-tip (same stacking
  // layer, later in the DOM).
  const parent = tag.closest && tag.closest("#mut-tip");
  // Three tip payloads share this element: a mutation tag's desc
  // ("Muscle Fibers — +1 Physical Attack", one lime line), a
  // stat-breakdown value's precomputed sum (newline-separated: base line,
  // one line per mutation, total line), and the combat poison badge's
  // detail (Tommy — newline-separated: effect lines + current stacks). The
  // breakdown and poison lines are WHITE (.brk-line); the breakdown's Total
  // line alone stays lime (.brk-total) — the poison tip has no lime line.
  const breakdown = tag.dataset.statBreakdown;
  const poison = tag.dataset.poisonTip;
  const desc = tag.dataset.mutDesc;
  const resTip = tag.dataset.resTip;
  if (!breakdown && !poison && !desc && !resTip) return;
  let tip = document.getElementById(parent ? "mut-tip2" : "mut-tip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = parent ? "mut-tip2" : "mut-tip";
    document.body.appendChild(tip);
  }
  tip.textContent = ""; // clear any previous tip content
  if (breakdown) {
    breakdown.split("\n").forEach((line, i, arr) => {
      const s = document.createElement("span");
      s.className = i === arr.length - 1 ? "brk-line brk-total" : "brk-line";
      s.textContent = line;
      tip.appendChild(s);
    });
  } else if (poison) {
    // One .brk-line span per line (white) — same stacked layout as the
    // stat breakdown, but no lime Total line. Lines ride in the attribute
    // as "|"-separated segments.
    // Inline category tags (Tommy): a "👊 Physical" or "✨ Special" token in
    // a tip line renders as the same pill the move labels use (catBadgeHtml —
    // .type-badge.cat-physical/.cat-special), so e.g. the Puffed Up tip can
    // name the attack category visually instead of spelling it out.
    // Inline word definitions (Tommy): the word "Poison" in a tip line is
    // itself INTERACTIVE — hover (desktop) / tap (mobile) shows the Poison
    // debuff's definition via the shared #mut-tip mechanism (the same
    // payload the ☠️ Poison riders carry). Replacing the tip's content is
    // safe for the definition too: it carries no further tokens, so the
    // line it replaces renders identically.
    poison.split("|").forEach((line) => {
      const s = document.createElement("span");
      s.className = "brk-line";
      let last = 0;
      const re = /(👊\s*Physical|✨\s*Special|Poison)/g;
      let m;
      while ((m = re.exec(line))) {
        s.appendChild(document.createTextNode(line.slice(last, m.index)));
        if (m[1] === "Poison") {
          const word = document.createElement("span");
          word.className = "mv-rider tip-poison-word";
          word.dataset.poisonTip = unescapeAttr(POISON_TIP_TEXT);
          word.textContent = m[1];
          s.appendChild(word);
        } else {
          const pill = document.createElement("span");
          pill.className = `type-badge ${CAT_BADGE[m[1].includes("Physical") ? "Physical" : "Special"].cls}`;
          pill.textContent = m[1];
          s.appendChild(pill);
        }
        last = re.lastIndex;
      }
      s.appendChild(document.createTextNode(line.slice(last)));
      tip.appendChild(s);
    });
  } else if (resTip) {
    // The Resilience genetic tip (Tommy): TWO stacked lines —
    //   "Genetic Variation: 9-10" — the RANGE ends are colour-coded:
    //   the low end red, the high end green, the dash white
    //   "Blazecrest's Genetic: 10" — with the ROLLED NUMBER itself
    //   colour-coded by how it compares to the range midpoint: ABOVE
    //   AVERAGE green, AVERAGE gold, BELOW AVERAGE red (no verdict word —
    //   the colour alone tells the story). Built with DOM nodes
    //   (textContent, never innerHTML) so monster names can't inject markup.
    const lines = resTip.split("\n");
    // Line 1 carries the range as "<min>-<max>" after its final space —
    // split it into low (red) / dash (white) / high (green) spans.
    // Helper: append a purple .res-label span (the "Genetic Variation:" /
    // "<Monster>'s Genetic:" lead-ins — Tommy) plus the rest of the text.
    const labelSpan = (text) => {
      const l = document.createElement("span");
      l.className = "res-label";
      l.textContent = text;
      return l;
    };
    // Resistance ranges (Tommy): the range may carry a "%" suffix and BOTH
    // ends may be negative ("-75 - -25%", "-25 - 0%") — so the low end is
    // captured WITH its own sign, the dash between the ends is matched as a
    // spaced " - " (Tommy), and the "%" rides along as plain text. The lead-in
    // is matched explicitly (a greedy prefix would eat the low end's sign and
    // mis-split "-75 - -25%").
    const rangeM = /^(Genetic Variation:|Genetic) (-?\d+) - (-?\d+)(%?)$/.exec(lines[0]);
    lines.forEach((line, i) => {
      const s = document.createElement("span");
      s.className = "brk-line";
      if (i === 0 && rangeM) {
        // rangeM[1] is the purple lead-in ("Genetic Variation:" / "Genetic") —
        // the space after it stays white so the line reads "Genetic Variation: 9 - 10".
        s.appendChild(labelSpan(rangeM[1]));
        s.appendChild(document.createTextNode(" "));
        // rangeM[2] is the LOW end, sign included — red.
        const low = document.createElement("span");
        low.className = "res-num res-below";
        low.textContent = rangeM[2];
        s.appendChild(low);
        // The dash between the ends wears its spaces (Tommy): "9 - 10".
        s.appendChild(document.createTextNode(" - "));
        // rangeM[3] is the HIGH end, sign included — green.
        const high = document.createElement("span");
        high.className = "res-num res-above";
        high.textContent = rangeM[3];
        s.appendChild(high);
        // rangeM[4]: the "%" suffix (resistance ranges) — plain white text.
        if (rangeM[4]) s.appendChild(document.createTextNode(rangeM[4]));
      } else if (i === 0) {
        // A fixed-trait variation line (Tommy — resistances): "Genetic
        // Variation: —". The purple lead-in covers the colon too; the em dash
        // stays white text.
        const lead = /^(Genetic Variation:)(.*)$/.exec(line);
        if (lead) {
          s.appendChild(labelSpan(lead[1]));
          s.appendChild(document.createTextNode(lead[2]));
        } else {
          s.textContent = line;
        }
      } else {
        // Line 2: "<Monster name>'s Genetic: <rolled>" — the MONSTER NAME
        // STAYS WHITE (Tommy): only the "'s Genetic:" part is the purple
        // label. Split at the "'s Genetic:" token itself — the name AND its
        // apostrophe-s stay white; the rolled number gets the verdict colour.
        const GEN = "'s Genetic: ";
        const g = line.indexOf(GEN);
        if (g >= 0) {
          // Roster/combat line: "<Monster name>'s Genetic: <rolled>" — the
          // NAME (with its apostrophe-s) STAYS WHITE (Tommy); only the
          // "'s Genetic:" token is the purple label; the rolled number gets
          // the verdict colour after a white space.
          const namePart = line.slice(0, g);
          const rest = line.slice(g + GEN.length);
          // The rolled number may carry a leading sign ("+12%" — Physical
          // Resistance): the sign stays plain, the DIGITS get the colour.
          const numM = /^([+-]?)(\d+)(.*)$/.exec(rest);
          s.appendChild(document.createTextNode(namePart));
          s.appendChild(labelSpan(GEN.trimEnd()));
          s.appendChild(document.createTextNode(" "));
          const verdictCls = tag.dataset.resVerdict;
          if (numM && verdictCls && VERDICT_CLASSES.includes(verdictCls)) {
            if (numM[1]) s.appendChild(document.createTextNode(numM[1]));
            const num = document.createElement("span");
            num.className = `res-num res-${verdictCls}`;
            num.textContent = numM[2];
            s.appendChild(num);
            s.appendChild(document.createTextNode(numM[3]));
          } else {
            s.appendChild(document.createTextNode(rest));
          }
        } else {
          // No monster name (compendium: "Genetic: —") — plain white line.
          s.textContent = line;
        }
      }
      tip.appendChild(s);
    });
  } else {
    tip.textContent = `${tag.textContent.trim()} — ${desc}`;
  }
  // The poison tip's frame wears the poison colour; every other payload
  // keeps the default lime frame.
  tip.classList.toggle("poison-tip", !!poison);
  tip.classList.add("show");
  // Place it right under the tag, clamped to the viewport width.
  const r = tag.getBoundingClientRect();
  tip.style.left = "0px";
  tip.style.top = "0px";
  const tw = tip.offsetWidth;
  const x = clamp(r.left + r.width / 2 - tw / 2, 8, window.innerWidth - tw - 8);
  // #mut-tip is position:fixed, so rect coords are used as-is; place it
  // below the tag, or above it when it would fall off the screen.
  const y = (r.bottom + 8 + tip.offsetHeight > window.innerHeight)
    ? Math.max(8, r.top - tip.offsetHeight - 8)
    : r.bottom + 8;
  tip.style.left = `${Math.round(x)}px`;
  tip.style.top = `${Math.round(y)}px`;
  clearTimeout(showMutationTip._timer);
  // A nested tip (#mut-tip2) is not auto-hidden — it dismisses when the
  // mouse leaves the word (mouseout) or on a tap elsewhere.
  if (!parent) {
    showMutationTip._timer = setTimeout(hideMutationTip, 2800);
  }
}

function hideMutationTip() {
  const tip = document.getElementById("mut-tip");
  if (tip) tip.classList.remove("show");
  const sub = document.getElementById("mut-tip2");
  if (sub) sub.classList.remove("show");
}

// One delegated listener (wired once in init) covers every place the mut
// tags render — the popups rebuild their markup on each open, so wiring
// per element is not an option. Desktop hover shows the tip too; a
// simultaneous touch tap is deduped (the tag is still currentTarget).
function wireMutationTags() {
  // One selector covers every interactive tip element: the lime mutation
  // tags, the stat-breakdown values (.stat-brk) in the detail popups, and
  // the combat poison badge (.poison-badge) and web badge (.web-badge —
  // Tommy): hover shows the tip, tap/click works on touch too.
  const SEL = ".mut-tag, .stat-brk, .res-range, .poison-badge, .web-badge, .chill-badge, .daze-badge, .tendrils-badge, .drown-badge, .heat-badge, .armor-badge, .acid-badge, .exposed-badge, .charge-badge, .puff-badge, .frost-badge, .rime-badge, .mv-rider, .tip-poison-word";
  let hoverTag = null;
  // Keep-open while hovering the tip box itself (Tommy): the extended text
  // opens under the mouse 8px below the trigger; as long as the mouse stays
  // INSIDE that box the tip must remain open — it only hides when the mouse
  // leaves the box (or the trigger, if the mouse never entered the box).
  let tipHideTimer = null;
  const inTipBox = (el) => {
    if (!el || !el.contains) return false;
    const t1 = document.getElementById("mut-tip");
    const t2 = document.getElementById("mut-tip2");
    return (t1 && t1.contains(el)) || (t2 && t2.contains(el));
  };
  document.addEventListener("mouseover", (e) => {
    // Triggers first — the inline poison word inside an open tip matches SEL
    // too, and still opens its nested definition as before.
    const tag = e.target.closest ? e.target.closest(SEL) : null;
    if (tag) {
      if (tag === hoverTag) return;
      hoverTag = tag;
      clearTimeout(tipHideTimer);
      tipHideTimer = null;
      showMutationTip(tag);
      return;
    }
    // Anywhere else over the open tip box (its padding, a .brk-line, the
    // gap-crossing landing): cancel the pending hide AND the auto-dismiss
    // timer so the extended text stays open while the mouse reads inside it.
    if (inTipBox(e.target)) {
      clearTimeout(tipHideTimer);
      tipHideTimer = null;
      clearTimeout(showMutationTip._timer);
    }
  });
  document.addEventListener("mouseout", (e) => {
    // Leaving an open tip box (to anything outside it) closes it — the mouse
    // left the extended text. Child-to-child moves stay inside the box.
    if (inTipBox(e.target) && !inTipBox(e.relatedTarget)) {
      hoverTag = null;
      hideMutationTip();
      return;
    }
    const tag = e.target.closest ? e.target.closest(SEL) : null;
    if (!tag || tag !== hoverTag) return;
    hoverTag = null;
    if (tag.classList.contains("tapped")) return;
    // Grace before hiding: the tip opens below the trigger, so the mouse
    // must be able to travel from the word into the box (across the 8px
    // gap) without the tip closing — mouseover on the box cancels this.
    clearTimeout(tipHideTimer);
    tipHideTimer = setTimeout(() => {
      tipHideTimer = null;
      hideMutationTip();
    }, 350);
  });
  document.addEventListener("click", (e) => {
    const tag = e.target.closest ? e.target.closest(SEL) : null;
    if (tag) {
      e.stopPropagation();
      e.preventDefault();
      tag.classList.add("tapped");
      showMutationTip(tag);
      return;
    }
    // A click inside an open tip box (Tommy) must not dismiss it — the mouse
    // is still inside the extended text.
    if (inTipBox(e.target)) return;
    // Any tap elsewhere dismisses a tapped tip.
    const tip = document.getElementById("mut-tip");
    if (tip && tip.classList.contains("show")) {
      document.querySelectorAll(".mut-tag.tapped, .stat-brk.tapped, .res-range.tapped, .poison-badge.tapped, .web-badge.tapped, .tendrils-badge.tapped, .mv-rider.tapped, .tip-poison-word.tapped")
        .forEach((t) => t.classList.remove("tapped"));
      hideMutationTip();
    }
  });
}

// n random DISTINCT mutations from the pool (default 3) — re-rolled every
// visit. The first mutation shop visit (after the Training Slime) asks for
// 2 instead: slot 1 is the scripted elemental booster there (Tommy).
function rollMutationOffers(n = 3) {
  const pool = [...MUTATIONS];
  const offers = [];
  while (pool.length && offers.length < n) {
    offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
  }
  return offers;
}

// Facility upgrades
const UPGRADES = [
  { id: "capacity", name: "Bigger Pens", emoji: "🏗️",
    desc: "+2 monster capacity", baseCost: 100, costMult: 2.2, max: 4 },
  { id: "incubator", name: "Warm Incubator", emoji: "🥚",
    desc: "-20% egg hatch time per level", baseCost: 120, costMult: 2.0, max: 3 },
];

const BALANCE = {
  startGold: 0,        // a new ranch starts with no gold at all (Tommy)
  baseCapacity: 6,
  // no passive gold income — gold is earned via expeditions and releases
  breedCost: 50,
  breedCooldownMs: 20_000,
  // (Monster levels no longer exist — the mating lock is a flat duration.)
  // Mating lock: once breeding starts, the two parents are locked in that
  // slot for the whole breeding period — unavailable for expeditions or
  // re-breeding until the egg is laid. Longer breed times make the lock
  // cost more, so it is the real price of breeding, not the cooldown.
  breedLockMs: 30_000,           // how long the parents stay locked
  eggTimeMs: 45_000,
  maxEggs: 3,                 // eggs the player can hold at once
  statVariance: 0.15,          // ±15% individual stat variation (rolled per monster)
  // (Wild-monster difficulty lives in each DUNGEON's `difficulty` — wild
  // monsters are real species monsters, scaled by a single flat multiplier.)
};

/* ---------------- State ---------------- */

function freshState() {
  return {
    gold: BALANCE.startGold,
    // DNA — the main currency (Tommy). Earned by looting defeated monsters.
    // `dnaSeen` flips the moment the player first acquires DNA, which is
    // when the 🧬 chip appears in the top bar.
    dna: 0,
    dnaSeen: false,
    upgrades: { capacity: 0, incubator: 0 },
    monsters: [],        // {id, speciesId, name, hp, maxHp, patk, pdef, satk, sdef, spd, variance, parents}
    eggs: [],            // {id, speciesId, hatchedAt}
    breedCooldownUntil: 0,
    matingTimer: null,      // {aId, bId, startedAt, endsAt} while parents are locked in
    lastTick: Date.now(),
    nextId: 1,
    // Quest tab: which dungeon is selected, and which have been cleared
    // at least once (cleared dungeons get a ✓ badge and stay replayable).
    // Stages are cleared consecutively — no per-stage selection.
    activeDungeonId: DUNGEONS[0].id,
    clearedDungeons: [],
    // Stages cleared per dungeon ({dungeonId: stagesCleared}). Explicit here
    // so a fresh state NEVER inherits progress from a previous run — load()
    // merges saved state over freshState() with Object.assign, so any field
    // missing here would leak the old run's progress into the new game.
    dungeonProgress: {},
    // Starter chest flow for new games: { stage: "chest"|"eggs",
    // eggs: [{speciesId, result}], taps: 0 } — null once done.
    // `taps` counts chest taps toward opening it (CHEST_TAPS_NEEDED).
    starter: null,
  };
}

let state = freshState();

let battle = null;     // active expedition state, null when not in battle

/* ---------------- Helpers ---------------- */

const $ = (sel) => document.querySelector(sel);
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[randInt(0, arr.length - 1)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const specById = (id) => SPECIES.find((s) => s.id === id);
const moveById = (id) => MOVES[id];
const fmt = (n) => Math.floor(n).toLocaleString();

function uid() { return state.nextId++; }

// Toasts removed (Tommy): the floating reminder boxes near the bottom of
// the screen are gone. toast() is kept as a no-op so existing call sites
// (eggs, breeding, loot, dev tools) keep working without edits.
function toast(msg) {
  // no-op — toast UI removed
}

/* ---------------- Monster creation ---------------- */

// Individual stat variation: each CORE stat gets an independent multiplier
// (±BALANCE.statVariance, default ±15%). This is what makes two monsters
// of the same species differ — no rarity tiers. Resistances roll inside
// per-species ranges (physicalResRange / resRollRanges — every species has
// them, Tommy). Fertility, scouting and looting roll inside per-species
// ranges (fertRange / scoutingRange / lootingRange — every species has
// them) instead of the old standard rolls. Resilience (Tommy)
// replaces maxHp as the bulk core stat: species carry Resilience points
// (base.hp) and each point grants RESILIENCE_HP (10) max HP.
const VARIANCE_KEYS = ["resilience", "patk", "pdef", "satk", "sdef", "spd"];
function rollVariance() {
  const v = BALANCE.statVariance;
  return Object.fromEntries(VARIANCE_KEYS.map((k) => [k, rand(1 - v, 1 + v)]));
}

// Species base stats scaled by the monster's individual stat variance.
// There is no monster level any more — growth used to scale with level.
function baseStatsFor(species, variance) {
  const v = variance || Object.fromEntries(VARIANCE_KEYS.map((k) => [k, 1]));
  // Legacy variance objects (pre-Resilience saves / test fixtures) carry
  // `maxHp` instead — treat a missing resilience multiplier as neutral.
  const resV = v.resilience != null ? v.resilience : 1;
  const s = species.base;
  // Resilience roll range (Tommy): species carry an explicit
  // `resRange.resilience` = [min, max]. The stat rolls as an integer within
  // [min, max] (Blazecrest: 9 or 10). Species without a range keep the
  // plain base × variance roll.
  const resRoll = species.resRange && species.resRange.resilience;
  const resilience = resRoll
    ? randInt(resRoll[0], resRoll[1])
    : Math.round(s.hp * resV);
  return {
    resilience,
    maxHp: resilience * RESILIENCE_HP,
    patk:  Math.round(s.patk * v.patk),
    pdef:  Math.round(s.pdef * v.pdef),
    satk:  Math.round(s.satk * v.satk),
    sdef:  Math.round(s.sdef * v.sdef),
    spd:   Math.round(s.spd * v.spd),
  };
}

// Fertility birth roll (Tommy): a species with `fertRange` rolls inside it
// (every species has one now — Blazecrest 2-3, others 1-4); a species
// without one keeps the standard 1-4.
const fertRollFor = (species) => species && species.fertRange
  ? randInt(species.fertRange[0], species.fertRange[1])
  : randInt(1, 4);

// Physical Resistance roll (Tommy): a species with `physicalResRange` rolls
// its Physical Resistance as an integer inside the range when the monster
// spawns (0-25% — every species has one now, Blazecrest first). A species
// without one keeps the species' fixed map value. Wild foes roll too
// (Tommy) — makeWild applies the same ranges as births.
const physicalResRollFor = (species) => species && species.physicalResRange
  ? randInt(species.physicalResRange[0], species.physicalResRange[1])
  : null;

// The 8 elemental resistance keys, in the same order as RES_KEYS minus
// Physical. A species with `resRollRanges` rolls every one of its
// resistances as an integer inside its own range at birth (Tommy — every
// species has ranges now) — Physical rides physicalResRange, the
// elementals this.
const RES_ROLL_KEYS = Object.keys(TYPES);
const resRollFor = (species, key) => {
  const r = species && species.resRollRanges && species.resRollRanges[key];
  return r ? randInt(r[0], r[1]) : null;
};

function createMonster(speciesId, opts = {}) {
  const species = specById(speciesId);
  const variance = opts.variance || rollVariance();
  const stats = baseStatsFor(species, variance);
  const m = {
    id: uid(),
    speciesId,
    name: opts.name || species.name,
    // Bought mutations (Mutation Lab): permanent stat bonuses, stored as
    // ids from MUTATIONS. Fresh monsters start with none.
    mutations: [],
    hp: stats.maxHp,
    moves: [species.startMove],   // exactly 1 starting move (COMBAT_MECHANICS.md §4)
    // Type levels drive battle energy generation (§3). A fresh monster is
    // level 1 of its own type; multi-type levels arrive with future content.
    typeLevels: { [species.type]: 1 },
    variance,
    parents: opts.parents || null,
    // Fertility: each point allows ONE breeding attempt. Rolled at birth
    // (fertRange for ranged species, else 1-4 points); spent in doBreed —
    // one point from EACH parent.
    fertility: opts.fertility != null ? opts.fertility : fertRollFor(species),
  };
  Object.assign(m, stats);
  // Scouting / Looting birth rolls (Tommy): a species with an explicit
  // scoutingRange / lootingRange rolls its individual values onto the
  // monster (Blazecrest 🔎 1-2 / 💰 1-3; every species has ranges now,
  // capped at 5); species without them stay variance-free species traits
  // (no fields — effectiveScouting / effectiveLooting fall back to the
  // species values).
  if (species.scoutingRange) m.scouting = randInt(species.scoutingRange[0], species.scoutingRange[1]);
  if (species.lootingRange) m.looting = randInt(species.lootingRange[0], species.lootingRange[1]);
  // Resistance rolls (Tommy): a species with physicalResRange / resRollRanges
  // rolls its individual resistances onto the monster (Physical 0-25% plus
  // one range per elemental type — every species has ranges now); species
  // without them keep the species' fixed res map untouched.
  m.res = R(species.res);
  const physRes = physicalResRollFor(species);
  if (physRes != null) m.res.physical = physRes;
  for (const k of RES_ROLL_KEYS) {
    const rolled = resRollFor(species, k);
    if (rolled != null) m.res[k] = rolled;
  }
  return m;
}

function capacity() { return BALANCE.baseCapacity + state.upgrades.capacity * 2; }

/* ---------------- Breeding ---------------- */

function effectiveStats(m) {
  // stats including variance (for inheritance)
  const species = specById(m.speciesId);
  return baseStatsFor(species, m.variance);
}

function layEgg(a, b) {
  if (state.eggs.length >= BALANCE.maxEggs) return null;
  const ta = specById(a.speciesId).type;
  const tb = specById(b.speciesId).type;
  // Same type as both parents → same species. Different types → 50% chance
  // the egg is a random species of EITHER parent's type, so every monster
  // type (incl. Earth, Electric, Ice, Poison, Psychic…) can show up in eggs.
  let speciesId;
  if (ta === tb) {
    const same = SPECIES.filter((s) => s.type === ta);
    speciesId = pick(same).id;
  } else {
    const pool = SPECIES.filter((s) => s.type === ta || s.type === tb);
    speciesId = pick(pool).id;
  }
  // Snapshot parents so the child can inherit their stats when it hatches.
  // The snapshot keeps the monster's live (mutation-baked) stats, plus the
  // mutation bonuses separately so hatchEgg can strip them before the
  // child inherits — mutations are earned, never inherited.
  const snap = (m) => ({
    name: m.name,
    stats: effectiveStats(m),
    mut: mutationBonus(m),
  });
  const egg = {
    id: uid(), speciesId, hatchedAt: Date.now(),
    parents: [snap(a), snap(b)],
  };
  state.eggs.push(egg);
  return egg;
}

// Which species stat column an inherited stat maps onto.
const BASE_KEY = { maxHp: "hp", patk: "patk", pdef: "pdef", satk: "satk", sdef: "sdef", spd: "spd" };

// A mutation's permanent stat bonus, split from its one-shot effects: the
// stats that feed effectiveStats (the inheritance source), vs. everything
// else (maxHp / looting / scouting — applied directly on purchase).
// Resilience joins the inheritance set (Tommy): the maxHp mutations apply
// flat HP, but their bonus is carried on the monster as resilience points
// (RESILIENCE_HP each) so hatching can pass them down.
const STAT_KEYS = ["patk", "pdef", "satk", "sdef", "spd", "resilience"];
function mutStatBonus(id) {
  const def = mutById(id);
  if (!def) return {};
  const out = {};
  for (const [k, v] of Object.entries(def.apply)) {
    if (STAT_KEYS.includes(k)) out[k] = v;
  }
  return out;
}

// One point of flat max HP from a mutation, expressed in Resilience points
// (used when a mutation bonus is folded into the resilience stat).
const mutHpToResilience = (hp) => Math.round(hp / RESILIENCE_HP);

function hatchEgg(egg) {
  const child = createMonster(egg.speciesId);
  // Inheritance: average the parents' core stats, 40% chance to take the
  // better parent instead. Old-format parents only had atk/def — their
  // atk counts as both attack stats and def as both defense stats.
  const [pa, pb] = egg.parents;
  const useBest = Math.random() < 0.4;
  const combine = (x, y) => useBest ? Math.max(x, y) : (x + y) / 2;
  const parentStat = (p, k) => {
    if (p.stats[k] != null) return p.stats[k];
    if (k === "spd") return null;
    if (k === "patk" || k === "satk") return p.stats.atk ?? null;
    if (k === "pdef" || k === "sdef") return p.stats.def ?? null;
    return null;
  };
  for (const k of VARIANCE_KEYS) {
    // Mutations are NOT inherited — only the parents' base stats pass down.
    // The parent snapshots may already include the mutation bonuses (they
    // read the monster's live stats), so subtract them before combining.
    const x = pa.mut ? (parentStat(pa, k) ?? 0) - (pa.mut[k] || 0) : parentStat(pa, k);
    const y = pb.mut ? (parentStat(pb, k) ?? 0) - (pb.mut[k] || 0) : parentStat(pb, k);
    if (x == null || y == null) continue;
    child[k] = Math.max(1, Math.round(combine(x, y)));
  }
  // Fold the inherited stats back into the child's variance so the inherited
  // power survives (stats are derived from species base + variance).
  const s = specById(child.speciesId);
  child.variance = {};
  for (const k of VARIANCE_KEYS) {
    child.variance[k] = child[k] / (s.base[BASE_KEY[k]] || 1);
  }
  // Resilience drives max HP — re-derive it after the inheritance above.
  child.maxHp = child.resilience * RESILIENCE_HP;
  child.hp = child.maxHp;
  child.parents = [pa.name, pb.name];
  return child;
}

function hatchTimeFor(egg) {
  const factor = Math.pow(0.8, state.upgrades.incubator);
  return BALANCE.eggTimeMs * factor;
}

// Eggs no longer auto-hatch: each one waits in the nursery (up to
// BALANCE.maxEggs) until its incubation is done, then the player taps it
// to open it (see openRanchEgg).
function isEggReady(egg) {
  return Date.now() - egg.hatchedAt >= hatchTimeFor(egg);
}

/* ---------------- Mating lock ---------------- */

// How long two parents stay locked in the breeding slot. Monster levels no
// longer exist, so the lock time is the flat BALANCE.breedLockMs.
function matingTimeFor() {
  return BALANCE.breedLockMs;
}

function mating() { return state.matingTimer; }

// A monster is locked in the breeding pen while a mating timer runs.
function isLockedIn(id) {
  const t = state.matingTimer;
  return !!t && (t.aId === id || t.bId === id);
}

function lockedMonsters() {
  const t = state.matingTimer;
  if (!t) return [];
  return [state.monsters.find((m) => m.id === t.aId),
          state.monsters.find((m) => m.id === t.bId)].filter(Boolean);
}

// Called from the idle tick: when the mating period ends, the egg is laid
// and both parents are released back to the ranch.
function resolveMating() {
  const t = state.matingTimer;
  if (!t || Date.now() < t.endsAt) return;
  const a = state.monsters.find((m) => m.id === t.aId);
  const b = state.monsters.find((m) => m.id === t.bId);
  state.matingTimer = null;
  if (a && b) {
    const egg = layEgg(a, b);
    if (egg) {
      toast("🥚 Egg laid!");
      save();
    } else {
      toast("The egg nest was full — the egg was lost!");
    }
  }
  if (document.querySelector(".tab.active")?.dataset.screen === "breed") renderBreed();
}

/* ---------------- Idle tick ---------------- */

function tick() {
  const now = Date.now();
  const dt = now - state.lastTick;
  state.lastTick = now;

  // Passive healing is paused during battle: the champion's monster object
  // is the live combatant, and healing it mid-turn could revive a KO'd
  // champion (HP back above 0) so the faint check never fires.
  if (!battle) {
    for (const m of state.monsters) {
      // hp <= 0 can only linger in old saves — a monster at 0 HP is dead,
      // passive healing must never revive it.
      if (m.hp > 0 && m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.01 * (dt / 1000));
    }
  }

  // when the mating period ends, the egg is laid and the parents unlock
  resolveMating();

  save();
}

/* ---------------- Combat ---------------- */

// Wild monsters are real monsters: they are built from the same SPECIES the
// player collects, with the same stat schema, resistances and starting move
// as ranch monsters — no separate "foe" stats. They get their dungeon's flat
// difficulty multiplier and, on a boss stage, an extra 1.8× scale.
// (`level` is the dungeon stage's difficulty rating — it scales this foe's
// stats only; monsters have no levels of their own any more.)
function makeWild(speciesId, level, boss = false, dungeon = null) {
  const species = specById(speciesId);
  // Wild foes roll like births too (Tommy): every species shares Blazecrest's
  // generation process, so a wild monster rolls its Resilience range, all
  // resistance ranges (Physical + elementals) and the exploration traits.
  const stats = baseStatsFor(species);
  const mult = (dungeon ? dungeon.difficulty : 1.25) * (boss ? 1.8 : 1)
    * (1 + (level - 1) * 0.08); // stage difficulty: +8% stats per step
  const e = {
    id: uid(),
    speciesId,
    name: species.name,
    emoji: species.emoji,
    type: species.type,
    boss,
    maxHp: Math.max(2, Math.round(stats.maxHp * mult)),
    patk: Math.round(stats.patk * mult),
    pdef: Math.round(stats.pdef * mult),
    satk: Math.round(stats.satk * mult),
    sdef: Math.round(stats.sdef * mult),
    spd: stats.spd,
    // Individual rolls (Tommy): the species' fixed map is the fallback for
    // species without ranges; ranged species roll fresh values, exactly
    // like createMonster does for ranch monsters.
    res: R(species.res),
    moves: [species.startMove],   // exactly 1 starting move, like every monster
    // Level 1 of its own type — every wild monster generates 1 energy of its
    // type at the beginning of each of its turns (COMBAT_MECHANICS.md §3).
    typeLevels: { [species.type]: 1 },
  };
  // Scouting / Looting birth rolls (Tommy): species with explicit ranges
  // roll their wild values onto the foe; others keep the species trait
  // (effectiveScouting / effectiveLooting fall back to it).
  if (species.scoutingRange) e.scouting = randInt(species.scoutingRange[0], species.scoutingRange[1]);
  if (species.lootingRange) e.looting = randInt(species.lootingRange[0], species.lootingRange[1]);
  // Resistance rolls (Tommy): same ranges as births.
  const physRes = physicalResRollFor(species);
  if (physRes != null) e.res.physical = physRes;
  for (const k of RES_ROLL_KEYS) {
    const rolled = resRollFor(species, k);
    if (rolled != null) e.res[k] = rolled;
  }
  e.hp = e.maxHp;
  return e;
}

// The dummy foes (stage 1 Training Slime, stage 2 Training Piñata). Built
// directly (not from SPECIES): exactly the given dummy definition's stats,
// no energy generation (its Tackle is free), and no resistances.
// `speciesId` is null — no UI may call specById() on it; the battle view
// reads the emoji/name off the enemy itself. It has no elemental `type`
// either (nothing is Physical type any more): the stat popup shows a plain
// "No type" line for it.
function makeTrainingDummy(def = TRAINING_DUMMY) {
  const d = def;
  return {
    id: uid(),
    speciesId: null,
    dummy: true,
    energyTutorial: !!d.energyTutorial,
    name: d.name,
    emoji: d.emoji,
    type: null,               // no type — the dummy is not an elemental monster
    boss: false,
    maxHp: d.maxHp,
    hp: d.maxHp,
    patk: d.patk, pdef: d.pdef, satk: d.satk, sdef: d.sdef,
    spd: d.spd,
    res: R(),
    moves: [d.moveId],
    typeLevels: {},          // generates no energy — Tackle costs nothing
  };
}

// A combatant's starting energy pool for a new battle: empty. Energy is
// generated at the beginning of each turn (§3.1), never pre-seeded.
function freshEnergy() { return {}; }

// Damage is FIXED (Tommy): a move deals exactly its power, modified only by
// the defender's percentage resistance (COMBAT_MECHANICS.md §6):
// damage = power × (1 − r/100). Positive r reduces damage, negative r
// increases it. On top of that, the defender's ARMOR stacks (Shell Smash)
// shave 1 HP off the damage per stack (flat, never below 0 — Tommy). There
// is no random damage variance and the combat stats
// (patk/pdef/satk/sdef) do not modify damage — they are used only for the
// hit roll (§5). Wild monsters use the same rules as ranch monsters — the
// combat rules are identical on both sides.
// Which resistance stat a move is reduced by: Physical-category moves are
// reduced by Physical Resistance; everything else by the move's type.
// (COMBAT_MECHANICS.md §6.)
function resistanceFor(move) {
  return move.cat === "Physical" ? "physical" : move.type;
}
function calcDamage(attacker, defender, move) {
  if (move.power === 0) return 0;
  const resKey = resistanceFor(move);
  // Fixed damage (Tommy): power × (1 − r/100), rounded — always the same
  // number for the same pairing, never randomized.
  const afterRes = applyResist(move.power, defender, resKey);
  // Armor (Tommy): the defender's Armor stacks shave 1 damage off the blow —
  // flat, after resistance, never below 0. Armor only softens ATTACK damage:
  // the poison, burn and drown ticks do NOT go through calcDamage (they use
  // applyResist directly), so Armor never softens them.
  return Math.max(0, afterRes - armorStacks(defender));
}

// Percentage resistance helper (Tommy): damage × (1 − r/100), rounded, never
// below 0 — the single shape every damage number passes through. ATTACKS
// (calcDamage) and STATUS TICKS both use it: Burn is Fire damage, Drown is
// Water damage and Poison is Poison damage (COMBAT_MECHANICS.md §6), so each
// tick is reduced by the monster's matching elemental resistance. Armor only
// ever softens attacks — the ticks never touch armorStacks.
function applyResist(dmg, monster, resKey) {
  const r = monster && monster.res ? (monster.res[resKey] || 0) : 0;
  return Math.max(0, Math.round(dmg * (1 - r / 100)));
}

// Snapshot of the champion's pristine (pre-mutation-bonus) stats — stored
// on the battle by startRun and restored by finishBattle.
function savePristine(champ) {
  if (!battle) return;
  if (battle.pristine && battle.pristine.id === champ.id) return; // already saved
  battle.pristine = {
    id: champ.id,
    hp: champ.hp, maxHp: champ.maxHp,
    patk: champ.patk, pdef: champ.pdef, satk: champ.satk, sdef: champ.sdef, spd: champ.spd,
  };
}

function startRun(dungeon, stageIdx) {
  const mon = state.monsters.find((m) => m.id === partySelection);
  // A dead champion is gone from the roster for good — never send it.
  if (!mon || mon.hp <= 0) return;
  // Mutations (Mutation Lab): the champion's live stats are the run's
  // stats. The mutation bonuses are baked in ONCE here — the roster always
  // carries the monster's true base stats (finishBattle restores them when
  // a run ends), so the bake never double-counts. The pristine snapshot is
  // the TRUE BASE line: a purchase mid-run updates only the live stats, so
  // finishBattle's restore and the next run's bake stay consistent.
  const pristine = {
    id: mon.id,
    hp: mon.hp, maxHp: mon.maxHp,
    patk: mon.patk, pdef: mon.pdef, satk: mon.satk, sdef: mon.sdef, spd: mon.spd,
  };
  const mb = mutationBonus(mon);
  for (const k of STAT_KEYS) mon[k] += mb[k] || 0;
  // Resilience (Tommy): the flat-HP mutations are already carried as
  // resilience points — max HP re-derives from the baked stat.
  mon.maxHp = mon.resilience * RESILIENCE_HP;
  const encounters = rollDungeon(dungeon);
  battle = {
    dungeon,
    championId: mon.id,
    // Snapshot of the champion at run start: if it dies permanently
    // mid-run (killMonster removes it from the roster) the battle view
    // still renders the KO'd sprite from this copy.
    championSnapshot: mon,
    // The pristine (pre-mutation-bonus) stats — finishBattle restores them
    // onto the roster monster when the run ends (Tommy).
    pristine,
    encounters,
    stageIdx,
    enemy: null,
    log: [],
    busy: false,
    over: false,
    awaitingContinue: false,
    // Turn counter. ONE TURN BELONGS TO ONE MONSTER (Tommy): turn 1 is the
    // initiative winner's turn, turn 2 is the opponent's, turn 3 goes back to
    // the first monster, and so on — strictly alternating, no per-turn Speed
    // comparison. Drives the "Turn N" banner.
    turnNumber: 0,
    // Who acts on the CURRENT turn ("player" | "enemy") — derived from the
    // turn number and the initiative result every time a turn starts
    // (startTurnSequence). The gold border and the energy flash follow it.
    turnActor: null,
    // Per-monster "gained energy this turn" tracking (§3.1): generation
    // fires at the start of the monster's OWN turn, before it picks a move.
    // A monster that already generated this turn never gains again (e.g. a
    // re-run sequence or a cancelled move retry).
    enemyGainedTurn: 0,
    playerGainedTurn: 0,
    // Energy pools (§3): per-combatant {type: amount}. Both pools are reset
    // to zero for each fresh encounter in nextEncounter() — the champion's
    // energy does NOT carry over between stages of a run.
    playerEnergy: freshEnergy(),
    enemyEnergy: freshEnergy(),
    // Poison stacks (Tommy): per-side debuff counters. Each is the number of
    // poison stacks on that combatant. Reset to 0 for every fresh encounter
    // in nextEncounter() — poison does NOT carry over between stages. A
    // move with `poison` (e.g. Stinky Miasma) adds stacks on a HIT; at the
    // start of the poisoned monster's turn it loses 1 HP per stack.
    playerPoison: 0,
    enemyPoison: 0,
    // Tangle stacks (Tommy): the second per-side debuff counter. A move with
    // `web` (Web Shot) adds a stack on a HIT; each stack reduces that
    // combatant's Physical Attack by 1 (effectivePatk). Like poison, Tangle
    // stacks reset to 0 for every fresh encounter in nextEncounter() and
    // do NOT carry over between stages — but unlike poison they never tick;
    // they simply weigh on the Physical Attack stat while they last.
    playerWeb: 0,
    enemyWeb: 0,
    // Chill stacks (Tommy): the third per-side debuff counter. A move with
    // `chill` (Frosty Flippers) adds a stack on a HIT; each stack reduces that
    // combatant's Physical Attack AND Special Attack by 1 (effectivePatk /
    // effectiveSatk). Like poison and Tangle, Chill stacks reset to 0 for every
    // fresh encounter in nextEncounter() and never tick — they simply weigh
    // on the attack stats while they last.
    playerChill: 0,
    enemyChill: 0,
    // Daze stacks (Tommy): the Hypnotic Gaze debuff's per-side counter.
    // A move with `daze` (Hypnotic Gaze) adds a stack on a HIT; a dazed
    // monster rolls its ATTACKS with a −1 modifier per stack (either
    // category — applied in openHitRollPopup, the stats themselves are
    // never changed). The stacks TICK: the monster loses 1 stack at the
    // END of its turn (doPlayerMove / runEnemyTurn). Like the other
    // debuffs they reset to 0 for every fresh encounter in
    // nextEncounter() and stack indefinitely.
    playerDaze: 0,
    enemyDaze: 0,
    // Burn stacks (Tommy): the fourth per-side debuff counter. A move with
    // `burn` (Flaming Feathers) adds stacks on a HIT; at the start of EACH
    // turn — BOTH monsters' turns — the burned monster loses 1 HP per
    // current stack and the stacks then reduce by one. Like the other
    // debuffs, burn stacks reset to 0 for every fresh encounter in
    // nextEncounter().
    playerBurn: 0,
    enemyBurn: 0,
    // Drown stacks (Tommy): the Drown debuff's per-side counter — Gush's
    // rider (Whalsplash). A move with `drown` adds stacks on a HIT; at the
    // start of EACH turn — BOTH monsters' turns, like burn — the drowning
    // monster loses 10% of its MAX HP (rounded) and the stacks then reduce
    // by one. Like the other debuffs, Drown stacks reset to 0 for every
    // fresh encounter in nextEncounter().
    playerDrown: 0,
    enemyDrown: 0,
    // Heat stacks (Tommy): the fifth per-side counter — Chill's OPPOSITE. A
    // move with `heat` (Flaming Fur) adds a stack to the USER on use (hit or
    // miss — like the self-buff moves, only a cancelled ✕ never applies it);
    // each stack BUFFS that combatant by +1 Physical Attack AND +1 Special
    // Attack (effectivePatk / effectiveSatk). Like poison and Chill, Heat
    // stacks reset to 0 for every fresh encounter in nextEncounter() and
    // never tick — they simply weigh on the stats while they last.
    playerHeat: 0,
    enemyHeat: 0,
    // Armor stacks (Tommy): the sixth per-side counter — Shell Smash's buff.
    // A move with `armor` (Shell Smash) adds stacks to the USER on use (hit
    // or miss — like the self-buff moves, only a cancelled ✕ never applies
    // it); each stack reduces ALL damage that combatant receives from
    // ENEMY ATTACKS by 1 (flat, after resistance, read through
    // armorStacks in calcDamage). Status damage (poison, burn ticks) is NOT
    // reduced. Like Heat, Armor stacks reset to 0 for every fresh encounter
    // in nextEncounter() and stack indefinitely.
    playerArmor: 0,
    enemyArmor: 0,
    // Corrode stacks (Tommy): the seventh per-side debuff counter — Gecko
    // Spit's debuff. A move with `acid` (Gecko Spit) adds a stack on a HIT;
    // each stack reduces that combatant's Physical Defense AND Special
    // Defense by 1 (effectivePdef / effectiveSdef) — Chill's defense mirror.
    // Like chill and web, Corrode stacks reset to 0 for every fresh
    // encounter in nextEncounter() and never tick — they simply weigh on the
    // defense stats while they last.
    playerAcid: 0,
    enemyAcid: 0,
    // Exposed stacks (Tommy): the eighth per-side debuff counter — Lightning
    // Dive's rider. A move with `exposed` (Lightning Dive) adds a stack to
    // the USER on use (hit OR miss — like Heat/Armor, only a cancelled ✕
    // never applies it); each stack reduces that combatant's Physical
    // Defense AND Special Defense by 1 (effectivePdef / effectiveSdef) —
    // Corrode's shape — but unlike Corrode the stacks TICK: at the
    // beginning of the monster's own turn it loses 1 stack. Reset to 0 for
    // every fresh encounter in nextEncounter(); they stack indefinitely.
    playerExposed: 0,
    enemyExposed: 0,
    // Puff Up (Tommy): the puff-up self-buff state, per side. Each is the
    // turn number the monster's puff ENDS at — the buff lasts "until the
    // beginning of its next turn", so it is set to the user's current turn
    // + 2 when Puff Up is used (turns alternate, so that is exactly the start
    // of the user's NEXT turn). While the puff holds (+2 pdef/+2 sdef — read
    // through effectivePdef/effectiveSdef), the FIRST physical attack that
    // hits this monster poisons its attacker with 10 stacks and the puff
    // pops (spent). Reset to 0 for every fresh encounter in nextEncounter().
    playerPuffUntil: 0,
    enemyPuffUntil: 0,
    // Icicle Field (Tommy): the icicle-field self-buff state, per side — the
    // same turn-deadline shape as the puff. The buff (+4 S.Def until the
    // beginning of the user's next turn) is set to turnNumber + 1 when
    // Icicle Field is used (turns alternate), and is read through
    // isFrostVeil (effectiveSdef). Reset to 0 for every fresh encounter in
    // nextEncounter().
    playerFrostUntil: 0,
    enemyFrostUntil: 0,
    // Rime Charge (Tommy): the rime self-buff state, per side — the same
    // turn-deadline shape as the puff and the icicle field (+4 P.Def until
    // the beginning of the user's next turn, read through isRimed /
    // effectivePdef). Reset to 0 for every fresh encounter in nextEncounter().
    playerRimeUntil: 0,
    enemyRimeUntil: 0,
    // Tendrils (Tommy): Mind Tendrils' shared turn deadline. On a HIT the
    // deadline is set to turnNumber + 2 and tendrilsBy records WHO used
    // the move ("player"/"enemy"): the target's −2 Special Attack AND the
    // user's +2 Special Attack both hold while turnNumber <= the deadline
    // — through the opponent's next turn AND the user's own next turn —
    // and drop at the END of the user's next turn (isTendrilled). Reset to
    // 0/null for every fresh encounter in nextEncounter().
    tendrilsUntil: 0,
    tendrilsBy: null,
    // Charge stacks (Tommy): the Charge counter, per side — Joltpaw's
    // Charge Up. A move with `charge` (Charge Up) adds a stack to the USER
    // on use (hit OR miss — like the self-buff moves, only a cancelled ✕
    // never applies it); a move with `chargeSpend` (also Charge Up) then
    // SPENDS `chargeSpend` stacks for `chargeBonus` extra damage on this
    // attack's HIT, once the user carries `chargeSpend` or more stacks
    // (the new one included). Stacks reset to 0 for every fresh encounter
    // in nextEncounter() and stack indefinitely.
    playerCharge: 0,
    enemyCharge: 0,
    // Initiative result of the CURRENT encounter: {playerFirst} — filled in
    // by the initiative popup before turn 1 (nextEncounter). It decides
    // WHOSE TURN 1 IS, and from there the turns alternate (Tommy): the
    // initiative winner takes turn 1, the opponent takes turn 2, turn 3 goes
    // back to the winner, and so on. Speed only matters through this roll —
    // there is no per-turn speed comparison any more.
    playerFirst: null,
  };
  // A stage stays locked until the one before it has been cleared.
  state.dungeonProgress = state.dungeonProgress || {};
  state.dungeonProgress[dungeon.id] = Math.max(
    state.dungeonProgress[dungeon.id] || 0, stageIdx);
  mon.hp = mon.maxHp; // full heal at run start (after the mutation bake)
  nextEncounter();
  showScreen("expedition");
  renderBattle();
}

function stageUnlocked(dungeonId, idx) {
  return idx <= (state.dungeonProgress?.[dungeonId] || 0);
}

function nextEncounter() {
  const enc = battle.encounters[battle.stageIdx];
  battle.enemy = enc.dummy
    ? makeTrainingDummy(enc.pinata ? TRAINING_PINATA : TRAINING_DUMMY)
    : makeWild(enc.speciesId, enc.level, enc.boss, battle.dungeon);
  battle.enemyEnergy = freshEnergy(); // a wild monster starts each stage with no energy
  battle.playerEnergy = freshEnergy(); // moving to a new stage resets the champion's pool to zero
  // Poison does not carry over between stages (Tommy): a fresh encounter
  // starts with clean lungs on both sides.
  battle.playerPoison = 0;
  battle.enemyPoison = 0;
  // Tangle stacks do not carry over between stages either (Tommy).
  battle.playerWeb = 0;
  battle.enemyWeb = 0;
  // Chill stacks do not carry over between stages either (Tommy).
  battle.playerChill = 0;
  battle.enemyChill = 0;
  // Daze stacks do not carry over between stages either (Tommy).
  battle.playerDaze = 0;
  battle.enemyDaze = 0;
  // Burn stacks do not carry over between stages either (Tommy).
  battle.playerBurn = 0;
  battle.enemyBurn = 0;
  // Drown stacks do not carry over between stages either (Tommy).
  battle.playerDrown = 0;
  battle.enemyDrown = 0;
  // Heat stacks do not carry over between stages either (Tommy).
  battle.playerHeat = 0;
  battle.enemyHeat = 0;
  // Armor stacks do not carry over between stages either (Tommy).
  battle.playerArmor = 0;
  battle.enemyArmor = 0;
  // Corrode stacks do not carry over between stages either (Tommy).
  battle.playerAcid = 0;
  battle.enemyAcid = 0;
  // Exposed stacks do not carry over between stages either (Tommy).
  battle.playerExposed = 0;
  battle.enemyExposed = 0;
  // The puff-up buff never carries over between stages (Tommy) either.
  battle.playerPuffUntil = 0;
  battle.enemyPuffUntil = 0;
  battle.playerFrostUntil = 0;
  battle.enemyFrostUntil = 0;
  battle.playerRimeUntil = 0;
  battle.enemyRimeUntil = 0;
  // Tendrils never carries over between stages either (Tommy).
  battle.tendrilsUntil = 0;
  battle.tendrilsBy = null;
  // Charge stacks do not carry over between stages either (Tommy).
  battle.playerCharge = 0;
  battle.enemyCharge = 0;
  battle.enemyGainedTurn = 0; // fresh encounter: the enemy may generate on its opening turn again
  // ...and the player's guard resets too (Tommy): the battle object survives
  // across stages, so a stale playerGainedTurn from the previous fight would
  // skip the player's energy gain on the new encounter's opening turn (e.g.
  // no Earth energy at the start of turn 1 against the Training Piñata).
  battle.playerGainedTurn = 0;
  const e = battle.enemy;
  // The encounter starts with the INITIATIVE popup (Tommy): BEFORE the Turn 1
  // banner ever appears, a gold-bordered popup shows both monsters' Speed
  // stats. "Roll for Initiative" makes the player and the enemy roll 2d6 —
  // the roll is added to that monster's Speed and the higher total goes
  // first; on a TIE the PLAYER goes first. Only after the roll resolves
  // does the Turn 1 sequence begin. The monster starts with ZERO energy:
  // the controls stay locked (busy) while the turn plays out — "Turn 1"
  // pops up → the energy area glows → the turn's energy is stored the
  // moment the glow ends and the controls unlock (Tommy). No dead time: the
  // energy enters the pool and the moves unlock in the same tick.
  battle.busy = true;
  battle.log = [];
  battleLog(`Stage ${battle.stageIdx + 1}: ${enc.name}`, "info");
  battleLog(e.dummy
    ? `${e.emoji} The ${e.name} stands ready — hit it to practice!`
    : `${enc.boss ? "⚠️ BOSS: " : ""}Wild ${e.name} appears!`,
    enc.boss ? "bad" : "info");
  // The initiative roll decides who starts — open the popup now, BEFORE any
  // turn-1 announcement. The encounter-start logs (appearance line, the
  // speed line, the energy rule) are written when the roll resolves, so the
  // log always tells the story in order: appeared → rolled → goes first.
  // The roll/start guards are PER-ENCOUNTER state: reset them here so a
  // fresh encounter can always roll and start again (the battle object
  // itself survives across stages of a run).
  battle.initiativeRolled = false;
  battle.initiativeStarted = false;
  battle.initiativeRollInfo = null;
  battle.initiativeDone = null;
  // Energy tutorial (Tommy): the dummy fight is the TUTORIAL fight — right
  // after the Turn 1 banner and the energy-gain flash, Professor Herb pops
  // up to teach the per-turn energy rule. Only stage 1 (the dummy), only
  // once per battle object.
  battle.energyTutorialShown = false;
  // The STAGE INTRO comes first (Tommy): the dramatic curtain-raiser —
  // stage number slam, a "?" of anticipation, the enemy pops up as a
  // surprise, and the player may inspect both monsters' stats — BEFORE the
  // initiative popup opens. Its "Start the Encounter!" click hands over to
  // openInitiativePopup (see onStartStageIntro).
  // Dev Training Dummy (Tommy): the stage intro curtain-raiser is skipped —
  // the initiative popup opens right away, straight into the rolls.
  if (state.devTraining) {
    openInitiativePopup(e);
  } else {
    showStageIntro(e);
  }
}

// ---- Stage intro: the curtain-raiser before every encounter (Tommy) ----
//
// The encounter no longer jumps straight into the initiative popup: a
// dramatic overlay opens FIRST. The stage number slams in huge and gold,
// the player's monster stands on the LEFT and the enemy side on the RIGHT
// shows a red "?" that FLASHES 3 TIMES — then the enemy pops up in its
// place as a surprise (bounce-in + gold glow; boss stages get a red
// ⚠️ warning name). Both monsters are tappable — exactly like the combat
// arena's combatants (showCombatantModal on the shared #modal-overlay) —
// so the player can inspect either side's stats before committing; the
// enemy side only becomes tappable once it has been revealed (tapping it
// during the flash would spoil WHO it is). The green "Start the
// Encounter!" button closes the intro and opens the initiative popup.
// The intro is exposed (showStageIntro) for the regression tests, which
// stub it to reach the initiative popup directly.
// The "?" flash timing: one flash cycle is .45s (CSS
// stage-question-flash); the reveal fires after STAGE_INTRO_FLASHES of them.
const STAGE_INTRO_FLASH_MS = 450;
const STAGE_INTRO_FLASHES = 3;
// A breath AFTER the flashes before the enemy pops up (Tommy): 3 flashes
// alone felt too quick — the "?" now lingers ~1.2s after its last flash,
// so the anticipation actually lands before the reveal.
const STAGE_INTRO_REVEAL_DELAY_MS = 1200;
const STAGE_INTRO_REVEAL_MS = STAGE_INTRO_FLASHES * STAGE_INTRO_FLASH_MS
  + STAGE_INTRO_REVEAL_DELAY_MS;

function showStageIntro(enemy) {
  const overlay = $("#stage-intro-overlay");
  // Defensive: the node tests stub the DOM away — never block the flow.
  if (!overlay) { openInitiativePopup(enemy); return; }
  const myBattle = battle;
  const enc = myBattle.encounters[myBattle.stageIdx];
  $("#stage-intro-stage-number").textContent = String(myBattle.stageIdx + 1);
  $("#stage-intro-name").textContent = enc.name;
  // The player's monster stands on the left from the very start (Tommy):
  // the face-off is visible immediately — only the ENEMY side is hidden.
  const pm = playerMon();
  $("#stage-intro-player-emoji").textContent = pm ? specById(pm.speciesId).emoji : "🐣";
  $("#stage-intro-player-name").textContent = pm ? pm.name : "You";
  // Reset to the anticipation state: the red "?" flashes, the enemy is
  // hidden. Re-adding .pop is needed to restart the CSS animations on
  // repeat stages; re-showing the "?" (hidden → visible) restarts its
  // flash animation the same way.
  const enemySide = $("#stage-intro-enemy");
  enemySide.classList.remove("pop");
  // The enemy side is NOT tappable during the flash (CSS .revealed gates
  // the pointer) — tapping it mid-flash would spoil who is behind it.
  enemySide.classList.remove("revealed");
  const q = $("#stage-intro-question");
  // Reset the enemy side to the anticipation state (Tommy): BOTH the "?"
  // and the enemy emoji/name are hidden here — the emoji/name elements
  // still carry whatever the PREVIOUS stage's reveal wrote into them
  // (e.g. the stage-1 Training Slime would flash on screen before the
  // stage-2 Cracklecone reveal — Tommy). Every emoji element in the side is
  // cleared of .hidden except the "?", whose .hidden is removed below.
  // Defensive: the node tests' DOM stubs hand out elements without
  // querySelectorAll (same pattern as the move-buttons glow guard).
  const introEmojis = enemySide.querySelectorAll && enemySide.querySelectorAll(".stage-intro-emoji");
  if (introEmojis) {
    for (const emojiEl of introEmojis) {
      if (emojiEl !== q) emojiEl.classList.add("hidden");
    }
  } else {
    // Fallback for the stubs: hide the known element directly.
    $("#stage-intro-enemy-emoji").classList.add("hidden");
  }
  $("#stage-intro-enemy-name").classList.add("hidden");
  // Restart the "?" flash animation on every stage (Tommy): toggling
  // .hidden alone does NOT reliably restart a CSS animation — it depends on
  // display timing — so the same reflow-forcing pattern used elsewhere in
  // this file (.swap-out rows, the egg flash) restarts it deterministically:
  // remove the animation, force a reflow, put it back.
  q.style.animation = "none";
  void q.offsetWidth; // force reflow so the animation restarts
  q.style.animation = "";
  q.classList.remove("hidden");
  // The go button stays hidden behind an opacity swap (Tommy): the row
  // keeps its box in the layout, so the popup's size never changes when
  // the button appears after the reveal — same swap pattern as the
  // hit-roll/initiative popups. The button carries .swap-out (faded but
  // still in the layout) until the reveal; the row itself is never hidden.
  $("#btn-stage-intro-go").classList.add("swap-out");
  // The enemy's true identity is only filled in when the reveal fires —
  // until then the popup is a question mark, and nothing leaks it early.
  // The stage this timer belongs to: the guard below must also catch a
  // STALE-STAGE timer (Tommy). The battle OBJECT survives every stage of a
  // run, and continueBattle() clears battle.over — so a reveal timer left
  // over from the PREVIOUS stage would pass the battle/over guard and write
  // the old enemy (e.g. the Training Slime) into the new stage's intro right
  // before the real enemy pops up. Capturing stageIdx here and comparing it
  // below makes each timer fire only for its own stage.
  const myStage = myBattle.stageIdx;
  overlay.classList.remove("hidden");
  setTimeout(() => {
    // Stale guard: the player may have left the run while the "?" flashed,
    // or the run may have moved on to another stage (Tommy).
    if (battle !== myBattle || myBattle.over || myBattle.stageIdx !== myStage) return;
    $("#stage-intro-question").classList.add("hidden");
    const emojiEl = $("#stage-intro-enemy-emoji");
    emojiEl.textContent = enemy.emoji;
    // Re-add .pop so the bounce-in animation restarts on repeat stages —
    // the same restart pattern as the "?" flash above (Tommy).
    emojiEl.style.animation = "none";
    void emojiEl.offsetWidth; // force reflow so the pop restarts
    emojiEl.style.animation = "";
    emojiEl.classList.remove("hidden");
    const nameEl = $("#stage-intro-enemy-name");
    nameEl.textContent = `${enemy.boss ? "⚠️ BOSS: " : ""}${enemy.name}`;
    nameEl.classList.toggle("boss", !!enemy.boss);
    // Dummy foes (the Training Slime) wear a red name too (Tommy), like a
    // boss — just without the ⚠️ BOSS prefix.
    nameEl.classList.toggle("dummy", !!enemy.dummy);
    nameEl.classList.remove("hidden");
    // The surprise pop: emoji + name bounce in, gold glow around the side.
    // .revealed also makes the enemy side tappable (stat popup), like the
    // combat arena's combatants. The pop & sparkle sting (Tommy) lands
    // with the bounce-in.
    enemySide.classList.add("pop", "revealed");
    playEnemyRevealSfx();
    // Once the bounce-in finishes, .pop is dropped so the CSS idle bob
    // (sprite-idle-bob) takes over the enemy icon (Tommy) — while .pop is
    // set it overrides the bob on the same element. The timeout is
    // re-checked against the same battle guard: a stale popup must not
    // have its classes touched.
    setTimeout(() => {
      if (battle !== myBattle || myBattle.over || battle.stageIdx !== myStage) return;
      enemySide.classList.remove("pop");
    }, 500);
    // The green go button appears with the pop, so the player can study
    // the match-up (both monsters are tappable) before committing. It
    // fades IN (.swap-out removed — the row already keeps its box —
    // Tommy): no size shift.
    $("#btn-stage-intro-go").classList.remove("swap-out");
  }, STAGE_INTRO_REVEAL_MS);
}

// Green "Start the Encounter!" handler (wired once in init): the player has
// seen the stage intro and (optionally) inspected both monsters' stats.
// Closes the intro and opens the initiative popup — the normal encounter
// opening takes over from here. Guarded so a double click never stacks a
// second initiative popup.
function onStartStageIntro() {
  if (!battle || battle.over) return;
  const overlay = $("#stage-intro-overlay");
  if (!overlay || overlay.classList.contains("hidden")) return;
  overlay.classList.add("hidden");
  openInitiativePopup(battle.enemy);
}

// ---- Initiative roll: the encounter's opening dice (Tommy) ----
//
// At the beginning of combat — before the Turn 1 banner even appears — a
// gold-bordered popup opens (the standard .modal gold border). On the RIGHT
// side of each row the monster's Speed stat sits ON TOP of the dice roll, so
// all relevant numbers share one column (Tommy). The green "Roll for
// Initiative" button at the
// bottom makes the player AND the enemy roll 2d6 — the dice are displayed
// visually on screen — and each roll is added to that monster's Speed.
// The monster with the HIGHER TOTAL goes first; on a TIE the player goes
// first. The result then STAYS ON SCREEN until the player clicks the green
// "Start battle" button (Tommy) — only that click closes the popup and
// starts the Turn 1 sequence.

// The pips of one d6, as unicode die faces (index 1..6).
const DICE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

// Rolls 2d6 as a pair of faces [d1, d2] plus the total. Exposed for the
// regression tests, which stub it to force specific totals.
function roll2d6() {
  const d1 = randInt(1, 6);
  const d2 = randInt(1, 6);
  return { faces: [d1, d2], total: d1 + d2 };
}

function openInitiativePopup(enemy) {
  const pm = playerMon();
  $("#initiative-player-emoji").textContent = specById(pm.speciesId).emoji;
  $("#initiative-player-name").textContent = pm.name;
  $("#initiative-player-speed").textContent = `Speed ${pm.spd}`;
  $("#initiative-enemy-emoji").textContent = enemy.emoji;
  $("#initiative-enemy-name").textContent = enemy.name;
  // The Speed number is an important stat during this popup, so it gets a
  // gold highlight: "Speed" stays muted, the value itself is gold (Tommy).
  // Build with DOM nodes (textContent), never innerHTML, to stay safe.
  // appendChild is used (instead of append) so the test DOM stubs work.
  for (const [id, spd] of [
    ["#initiative-player-speed", pm.spd],
    ["#initiative-enemy-speed", enemy.spd || 0],
  ]) {
    const el = $(id);
    el.innerHTML = "";
    const b = document.createElement("span");
    b.className = "initiative-speed-num";
    b.textContent = String(spd);
    el.appendChild(document.createTextNode("Speed "));
    el.appendChild(b);
  }
  // Face-down dice in the preview (Tommy): the SAME "+ 🎲 🎲" markup as the
  // attack popups — the gold "+" hint in front of the pair (the roll will be
  // ADDED to the Speed shown above), with a slight "idle" shake hinting the
  // dice WILL be rolled. No result yet; the roll button is live and the
  // Start-battle button is hidden until the roll has landed.
  for (const sel of ["#initiative-player-dice", "#initiative-enemy-dice"]) {
    $(sel).innerHTML =
      `<span class="dice-plus-hint">+</span>` +
      `<span class="dice idle">🎲</span><span class="dice idle">🎲</span>`;
  }
  // The per-side "Total:" line only appears once the dice have landed. The
  // row keeps its box while empty (CSS #initiative-modal .initiative-total-
  // row .hidden — reserved height + visibility) so the popup never changes
  // size mid-phase (Tommy): same pattern as the hit-roll popup.
  for (const sel of ["#initiative-player-total", "#initiative-enemy-total"]) {
    $(sel).innerHTML = "";
    $(sel).classList.add("hidden");
  }
  // The result line keeps its box while empty (CSS #initiative-result.hidden
  // — reserved height + visibility): the popup size stays consistent
  // through the whole initiative phase (Tommy).
  $("#initiative-result").innerHTML = "";
  $("#initiative-result").classList.add("hidden");
  // The buttons (Tommy): "Roll for Initiative" swaps to "Start Battle!" in
  // ONE shared grid cell (.initiative-actions) — same box, zero layout
  // shift, the same pattern as the hit-roll/loot popups' footers.
  const btn = $("#btn-roll-initiative");
  btn.disabled = false;
  btn.textContent = "Roll for Initiative";
  btn.classList.remove("hidden");
  btn.classList.remove("swap-out");
  $("#btn-start-battle").classList.add("hidden");
  // The Turn 1 banner must NOT be visible while the popup is up — hide it
  // defensively: the encounter's previous turn sequence may have left it
  // mid-fade, and the roll decides the opening order BEFORE Turn 1 exists.
  $("#turn-banner").classList.add("hidden");
  $("#initiative-overlay").classList.remove("hidden");
}

// How long the hit-roll dice shake before they land. The result itself no
// longer auto-closes (Tommy): once the dice land the "Continue" button
// appears and the popup stays open until the player has read the roll —
// the same pattern as the initiative popup. HITROLL_ROLL_MS is exposed so
// the regression tests can zero the shake phase out; the roll itself waits
// on a player click instead of a timer.
const HITROLL_ROLL_MS = 600;   // dice-shaking duration

// ---- Hit roll: does the attack connect? (COMBAT_MECHANICS.md §5) ----
//
// Every attack rolls dice BEFORE any damage is calculated. The attacker
// rolls 2d6 and adds it to the stat its CATEGORY picks (Physical →
// Physical Attack, Special → Special Attack); the defender rolls its own
// 2d6 and adds it to the matching Defense stat (Physical Defense /
// Special Defense). The attacker's total must be GREATER THAN OR EQUAL to
// the defender's to hit — on a TIE the attack HITS (Tommy).
// The rolls are shown exactly like the initiative dice (Tommy): the same
// popup shape, two dice + "3 + 5 = 8" under each side, then a
// "Total: <stat + roll>" line — green on the attacking side, red on the
// defending one.

// Which stats a move's hit roll uses, by category. Everything outside the
// two known categories falls back to Physical (every current move is one
// of the two — §4.1).
function hitStatsFor(move) {
  return move.cat === "Special"
    ? { atk: "satk", def: "sdef", label: "Special Attack", defLabel: "Special Defense" }
    : { atk: "patk", def: "pdef", label: "Physical Attack", defLabel: "Physical Defense" };
}

// Tangle debuff (Tommy): the combatant's Physical Attack MINUS its Tangle stacks.
// The hit roll is the one place patk feeds combat (§5), so the penalty lives
// here: openHitRollPopup reads the attacker's stat through this helper, which
// subtracts the Tangle stacks that combatant currently carries in the live
// battle. Outside combat (or with no battle) it is just the raw stat. The
// stat is never mutated — Tangle only ever reads here, in the badge and in the
// stat popup. `who` may also be the combatant object itself (battle.enemy /
// playerMon()) — the stat popup passes the monster it renders directly.
function effectivePatk(who) {
  const isPlayer = isPlayerSide(who);
  const m = isPlayer ? playerMon() : (battle ? battle.enemy : null);
  if (!m) return 0;
  const web = battle
    ? (isPlayer ? (battle.playerWeb || 0) : (battle.enemyWeb || 0))
    : 0;
  // Chill (Tommy): each Chill stack ALSO reduces Physical Attack by 1.
  const chill = battle
    ? (isPlayer ? (battle.playerChill || 0) : (battle.enemyChill || 0))
    : 0;
  // Heat (Tommy): Chill's opposite — each Heat stack BUFFS Physical Attack
  // by 1 (read-time; the stat itself is never mutated).
  const heat = battle
    ? (isPlayer ? (battle.playerHeat || 0) : (battle.enemyHeat || 0))
    : 0;
  return Math.max(0, (m.patk || 0) - web - chill + heat);
}

// Chill debuff (Tommy): the combatant's Special Attack MINUS its Chill
// stacks — the Special mirror of effectivePatk's Tangle/Chill penalty. Every
// Chill stack weighs on BOTH attack stats, so a chilled monster's SPECIAL
// attacks roll here too: openHitRollPopup reads the Special attacker's stat
// through this helper. Outside combat (or with no battle) it is just the raw
// stat. The stat is never mutated. `who` follows the same shape.
function effectiveSatk(who) {
  const isPlayer = isPlayerSide(who);
  const m = isPlayer ? playerMon() : (battle ? battle.enemy : null);
  if (!m) return 0;
  const chill = battle
    ? (isPlayer ? (battle.playerChill || 0) : (battle.enemyChill || 0))
    : 0;
  // Heat (Tommy): Chill's opposite — each Heat stack BUFFS Special Attack
  // by 1 (read-time; the stat itself is never mutated). Heat stacks stack
  // indefinitely and reset per encounter, exactly like Chill in reverse.
  const heat = battle
    ? (isPlayer ? (battle.playerHeat || 0) : (battle.enemyHeat || 0))
    : 0;
  // Tendrils (Tommy): while Mind Tendrils holds, the TARGET's Special Attack
  // is reduced by TENDRILS_SATK_DELTA and the USER's (battle.tendrilsBy) is
  // raised by the same amount (tendrilsDelta reads the shared deadline).
  // Read-time, like every other modifier; the stat itself is never mutated.
  return Math.max(0, (m.satk || 0) - chill + heat + tendrilsDelta(who));
}

// Which side a combatant belongs to (Tommy): the "player" tag, the
// champion-reference compare, or — when the champion has fainted mid-turn and
// been removed from the roster (playerMon() then falls back to the START-OF-
// RUN SNAPSHOT, whose object is a DIFFERENT object than the combatant the
// hit roll holds) — the champion ID and the snapshot reference both count as
// the player's side. The Training Slime's speciesId is null and its id is a
// fresh uid, so it can never collide with either.
function isPlayerSide(who) {
  if (!battle) return who === "player";
  if (who === "player") return true;
  // Object identities only — never ids: a roster monster's id (state.nextId)
  // and the combatants' uids share one counter, so an id compare could
  // collide. The live champion (or its fainted snapshot) is the player's
  // side by identity; anything else (battle.enemy, the dummy) is not.
  if (who && (who === playerMon() || who === battle.championSnapshot)) return true;
  return false;
}

// Puff Up (Tommy): is this combatant puffed up RIGHT NOW? The buff is stored
// as a turn deadline (playerPuffUntil / enemyPuffUntil): the puff lasts until
// the BEGINNING of the user's next turn, so it holds while the current turn
// number is still <= the deadline (set to turnNumber + 1 at use — turns
// alternate, so it covers the opponent's next turn and drops at the start of
// the user's own next turn). A fresh puff overwrites the old deadline.
// `who` may be "player", the combatant object itself (battle.enemy /
// playerMon()) — the same shape as effectivePatk's handling.
function isPuffedUp(who) {
  if (!battle) return false;
  // Same side resolution as effectivePatk — see isPlayerSide.
  const isPlayer = isPlayerSide(who);
  const deadline = isPlayer ? (battle.playerPuffUntil || 0) : (battle.enemyPuffUntil || 0);
  return deadline > 0 && (battle.turnNumber || 0) <= deadline;
}

// Puff Up's defense bonus (Tommy): +2 to a defense stat while the puff
// holds. The hit roll reads the defender's stats through the effective
// helpers below, so the bonus applies exactly like Tangle applies its patk
// penalty — the stat itself is never mutated.
const PUFF_DEF_BONUS = 2;

// Icicle Field (Tommy): is this combatant behind its icicle field RIGHT NOW?
// The SAME turn-deadline shape as isPuffedUp (playerFrostUntil /
// enemyFrostUntil, set to turnNumber + 1 at use): the field holds while the
// current turn number is still <= the deadline — through the opponent's next
// turn, spent at the start of the user's own next turn. A fresh field
// overwrites the old deadline. `who` follows the same shape.
function isFrostVeiled(who) {
  if (!battle) return false;
  const isPlayer = isPlayerSide(who);
  const deadline = isPlayer ? (battle.playerFrostUntil || 0) : (battle.enemyFrostUntil || 0);
  return deadline > 0 && (battle.turnNumber || 0) <= deadline;
}

// Icicle Field's bonus (Tommy): +4 to Special Defense while the field holds
// (read-time, like the puff bonus — the stat itself is never mutated).
const FROST_SDEF_BONUS = 4;

// Rime Charge (Tommy): is this combatant rimed RIGHT NOW? The SAME
// turn-deadline shape as isFrostVeiled (playerRimeUntil / enemyRimeUntil,
// set to turnNumber + 1 at use): the rime holds while the current turn
// number is still <= the deadline — through the opponent's next turn, spent
// at the start of the user's own next turn. A fresh rime overwrites the old
// deadline. `who` follows the same shape.
function isRimed(who) {
  if (!battle) return false;
  const isPlayer = isPlayerSide(who);
  const deadline = isPlayer ? (battle.playerRimeUntil || 0) : (battle.enemyRimeUntil || 0);
  return deadline > 0 && (battle.turnNumber || 0) <= deadline;
}

// Rime Charge's bonus (Tommy): +4 to Physical Defense while the rime holds
// (read-time, like the other buffs — the stat itself is never mutated).
const RIME_PDEF_BONUS = 4;

// Mind Tendrils (Tommy): is this combatant under Mind Tendrils RIGHT NOW?
// The turn-deadline shape of isPuffedUp/isFrostVeiled/isRimed, but the
// deadline (battle.tendrilsUntil) is set to turnNumber + 2 at use (a HIT,
// only): the effect holds while the current turn number is still <= the
// deadline — through the opponent's next turn AND the user's own next
// turn — and drops at the END of the user's next turn (Tommy).
// `who` follows the same shape as the other deadline helpers.
function isTendrilled(who) {
  if (!battle) return false;
  void who; // the deadline is shared — both sides are "under tendrils"
  const deadline = battle.tendrilsUntil || 0;
  return deadline > 0 && (battle.turnNumber || 0) <= deadline;
}

// Mind Tendrils' bonus (Tommy): ±2 to Special Attack while the effect
// holds — −2 on the target, +2 on the user (battle.tendrilsBy records
// which side used the move; read-time, like the other buffs — the stat
// itself is never mutated). 0 when the effect does not hold.
const TENDRILS_SATK_DELTA = 2;
function tendrilsDelta(who) {
  if (!battle || !isTendrilled(who)) return 0;
  return isPlayerSide(who) === (battle.tendrilsBy === "enemy" ? false : true)
    ? TENDRILS_SATK_DELTA : -TENDRILS_SATK_DELTA;
}

// The hit-roll defense stats (Tommy): the defender rolls with its Defense
// stat PLUS the Puff Up bonus (+2) while it is puffed up, plus Rime Charge's
// bonus (+4 Physical Defense) while its rime holds, plus Icicle Field's
// bonus (+4 Special Defense) while its icicle field holds. Same read-time
// rule as effectivePatk.
// Heat stacks (Tommy): the counter behind Heat's attack-stat buffs. Heat is
// Chill's opposite — each stack BUFFS +1 Physical Attack AND +1 Special
// Attack (effectivePatk / effectiveSatk read them, read-time like every
// other modifier). The defense stats are NOT touched.
function heatStacks(who) {
  if (!battle) return 0;
  const isPlayer = isPlayerSide(who);
  return isPlayer ? (battle.playerHeat || 0) : (battle.enemyHeat || 0);
}
// Corrode stacks (Tommy): the counter behind Gecko Spit's defense debuff.
// Each stack weighs on BOTH defense stats (effectivePdef / effectiveSdef
// read it, read-time like every other modifier — the stat itself is never
// mutated). Same side resolution as heatStacks; `who` may be "player"/
// "enemy" or the combatant object itself.
function acidStacks(who) {
  if (!battle) return 0;
  const isPlayer = isPlayerSide(who);
  return isPlayer ? (battle.playerAcid || 0) : (battle.enemyAcid || 0);
}
// Exposed stacks (Tommy): the counter behind Lightning Dive's self-applied
// defense debuff. Each stack weighs on BOTH defense stats (effectivePdef /
// effectiveSdef read it, read-time like every other modifier — the stat
// itself is never mutated), like Corrode. Unlike Corrode the stacks TICK:
// the exposed monster loses 1 stack at the beginning of its own turn (see
// startTurnSequence). Same side resolution as heatStacks; `who` may be
// "player"/"enemy" or the combatant object itself.
function exposedStacks(who) {
  if (!battle) return 0;
  const isPlayer = isPlayerSide(who);
  return isPlayer ? (battle.playerExposed || 0) : (battle.enemyExposed || 0);
}
// Armor stacks (Tommy): the counter behind Shell Smash's damage reduction.
// Each stack shaves 1 damage off every ENEMY ATTACK that hits the combatant
// (calcDamage reads it, flat after resistance). Status damage (the poison,
// burn and drown ticks) is NOT reduced — those bypass calcDamage and use
// applyResist directly. Same side
// resolution as heatStacks; `who` may be "player"/"enemy" or the combatant
// object itself (calcDamage passes the defender object).
function armorStacks(who) {
  if (!battle) return 0;
  const isPlayer = isPlayerSide(who);
  return isPlayer ? (battle.playerArmor || 0) : (battle.enemyArmor || 0);
}
function effectivePdef(who) {
  const base = who ? (who.pdef || 0) : 0;
  // Corrode (Tommy): each Corrode stack ALSO reduces Physical Defense by 1
  // (read-time, like the Tangle/Chill attack penalties — never mutated).
  return base
    + (who && isPuffedUp(who) ? PUFF_DEF_BONUS : 0)
    + (who && isRimed(who) ? RIME_PDEF_BONUS : 0)
    - (who ? acidStacks(who) : 0)
    // Exposed (Tommy): each Exposed stack ALSO reduces Physical Defense by 1
    // (read-time, like Corrode — never mutated).
    - (who ? exposedStacks(who) : 0);
}
function effectiveSdef(who) {
  const base = who ? (who.sdef || 0) : 0;
  // Corrode (Tommy): each Corrode stack ALSO reduces Special Defense by 1.
  return base
    + (who && isPuffedUp(who) ? PUFF_DEF_BONUS : 0)
    + (who && isFrostVeiled(who) ? FROST_SDEF_BONUS : 0)
    - (who ? acidStacks(who) : 0)
    // Exposed (Tommy): each Exposed stack ALSO reduces Special Defense by 1.
    - (who ? exposedStacks(who) : 0);
}

// ---- HIT-ROLL STAT MODIFIER BREAKDOWN (Tommy) ----
//
// ONE generic shape for every stat shown on the attack/defense roll screen:
// whenever a buff or debuff modifies the stat, the number becomes
// interactive (hover desktop / tap-click mobile) and shows the calculation,
// one line per entry —
//   Base: 13
//   Puffed Up +2
//   Total: 15
// New buffs/debuffs register here and EVERY affected stat line picks the
// tip up automatically — no per-move wiring.

// The stat modifiers one combatant currently carries, for the roll screen.
// Returns an array of {name, delta} in display order (empty when nothing
// modifies the stat — the plain number stands on its own, no tip).
// KNOWN MODIFIERS:
//   • Puffed Up — +2 to BOTH defense stats while the puff holds (buff);
//   • Rime Charge — +4 Physical Defense while the rime holds (buff);
//   • Icicle Field — +4 Special Defense while the field holds (buff);
//   • Tangle — −1 Physical Attack per Tangle stack (debuff);
//   • Chill — −1 Physical Attack AND −1 Special Attack per Chill stack (debuff);
//   • Heat — +1 Physical Attack AND +1 Special Attack per Heat stack (buff);
//   • Corrode — −1 Physical Defense AND −1 Special Defense per Corrode stack (debuff);
//   • Exposed — −1 Physical Defense AND −1 Special Defense per Exposed stack (debuff, ticks);
//   • Tendrils — +2 Special Attack for the Mind Tendrils user, −2 Special
//     Attack for its target, while the effect holds (buff/debuff).
// Add future buffs/debuffs here.
function statModifierLines(who, statKey) {
  const lines = [];
  if (!battle || !who) return lines;
  // Puff Up: +2 Physical Defense / +2 Special Defense while puffed up.
  if ((statKey === "pdef" || statKey === "sdef") && isPuffedUp(who)) {
    lines.push({ name: "Puffed Up", delta: PUFF_DEF_BONUS });
  }
  // Rime Charge: +4 Physical Defense while the rime holds.
  if (statKey === "pdef" && isRimed(who)) {
    lines.push({ name: "Rime Charge", delta: RIME_PDEF_BONUS });
  }
  // Icicle Field: +4 Special Defense while the icicle field holds.
  if (statKey === "sdef" && isFrostVeiled(who)) {
    lines.push({ name: "Icicle Field", delta: FROST_SDEF_BONUS });
  }
  // Tangle: −1 Physical Attack per stack (effectivePatk already applies it).
  if (statKey === "patk") {
    const isPlayer = isPlayerSide(who);
    const web = isPlayer ? (battle.playerWeb || 0) : (battle.enemyWeb || 0);
    if (web > 0) lines.push({ name: "Tangle", delta: -web });
  }
  // Chill: −1 Physical Attack AND −1 Special Attack per stack (the effective
  // helpers already apply it — this feeds the roll-screen breakdown only).
  if (statKey === "patk" || statKey === "satk") {
    const isPlayer = isPlayerSide(who);
    const chill = isPlayer ? (battle.playerChill || 0) : (battle.enemyChill || 0);
    if (chill > 0) lines.push({ name: "Chill", delta: -chill });
  }
  // Heat: +1 Physical Attack AND +1 Special Attack per stack (the effective
  // helpers already apply it — this feeds the roll-screen breakdown only).
  if (statKey === "patk" || statKey === "satk") {
    const heat = heatStacks(who);
    if (heat > 0) lines.push({ name: "Heat", delta: heat });
  }
  // Corrode: −1 Physical Defense AND −1 Special Defense per stack (the
  // effective helpers already apply it — this feeds the roll-screen
  // breakdown only).
  if (statKey === "pdef" || statKey === "sdef") {
    const acid = acidStacks(who);
    if (acid > 0) lines.push({ name: "Corrode", delta: -acid });
  }
  // Exposed: −1 Physical Defense AND −1 Special Defense per stack (the
  // effective helpers already apply it — this feeds the roll-screen
  // breakdown only).
  if (statKey === "pdef" || statKey === "sdef") {
    const exposed = exposedStacks(who);
    if (exposed > 0) lines.push({ name: "Exposed", delta: -exposed });
  }
  // Tendrils (Tommy): +2 Special Attack for the Mind Tendrils user, −2
  // Special Attack for its target (effectiveSatk already applies both —
  // this feeds the roll-screen breakdown only). tendrilsDelta decides
  // which side of the effect a combatant is on.
  if (statKey === "satk" && tendrilsDelta(who) !== 0) {
    lines.push({ name: "Tendrils", delta: tendrilsDelta(who) });
  }
  return lines;
}

// Builds the tip payload for one hit-roll stat line: the base number plus
// every modifier line, ending in the Total. Returns null when nothing
// modifies the stat (the plain number renders, no tip).
//   hitStatBreakdownLines(who, "pdef", 15)
//   → ["Base: 13", "Puffed Up +2", "Total: 15"]
function hitStatBreakdownLines(who, statKey, total) {
  const mods = statModifierLines(who, statKey);
  if (!mods.length) return null;
  const base = total - mods.reduce((s, m) => s + m.delta, 0);
  const lines = [`Base: ${base}`];
  for (const m of mods) {
    lines.push(`${m.name} ${m.delta >= 0 ? "+" : "−"}${Math.abs(m.delta)}`);
  }
  lines.push(`Total: ${total}`);
  return lines;
}

// The hit-roll stat line (Tommy): "<label> <value>" under each monster's
// name. When `breakdownLines` is passed (a buff or debuff modifies the stat),
// the VALUE becomes interactive — the same .stat-brk tip shape the detail
// popups use: hovering (desktop) or clicking/tapping (mobile) shows how the
// number is calculated, one line per entry (see hitStatBreakdownLines).
function hitStatLine(sel, label, value, breakdownLines) {
  const el = $(sel);
  el.innerHTML = "";
  el.appendChild(document.createTextNode(`${label} `));
  if (breakdownLines) {
    // Interactive breakdown value: the .stat-brk span rides the shared
    // wireMutationTags tip (hover + tap/click) — its payload is the
    // newline-separated sum lines.
    const s = document.createElement("span");
    s.className = "stat-brk";
    s.dataset.statBreakdown = breakdownLines.join("\n");
    s.textContent = String(value);
    el.appendChild(s);
  } else {
    const b = document.createElement("span");
    b.className = "initiative-speed-num";
    b.textContent = String(value);
    el.appendChild(b);
  }
}

// The damage preview (Tommy): above the "Roll for Attack" button, what
// the attack would deal IF it hits. Damage is deterministic (no variance),
// so the preview is exact: base power, modified by the defender's
// resistance for this attack (Physical-category moves use Physical
// Resistance, everything else the move's type — §6), then the final
// number. Fixed-damage moves have no power to modify, so the preview is
// hidden for them entirely.
function damagePreviewHtml(actor, target, move, isPlayer, landedFlag) {
  if (!move || move.power === 0) return ""; // fixed-damage moves: no preview
  // Same label the hit's resistance feedback uses: "physical" is a
  // resistance key, not a game type.
  const resKey = resistanceFor(move);
  const resName = resKey === "physical" ? "Physical"
    : TYPES[resKey] ? TYPES[resKey].name : resKey;
  // "in a tag" (Tommy): the resistance's name wears the game's badge pill,
  // exactly like the tags in the move textbox — the physical key has no
  // type of its own, so it reuses the attack-category badge (👊 Physical,
  // .cat-physical — the same pill the stat popups use); the 8 real types
  // reuse their element badge.
  const resTag = resKey === "physical"
    ? catBadgeHtml("Physical")
    : TYPES[resKey]
      ? `<span class="type-badge type-${resKey}">${TYPES[resKey].emoji} ${TYPES[resKey].name}</span>`
      : `<span class="type-badge">${resName}</span>`;
  const r = target.res ? (target.res[resKey] || 0) : 0;
  // The sign matters (Tommy): a NEGATIVE resistance (damage taken increased)
  // must read "-10%", not "10%" — it is shown as-is; zero still shows 0%.
  const resText = `${r}%`;
  // The resistance's effect is coloured like the log totals: positive
  // resistance (damage reduced) is good for the defender — red; negative
  // (damage increased) helps the attacker — green. Zero stays gold.
  const resCls = r > 0 ? " lose" : r < 0 ? " win" : "";
  let final = calcDamage(actor, target, move);
  // Charge burst (Tommy): Charge Up's stored-charge bonus rides the preview
  // too — when the attack's user already carries enough Charge stacks to
  // SPEND, the preview adds the flat bonus and says so on its own line (the
  // +1 gain of THIS use happens on the roll and can tip the counter over).
  let chargeBonus = 0;
  if (move.chargeSpend && battle) {
    const side = isPlayer ? "player" : "enemy";
    if ((battle[side + "Charge"] || 0) >= move.chargeSpend) chargeBonus = move.chargeBonus || 0;
  }
  final += chargeBonus;
  // Line labels (Tommy): "Base Power" wears the GREEN accent (.dmg-k-power),
  // the "Enemy's … Resistance" label wears RED (.dmg-k-res) — in the PLAYER'S
  // attack the resistance belongs to the enemy. In the ENEMY's attack popup
  // (Tommy) the colours flip: "Base Power" wears RED and the resistance line
  // reads "Your monster's … Resistance" in GREEN — the resistance belongs to
  // the player's defending monster there. The final line reads "Damage on
  // success" in the player's attack; once a hit has LANDED (landed: true) it
  // becomes a bold "DAMAGE DEALT" whose number wiggles (.dmg-final-landed in
  // style.css) to draw the eye to the damage: RED when the ENEMY struck the
  // player, GREEN when the PLAYER struck the enemy — the number stays the
  // same bold red in both cases.
  const enemyAttacking = !isPlayer;
  const powerCls = enemyAttacking ? "dmg-k-power-red" : "dmg-k-power";
  const resLabelCls = enemyAttacking ? "dmg-k-res-green" : "dmg-k-res";
  const resOwner = enemyAttacking ? "Your monster's" : "Enemy's";
  const landed = !!landedFlag;
  const finalLine = landed
    ? `<div class="dmg-preview-line dmg-final dmg-final-landed ${enemyAttacking ? "landed-enemy" : "landed-player"}"><span class="dmg-preview-k">TOTAL DAMAGE</span> <b class="dmg-preview-final dmg-wiggle">${final}</b></div>`
    : `<div class="dmg-preview-line dmg-final"><span class="dmg-preview-k">Damage on success</span> <b class="dmg-preview-final">${final}</b></div>`;
  const chargeLine = chargeBonus
    ? `<div class="dmg-preview-line"><span class="dmg-preview-k">Charge Burst</span> <b class="dmg-preview-num">+${chargeBonus}</b></div>`
    : "";
  return `
    <div class="dmg-preview-line"><span class="dmg-preview-k ${powerCls}">Base Power</span> <b class="dmg-preview-num">${move.power}</b></div>
    <div class="dmg-preview-line"><span class="dmg-preview-k ${resLabelCls}">${resOwner} ${resTag} Resistance</span> <b class="dmg-preview-num${resCls}">${resText}</b></div>
    ${chargeLine}
    ${finalLine}`;
}

// "Total: <stat + roll>" under each side's stats (same shape as the
// initiative totals): green (.win) on the attacking side, red (.lose) on
// the defending one.
function showHitRollTotal(sel, total, win) {
  const el = $(sel);
  el.innerHTML = "";
  el.appendChild(document.createTextNode("Total: "));
  const b = document.createElement("span");
  b.className = win ? "initiative-total-num win" : "initiative-total-num lose";
  b.textContent = String(total);
  el.appendChild(b);
  el.classList.remove("hidden");
}

// Opens the hit-roll popup for one attack (Tommy): who is attacking whom,
// with which move, and both sides' stats — the dice are NOT shaken yet.
// The green "Roll for Attack" button waits for the player; clicking it
// runs performHitRollPhase (shake, land, totals) and then the popup stays
// open until "Continue" closes it. Before the roll a red ✕ (Tommy) lets the
// player bail out entirely — the attack never happens and its energy is
// not spent. Returns the info the roll phase needs.
function openHitRollPopup(actor, target, move, isPlayer) {
  const actorName = actor.name || actor.id;
  const targetName = target.name;
  const hs = hitStatsFor(move);
  // Tangle (Tommy): a Physical attacker rolls with its patk MINUS its Tangle
  // stacks (effectivePatk); the stat is unchanged outside combat.
  // Chill (Tommy): a chilled monster rolls with its attack MINUS its Chill
  // stacks on BOTH categories — Physical via effectivePatk, Special via
  // effectiveSatk (each Chill stack is a −1 to both attack stats).
  // Daze (Tommy): a dazed monster rolls its ATTACK with a −1 modifier per
  // Daze stack — either category, applied on TOP of the effective stat
  // (the stats themselves are never changed): the attacker's roll total is
  // simply reduced by its Daze stacks (read right after, see atkDazePenalty).
  const atkStat = battle && move.cat !== "Special"
    ? effectivePatk(isPlayer ? "player" : "enemy")
    : battle && move.cat === "Special"
    ? effectiveSatk(isPlayer ? "player" : "enemy")
    : (actor[hs.atk] ?? actor.atk ?? 0);
  // The attacker's Daze penalty (Tommy): how many Daze stacks the ATTACKING
  // side currently carries — subtracted from its attack roll total, on both
  // categories. 0 outside the battle view (the roll phase runs everywhere,
  // but only a live battle can carry the debuff).
  const atkDazePenalty = battle
    ? (isPlayer ? (battle.playerDaze || 0) : (battle.enemyDaze || 0))
    : 0;
  // Puff Up (Tommy): a puffed-up defender rolls its defense with the +2
  // bonus — Physical Defense or Special Defense, per the move's category.
  const defStat = (hs.def === "pdef" ? effectivePdef(target)
    : hs.def === "sdef" ? effectiveSdef(target)
    : (target[hs.def] ?? target.def ?? 0));
  // Stat modifier tips (Tommy): EVERY stat on the roll screen routes through
  // the ONE generic breakdown (hitStatBreakdownLines) — whatever buff or
  // debuff modifies the stat (Puffed Up +2 defense, Tangle −1 patk per stack,
  // future effects alike) turns the number into a hover/tap calculation:
  // "Base: n / <modifier> ±n / Total: n". Null when nothing modifies the
  // stat — the plain number stands on its own.
  // (Daze does NOT ride the stat breakdown (Tommy): Daze modifies the
  // ATTACK ROLL, not the stat — the breakdown tip stays the stat's own
  // calculation, and the dazed total simply lands lower on the roll.)
  const atkBreakdownLines = battle
    ? hitStatBreakdownLines(isPlayer ? "player" : "enemy", hs.atk, atkStat)
    : null;
  const defBreakdownLines = battle
    ? hitStatBreakdownLines(target, hs.def, defStat)
    : null;
  // The same category badge as every other move display (§4): 👊 Physical /
  // ✨ Special. (catBadgeHtml is a function declaration — hoisted, so using
  // it up here is safe even though it is defined further down.)
  const catBadge = catBadgeHtml(move.cat);
  // The roll phase is a no-op outside the battle view (stat popups and the
  // like have no arena to draw in) — still rolls, just never shows.
  const inArena = !!battle && $("#battle-view") &&
    !$("#battle-view").classList.contains("hidden");
  const shown = inArena;
  if (shown) {
    const ov = $("#hitroll-overlay");
    const titleEl = $("#hitroll-title");
    // The sub line is the SAME textbox for BOTH attacks (Tommy): the move
    // shown in a box — the same textbox look as the combat move-select
    // buttons: move name on its own line, then the elemental + category
    // tags, then the same "Power N · Cost …" meta line (.mp yellow / .mc
    // green) as the battle buttons. The old "A → B · Move" line was
    // replaced: the attacker/defender rows below already say who.
    // The TITLE (Tommy): the neutral "🎲 Hit Roll" title was removed —
    // the player's own popup has no title at all, the red "Enemy Attack"
    // title stays for the enemy's.
    titleEl.textContent = isPlayer ? "" : "Enemy Attack";
    titleEl.classList.toggle("enemy", !isPlayer);
    titleEl.classList.toggle("hidden", isPlayer);
    // The meta line comes from the SHARED helper (moveMetaLineHtml) — the
    // exact string the combat buttons, the stat popup and the booster chooser
    // render, so every move box reads identically.
    const metaText = moveMetaLineHtml(move);
    // Flavor text (Tommy): a short line under the "Power N · Cost …" meta
    // line, only when the move defines `flavor` — space for it is now in
    // place for more moves to follow (Leaf Claw first).
    const flavorHtml = move.flavor
      ? `<span class="mv-flavor">${move.flavor}</span>`
      : "";
    // The Puff Up rule line (Tommy): moves carrying `rules` get the same
    // clickable/hoverable "Puff Up" line here as on the combat move button
    // — the delegated #mut-tip handler (wireMutationTags) covers the popup.
    $("#hitroll-sub").innerHTML =
      `<span class="hitroll-move-box"><span class="mv-name${move.type ? " mv-type-" + move.type : ""}">${move.name}</span> ${moveTypeTag(move)} ${catBadge}<span class="mt">${metaText}</span>${moveRuleLineHtml(move)}${flavorHtml}</span>`;
    // Ranch monsters carry no `emoji` of their own (only wild monsters and
    // the Training Slime do) — fall back to the species emoji, otherwise
    // the player's own monster shows the 👾 fallback in every hit roll.
    const combatantEmoji = (c) =>
      c.emoji || (c.speciesId ? specById(c.speciesId).emoji : null);
    // Owner colors (Tommy): the player's monster name is always GREEN and
    // the enemy's monster name is always RED — whichever side attacks or
    // defends, in both popups. The enemy is identified by battle.enemy (the
    // Training Slime has speciesId null, so species presence cannot tell).
    const isFoe = (c) => battle && c === battle.enemy;
    const paintName = (sel, name, c) => {
      const el = $(sel);
      el.textContent = name;
      // Set BOTH classes explicitly — the popup element is reused between
      // attacks, so a stale class from a previous popup would linger.
      el.classList.toggle("enemy", isFoe(c));
      el.classList.toggle("player", !isFoe(c));
    };
    // The HP under each name (Tommy): the same "hp / maxHp" text as the
    // arena HP bars, so the player can read both monsters' health right in
    // the attack popup. The text OVERLAYS a thin HP bar (Tommy): the fill
    // behind it is set to the same fraction as the arena bars, and turns
    // red below 35% — the .hpfill.low threshold.
    const paintHp = (sel, c) => {
      const pct = Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100));
      $(sel).textContent = `HP ${Math.round(c.hp)} / ${c.maxHp}`;
      const fill = $(sel + "-fill");
      fill.style.width = pct + "%";
      fill.classList.toggle("low", pct < 35);
    };
    // Side-by-side layout (Tommy): the popup mirrors the combat arena —
    // the PLAYER's monster always stands on the LEFT, the ENEMY on the
    // RIGHT — whichever side is attacking or defending.
    const leftC = isPlayer ? actor : target;
    const rightC = isPlayer ? target : actor;
    // Owner colors on the side panels (Tommy): the player's monster column
    // ALWAYS gets the green border, the enemy's ALWAYS the red one — the
    // name colors below already follow the owner, and the box border does
    // too. Both classes are set explicitly — the popup element is reused
    // between attacks.
    $("#hitroll-left-side").classList.toggle("enemy", isFoe(leftC));
    $("#hitroll-left-side").classList.toggle("player", !isFoe(leftC));
    $("#hitroll-right-side").classList.toggle("enemy", isFoe(rightC));
    $("#hitroll-right-side").classList.toggle("player", !isFoe(rightC));
    // Role icons (Tommy): ⚔️ marks the ATTACKER's column, 🛡️ the DEFENDER's —
    // each centred above its monster in the gap between the move textbox and
    // the monster rows. The attacker is ALWAYS the actor: left when the
    // player attacks, right when the enemy attacks.
    $("#hitroll-left-role").textContent = isPlayer ? "⚔️" : "🛡️";
    $("#hitroll-right-role").textContent = isPlayer ? "🛡️" : "⚔️";
    // Attack-direction arrow (Tommy): the ➤ in the gap between the two
    // role icons ALWAYS points FROM the attacker TO the defender — right
    // when the player attacks (attacker LEFT), flipped LEFT when the enemy
    // attacks (attacker RIGHT). Both classes are set explicitly — the
    // popup element is reused between attacks.
    $("#hitroll-arrow").classList.toggle("flip", !isPlayer);
    $("#hitroll-left-emoji").textContent = combatantEmoji(leftC) || "🐣";
    paintName("#hitroll-left-name", leftC.name || leftC.id, leftC);
    paintHp("#hitroll-left-hp", leftC);
    $("#hitroll-right-emoji").textContent = combatantEmoji(rightC) || "👾";
    paintName("#hitroll-right-name", rightC.name || rightC.id, rightC);
    paintHp("#hitroll-right-hp", rightC);
    hitStatLine("#hitroll-left-stat", isPlayer ? hs.label : hs.defLabel, isPlayer ? atkStat : defStat,
      isPlayer ? atkBreakdownLines : defBreakdownLines);
    hitStatLine("#hitroll-right-stat", isPlayer ? hs.defLabel : hs.label, isPlayer ? defStat : atkStat,
      isPlayer ? defBreakdownLines : atkBreakdownLines);
    // The damage preview (Tommy): power → resistance → final damage, above
    // the roll button. Hidden for fixed-damage moves (no power to modify).
    const dp = $("#hitroll-damage-preview");
    const preview = damagePreviewHtml(actor, target, move, isPlayer, false);
    if (preview) {
      dp.innerHTML = preview;
      dp.classList.remove("hidden");
    } else {
      dp.innerHTML = "";
      dp.classList.add("hidden");
    }
    // Face-down dice: the roll has not started yet (Tommy) — they only
    // shake once the player presses "Roll for Attack". The gold "+" hint
    // (Tommy) sits BEFORE the pair ("+ 🎲 🎲"): it tells the player that the
    // roll will be ADDED to the stat shown on the side. The idle dice carry
    // a slight "idle" shake (Tommy) hinting they WILL be rolled when the
    // attack is committed — full strength only once "Roll" is pressed.
    for (const side of ["left", "right"]) {
      $(`#hitroll-${side}-dice`).innerHTML =
        `<span class="dice-plus-hint">+</span>` +
        `<span class="dice idle">🎲</span><span class="dice idle">🎲</span>`;
      $(`#hitroll-${side}-total`).innerHTML = "";
      $(`#hitroll-${side}-total`).classList.add("hidden");
      // The Daze line (Tommy) is reset too — painted fresh below for the
      // ATTACKING side only, hidden when it carries no stacks.
      $(`#hitroll-${side}-daze`).innerHTML = "";
      $(`#hitroll-${side}-daze`).classList.add("hidden");
    }
    // The Daze modifier line (Tommy): "Daze −N" sits DIRECTLY UNDER the
    // ATTACKER's stat — and ONLY on the attacker's side (the attacker is
    // the actor: left when the player attacks, right when the enemy does).
    // Painted AFTER the reset loop above (which clears both slots on every
    // open, so a stale line from a previous attack can never linger). The
    // stacks were read at popup open (atkDazePenalty), so the line shows
    // the penalty the roll is about to carry; when the attacker carries no
    // Daze the line stays hidden — and once the end-of-turn tick drops the
    // stacks to 0, the NEXT popup simply has nothing to show.
    const atkSide = isPlayer ? "left" : "right";
    const dazeLine = $(`#hitroll-${atkSide}-daze`);
    // The "−N" stacks count is BOLD (Tommy), like the deciding numbers in
    // the roll column — the word "Daze" stays regular weight.
    dazeLine.innerHTML = atkDazePenalty > 0
      ? `Daze <b class="hitroll-daze-num">−${atkDazePenalty}</b>`
      : "";
    dazeLine.classList.toggle("hidden", !(atkDazePenalty > 0));
    // The VS divider (Tommy): reset to "VS" with the neutral gold rules —
    // it flips to "HITS" / "MISSES" once the dice land. Both the text AND
    // the state classes are set explicitly: the popup element is reused
    // between attacks.
    const vs = $("#hitroll-vs");
    vs.textContent = "VS";
    vs.classList.remove("win", "lose");
    $("#turn-banner").classList.add("hidden");
    // Buttons (Tommy): "Roll for Attack" is shown, "Continue" is not yet.
    // The red ✕ is shown ONLY for the player's own attack — the player can
    // still back out of it (and keep its energy) until the dice are
    // committed. For the ENEMY's attack the ✕ is hidden (Tommy): the turn
    // cannot be skipped — the only way out is rolling the attack.
    const rb = $("#btn-roll-attack");
    rb.disabled = false;
    rb.classList.remove("hidden");
    // The enemy's attack is the PLAYER'S defense (Tommy): the button reads
    // "Roll for Defense"; the player's own attack keeps "Roll for Attack".
    rb.textContent = isPlayer ? "Roll for Attack" : "Roll for Defense";
    // The box keeps its size (Tommy): a roll button left over from the
    // PREVIOUS attack is faded back in (.swap-out is removed), not
    // un-hidden with display:none — the popup's size never shifts.
    rb.classList.remove("swap-out");
    $("#btn-continue-attack").classList.add("hidden");
    const xb = $("#btn-cancel-attack");
    xb.disabled = false;
    xb.classList.toggle("hidden", !isPlayer);
    ov.classList.remove("hidden");
  }
  // actor/target ride along so the roll phase can rebuild the damage
  // preview when the enemy's hit lands (Tommy — "DAMAGE DEALT"). The daze
  // penalty (Tommy) rides along too: the roll phase subtracts it from the
  // ATTACKING side's total (the attacker's roll, either category).
  return { actorName, targetName, move, hs, atkStat, defStat, isPlayer, shown, actor, target, atkDazePenalty };
}

// The roll itself (Tommy): the "Roll for Attack" button is hidden as the
// dice start shaking, both 2d6 land on their faces, the totals appear
// (green attacker / red defender) and the outcome line shows — then the
// popup STAYS OPEN with the green "Continue" button until the player has
// read it. The dice are rolled exactly once, on this click, so a double
// click can never roll twice.
async function performHitRollPhase(info) {
  const { actorName, targetName, move, hs, atkStat, defStat, isPlayer, shown, actor, target, atkDazePenalty } = info;
  // The dice are being committed: the ✕ can no longer back out (Tommy) —
  // the energy is already spent the moment "Roll for Attack" was pressed.
  if (shown) {
    // The roll button and the ✕ go as the dice begin (Tommy). The roll
    // button fades OUT (.swap-out opacity) instead of display:none: it
    // keeps its box in the layout so the popup does not shift size when
    // "Continue" takes its place below.
    $("#btn-roll-attack").classList.add("swap-out");
    $("#btn-cancel-attack").classList.add("hidden");
  }
  // 1) Rolling: both dice shake together for the duration.
  // The dice-rattle sound plays the moment the roll starts (Tommy).
  playDiceRollSfx();
  if (shown) {
    // Fixed popup sides (Tommy): player LEFT, enemy RIGHT — the shake runs
    // on both slots regardless of who attacks.
    for (const side of ["left", "right"]) {
      $(`#hitroll-${side}-dice`).innerHTML =
        `<span class="dice rolling">🎲</span><span class="dice rolling">🎲</span>`;
    }
  }
  await wait(HITROLL_ROLL_MS);
  // 2) Both sides roll 2d6 and the dice settle on their faces.
  const aRoll = roll2d6();
  const dRoll = roll2d6();
  // The dice land on the fixed slots (Tommy): attacker LEFT when the
  // player attacks, attacker RIGHT when the enemy attacks.
  const aSide = isPlayer ? "left" : "right";
  const dSide = isPlayer ? "right" : "left";
  if (shown) {
    $(`#hitroll-${aSide}-dice`).innerHTML = initiativeDiceHtml(aRoll.faces, aRoll.total);
    $(`#hitroll-${dSide}-dice`).innerHTML = initiativeDiceHtml(dRoll.faces, dRoll.total);
  }
  // 3) Totals: stat + roll. Attacker >= defender HITS (ties hit — Tommy).
  // Daze (Tommy): a dazed ATTACKER rolls with a −1 modifier per Daze stack
  // on its attack total (either category — the penalty was read at popup
  // open; the stat lines and the breakdown tip already showed it).
  const aTotal = atkStat + aRoll.total - (atkDazePenalty || 0);
  const dTotal = defStat + dRoll.total;
  const hit = aTotal >= dTotal;
  if (shown) {
    // The totals land under the same fixed slots as the dice (Tommy).
    showHitRollTotal(`#hitroll-${aSide}-total`, aTotal, hit);
    showHitRollTotal(`#hitroll-${dSide}-total`, dTotal, !hit);
    // The VS divider (Tommy): flips from "VS" to "HITS" / "MISSES" with the
    // good-for-player / bad-for-player coloring: GREEN (.win) when good for
    // the player, RED (.lose) when bad. The enemy's hit is bad for the
    // player (red), the enemy's miss is good (green) — and vice versa for
    // the player's own attack. The old "ATTACK hits/misses ENEMY" outcome
    // line was REMOVED (Tommy) — the HITS/MISSES divider now carries the
    // result on its own; the battle log keeps its own outcome line.
    // Green when GOOD for the player, RED when bad — same perspective rule
    // the removed outcome line used.
    const outcomeCls = hit
      ? (isPlayer ? "win" : "lose")
      : (isPlayer ? "lose" : "win");
    const vsEl = $("#hitroll-vs");
    // The result word wiggles in (Tommy): it lives in a fresh .vs-wiggle
    // span, so the wiggle animation restarts on every roll — the plain
    // "VS" reset keeps no span around between attacks.
    const vsWord = document.createElement("span");
    vsWord.className = "vs-wiggle";
    // (Tommy): the result words read "HIT" / "MISS" (singular).
    vsWord.textContent = hit ? "HIT" : "MISS";
    vsEl.textContent = "";
    vsEl.appendChild(vsWord);
    vsEl.classList.toggle("win", outcomeCls === "win");
    vsEl.classList.toggle("lose", outcomeCls === "lose");
    // The hit LANDED (Tommy): the preview's final line switches from
    // "Damage on success" to a bold "DAMAGE DEALT" — the number wiggles
    // (.dmg-wiggle) to draw the eye to the damage: RED "DAMAGE DEALT" when
    // the enemy struck the player, GREEN when the player struck the enemy.
    // The preview is rebuilt with landed: true on the hit.
    if (hit && move.power > 0) {
      const dp = $("#hitroll-damage-preview");
      dp.innerHTML = damagePreviewHtml(actor, target, move, isPlayer, true);
    }
  }
  // Hit-roll outcome sting (Tommy): as soon as the result is on screen, play
  // the hit-roll's OWN result pair — a quick bright "pip!" when it is GOOD
  // for the player — the player's attack HITS, or the enemy's attack MISSES
  // — otherwise a short flat "bwop". Deliberately NOT the initiative
  // flourish/sigh (those belong to the initiative roll alone): the old
  // shared sting made "my attack hits" and "the robot misses me" sound
  // identical.
  if (hit === isPlayer) playHitRollWinSfx();
  else playHitRollLoseSfx();
  logHitRoll(actorName, targetName, move, hs, aRoll, dRoll, atkStat, defStat, aTotal, dTotal, hit, isPlayer, atkDazePenalty || 0);
  // 4) The result stays on screen until the player reads it: the green
  // "Continue" button takes the place of the roll button (Tommy).
  if (shown) {
    const cb = $("#btn-continue-attack");
    cb.disabled = false;
    cb.classList.remove("hidden");
  }
  return hit;
}

// One attack end-to-end (Tommy): open the popup, wait for the green
// "Roll for Attack" button, shake and land the dice, then wait for
// "Continue" before closing. Resolves with whether the attack hits, or
// with null when the player backs out with the red ✕ BEFORE the dice are
// rolled — a cancelled attack happens at no cost (no energy spent, no
// damage, no turn action). Outside the battle view there is nothing to
// click, so the roll runs straight through with no popup.
function performHitRoll(actor, target, move, isPlayer, onCommit) {
  const info = openHitRollPopup(actor, target, move, isPlayer);
  // onCommit fires exactly ONCE, on the commit (Tommy): the "Roll for
  // attack" click, right before the dice shake. The no-popup path (outside
  // the battle view) commits immediately. Backing out with the ✕ before
  // the commit never fires it — the caller's energy stays untouched.
  if (!info.shown) {
    if (onCommit) onCommit();
    return performHitRollPhase(info);
  }
  return new Promise((resolve) => {
    // "Roll for Attack": the dice begin — the rest of the turn continues
    // once "Continue" has closed the popup. The handlers guard themselves
    // (one roll, one close) so a double click can never double-fire.
    // The ✕ cancels ONLY while the dice are still waiting: pressing it
    // resolves null (the caller refunds the energy and stands the move
    // down); once the dice are rolling the ✕ is gone and "Continue"
    // closes the popup as before.
    let resolved = false;
    let continueWired = false;
    const closeRoll = () => {
      if (resolved) return;
      resolved = true;
      $("#hitroll-overlay").classList.add("hidden");
      resolve(info.hit);
    };
    const doRoll = async () => {
      if (rolling || resolved) return; // one roll per attack, ever
      rolling = true;
      if (onCommit) onCommit(); // the energy is spent HERE — on commit only
      info.hit = await performHitRollPhase(info);
      rolling = false;
      continueWired = true; // "Continue" now works from this click onward
    };
    let rolling = false;
    // The ✕ handler, the outside-tap handler and the regression-test hook
    // share ONE guard: a cancel only ever counts while the dice are still
    // WAITING to be rolled — pressing it backs the player out for free.
    // Once "Roll for Attack" has been pressed the roll is committed and the
    // ✕ is hidden: from then on the ONLY way out of the popup is Continue
    // (Tommy) — neither the ✕ nor an outside tap can take the attack back.
    // (The guard keys off the ✕'s VISIBILITY, not the rolling flag: rolling
    // is false again the moment the dice land, but the popup must stay
    // uncancellable until Continue is clicked.) The enemy's attack can NEVER
    // be cancelled either: its ✕ is hidden, so this guard refuses.
    const tryCancel = () => {
      if (!isPlayer || resolved) return; // enemy attack: no bail-out
      if ($("#btn-cancel-attack").classList.contains("hidden")) return; // committed
      resolved = true;
      $("#btn-cancel-attack").classList.add("hidden");
      $("#hitroll-overlay").classList.add("hidden");
      resolve(null); // null = the player backed out — no attack, no cost
    };
    $("#btn-roll-attack").addEventListener("click", () => { doRoll(); });
    $("#btn-continue-attack").addEventListener("click", () => {
      if (!continueWired) return;
      // Miss sting on the Continue click (Tommy, 2026-12-24): a playful
      // deflating "wah-peep" — but ONLY when the attack MISSED. A landed
      // hit keeps the popup silent here (the airy "fwip" already fired
      // when the HP dropped, in execMove).
      if (info.hit === false) playAttackMissSfx();
      closeRoll();
    });
    $("#btn-cancel-attack").addEventListener("click", () => { tryCancel(); });
    // Regression-test hooks: the node tests call these directly to simulate
    // the player's clicks (the real browser clicks fire these handlers).
    // cancel() runs the SAME tryCancel the ✕ button fires.
    globalThis.__hitRollClick = { roll: doRoll, cont: () => { if (continueWired) closeRoll(); }, cancel: tryCancel };
  });
}

// The hit roll in the battle log (Tommy): one line per roll in the SAME
// style as the initiative lines — dice faces and the stat gold, the TOTAL
// bold and coloured by side (green attacker / red defender) — then the
// outcome as its own line, colored by PLAYER luck (Tommy): "MONSTER's
// ATTACK hits/misses ENEMY" green in the player's attack and red in the
// enemy's — and a MISS flips it (the enemy's miss is a good dodge, green).
function logHitRoll(actorName, targetName, move, hs, aRoll, dRoll, atkStat, defStat, aTotal, dTotal, hit, isPlayer, atkDazePenalty) {
  const faces = (r) => DICE_FACES[r.faces[0]] + DICE_FACES[r.faces[1]] + " = " + r.total;
  // The [Enemy] tag comes from the same flag execMove already uses — the
  // header reads "ATTACKER uses MOVE on TARGET", so the tag only marks the
  // enemy's strike.
  const prefix = isPlayer ? "" : ENEMY_LOG_TAG + " ";
  const total = (v, win) => `<b class="log-total ${win ? "win" : "lose"}">${v}</b>`;
  const rollLine = (who, r, label, stat, t, win, modifier) =>
    `${who} rolled ${LOG_GOLD(faces(r))} + ${label} ${LOG_GOLD(stat)}` +
    // Daze (Tommy): a dazed attacker's line shows the −N Daze modifier so
    // the equation stays honest (dice + stat − N = total).
    (modifier > 0 ? ` − ${LOG_GOLD(modifier)} Daze` : "") +
    ` = ${total(t, win)}`;
  // Plain sentence header (Tommy): "Puddle uses Splash on Training Slime."
  battleLog(`${prefix}${actorName} uses ${move.name} on ${targetName}.`, "info");
  battleLog(rollLine(actorName, aRoll, hs.label, atkStat, aTotal, hit, atkDazePenalty || 0), "info");
  battleLog(rollLine(targetName, dRoll, hs.defLabel, defStat, dTotal, !hit), "info");
  // Green when GOOD for the player, RED when bad — the same perspective
  // rule the popup's HITS/MISSES divider uses: the player's hit is green,
  // the enemy's hit is red, and a miss flips it (the enemy's miss — a
  // dodge — is green for the player).
  const outcomeCls = hit
    ? (isPlayer ? "win" : "lose")
    : (isPlayer ? "lose" : "win");
  // The outcome names the attacker: "Hoot's Fiery Peck hits Cracklecone",
  // "Training Slime's Tackle misses Puddle" (Tommy).
  battleLog(`<span class="log-order ${outcomeCls}">${actorName}'s ${move.name} ${hit ? "hits" : "misses"} ${targetName}</span>`, "info");
}

// The dice area for one side after the roll: the two dice showing their
// faces + the equation "2 + 5 = 7".
function initiativeDiceHtml(faces, total) {
  return `<span class="dice rolled">${DICE_FACES[faces[0]]}</span>` +
    `<span class="dice rolled">${DICE_FACES[faces[1]]}</span>` +
    `<span class="initiative-total">${faces[0]} + ${faces[1]} = <b>${total}</b></span>`;
}

// The third line under each side's stats (Tommy): "Total: <Speed + dice
// roll>" — the number that decides who goes first. GREEN when that side
// wins the initiative (the player wins ties), RED when it loses. Built with
// textContent so nothing can inject HTML.
function showInitiativeTotal(sel, speed, rollTotal, win) {
  const el = $(sel);
  el.innerHTML = "";
  el.appendChild(document.createTextNode("Total: "));
  const b = document.createElement("span");
  b.className = win ? "initiative-total-num win" : "initiative-total-num lose";
  b.textContent = String(speed + rollTotal);
  el.appendChild(b);
  el.classList.remove("hidden");
}

// Green "Roll for Initiative" handler (wired once in init):
//   1. HIDE the button, shake the dice (rolling ~600ms);
//   2. land both 2d6 rolls visually (dice + equation);
//   3. add each roll to its monster's Speed, show the totals and compare —
//      higher total first, TIE → the player goes first;
//   4. REPLACE it with the green "Start battle" button (Tommy): the roll
//      button disappears as soon as the roll begins, and once the dice
//      land the Start-battle button takes its place. The result stays on
//      screen until the player clicks it — there is no auto-close delay;
//      the player decides when they have read the result.
async function onRollInitiative() {
  const myBattle = battle;
  if (!myBattle || myBattle.over || myBattle.initiativeRolled) return;
  myBattle.initiativeRolled = true;
  const btn = $("#btn-roll-initiative");
  btn.disabled = true;
  // The box keeps its size (Tommy): the roll button FADES out (.swap-out,
  // opacity — still in the layout) as "Start battle" takes its place in the
  // shared footer cell; the popup never shifts size between the two.
  btn.classList.add("swap-out");
  const pm = playerMon();
  const e = myBattle.enemy;
  // 1) Rolling: swap in face-down dice and shake, with the dice-rattle
  // sound starting the moment the roll begins (Tommy).
  playDiceRollSfx();
  for (const sel of ["#initiative-player-dice", "#initiative-enemy-dice"]) {
    const el = $(sel);
    el.innerHTML = `<span class="dice rolling">🎲</span><span class="dice rolling">🎲</span>`;
  }
  await wait(INITIATIVE_ROLL_MS);
  if (battle !== myBattle) return;
  // 2) The rolls land: the dice settle on their faces with the equations.
  const pRoll = roll2d6();
  const eRoll = roll2d6();
  $("#initiative-player-dice").innerHTML = initiativeDiceHtml(pRoll.faces, pRoll.total);
  $("#initiative-enemy-dice").innerHTML = initiativeDiceHtml(eRoll.faces, eRoll.total);
  // 3) Totals: roll + Speed. Higher goes first; on a tie the player does.
  const pTotal = (pm ? pm.spd : 0) + pRoll.total;
  const eTotal = (e.spd || 0) + eRoll.total;
  myBattle.playerFirst = pTotal >= eTotal;
  const pName = pm ? pm.name : "Your monster";
  // The third line under each side's stats: "Total: <Speed + roll>" (Tommy).
  // Green on the winning total, red on the losing one — on a tie the
  // player wins, so the player's total is green and the enemy's is red.
  showInitiativeTotal("#initiative-player-total", pm ? pm.spd : 0, pRoll.total, myBattle.playerFirst);
  showInitiativeTotal("#initiative-enemy-total", e.spd || 0, eRoll.total, !myBattle.playerFirst);
  const why = pTotal === eTotal
    ? `Same total — the player goes first.`
    : myBattle.playerFirst ? `${pName} has the higher total.` : `${e.name} has the higher total.`;
  const order = myBattle.playerFirst ? `${pName} goes first!` : `${e.name} goes first!`;
  // Only the order line stays at the bottom — the per-monster
  // "Name: spd + roll = total" lines were removed (Tommy); each side's
  // "Total:" line under its stats column already shows that number.
  const res = $("#initiative-result");
  // Only the order line shows in the popup (Tommy) — "Monster goes first!".
  // The "why" sentence (higher total / same total) stays in the battle log.
  // GREEN when the PLAYER's monster goes first, RED when the enemy does.
  res.innerHTML = `<div class="initiative-order ${myBattle.playerFirst ? "win" : "lose"}">${order}</div>`;
  res.classList.remove("hidden");
  // Park the roll details so "Start battle" can write the initiative log line.
  myBattle.initiativeRollInfo = {
    pName, pRoll, eRoll, pTotal, eTotal, why, order,
    pSpd: pm ? pm.spd : 0, eSpd: e.spd || 0, eName: e.name,
  };
  // Outcome sting (Tommy): as soon as the result is on screen, play a
  // victory flourish when the player goes first, or a defeat sound when
  // the enemy does.
  if (myBattle.playerFirst) playInitiativeWinSfx();
  else playInitiativeLoseSfx();
  // 4) Replace the (now hidden) roll button with the green "Start battle"
  // button — the popup STAYS open until the player clicks it (onStartBattle).
  const startBtn = $("#btn-start-battle");
  startBtn.disabled = false;
  startBtn.classList.remove("hidden");
}

// ---- Energy tutorial (training dummy fight only, Tommy) ----
//
// The dummy fight doubles as the tutorial for the energy economy: right
// after the Turn 1 banner and the gold energy-gain flash, Professor Herb
// pops up and explains the rule. The green Continue button dismisses her
// and the battle continues. Guarded per battle (energyTutorialShown) so it
// shows exactly once, and only against the Training Slime.
function energyTutorialLine(mon) {
  // One elemental type per monster in practice: its single typeLevels entry.
  const entry = Object.entries(mon.typeLevels || {})[0];
  if (!entry) return "";
  const [type, lvl] = entry;
  const t = TYPES[type];
  if (!t) return "";
  // Two paragraphs (Tommy), with inline highlights:
  //   • "Elemental Levels" in a rainbow glitter (.energy-tutorial-rainbow);
  //   • the monster's NAME in green;
  //   • "<emoji> Level N <Type>" as a type-badge pill (tab background, like
  //     the battle HUD badge — same .type-badge .type-<type> classes);
  //   • the "N <emoji> Energy" payoff in gold.
  return `<div>In combat, each monster gains energy at the start of its turn based its ` +
    `<span class="energy-tutorial-rainbow">Elemental Levels</span>.</div>` +
    `<div class="energy-tutorial-p2">Your <span class="energy-tutorial-name">${mon.name}</span> has ` +
    `<span class="type-badge type-${type}">${t.emoji} Level ${lvl} ${t.name}</span>, ` +
    `so it gets <span class="energy-tutorial-gold">${lvl} ${t.emoji} Energy</span> each turn.</div>`;
}

// Opens the tutorial popup and resolves on its Continue click. The overlay
// element only exists in the browser (the node tests stub it away), in which
// case this resolves immediately — the battle flow is never blocked.
function showEnergyTutorial(myBattle) {
  return new Promise((resolve) => {
    const overlay = $("#energy-tutorial-overlay");
    if (!overlay) { resolve(); return; }
    const mon = playerMon();
    const line = mon ? energyTutorialLine(mon) : "";
    if (!line) { resolve(); return; } // nothing to teach — skip the popup
    myBattle.energyTutorialShown = true;
    const lineEl = $("#energy-tutorial-line");
    if (lineEl) lineEl.innerHTML = line; // rich HTML: badge pill + green/gold spans
    const fig = $("#energy-tutorial-prof-fig");
    if (fig && !fig.innerHTML) fig.innerHTML = PROFESSOR_SVG;
    const btn = $("#btn-energy-tutorial-continue");
    const onContinue = () => {
      if (btn) btn.removeEventListener("click", onContinue);
      overlay.classList.add("hidden");
      resolve();
    };
    if (btn) btn.addEventListener("click", () => {
      onContinue();
      // Once Herb's message is dismissed, the starting-ability button GLOWS
      // (Tommy): the glow entices the player to click their move to proceed.
      glowStartingAbility();
    });
    playWelcomeSfx();
    overlay.classList.remove("hidden");
  });
}

// Starting-ability glow (Tommy): right after the energy tutorial's Continue
// click, the player's starting-ability move button (.move-grid .btn — every
// monster has exactly one starting move, COMBAT_MECHANICS.md §4) pulses a
// green "press me" glow until the move is actually clicked. renderBattle()
// rebuilds the buttons, so the class is re-applied in the player's turn
// branch of startTurnSequence (the tutorial pauses there until its Continue
// click, so re-renders in between never happen). The class is cosmetic only:
// the move stays fully clickable and the glow never gates the battle flow.
function glowStartingAbility() {
  const grid = $("#move-buttons");
  if (!grid) return;
  // The starting-ability button is the first .btn in the grid: every monster
  // carries exactly one starting move, and renderBattle() builds it first.
  // (Defensive: the node tests' DOM stubs hand out elements without
  // querySelector.)
  const btn = grid.querySelector && grid.querySelector(".btn");
  if (btn) btn.classList.add("ability-glow");
}

// Green "Start battle" handler (wired once in init): the player has read
// the initiative result. Closes the popup, logs how the opening order was
// decided, and starts the Turn 1 sequence. Guarded so a double click can
// never start the battle twice.
function onStartBattle() {
  const myBattle = battle;
  if (!myBattle || myBattle.over) return;
  if (!myBattle.initiativeRolled || myBattle.initiativeStarted) return;
  const info = myBattle.initiativeRollInfo;
  if (!info) return;
  myBattle.initiativeStarted = true;
  $("#btn-start-battle").disabled = true;
  $("#initiative-overlay").classList.add("hidden");
  // Epic fanfare (Tommy): the battle officially begins the moment the
  // player confirms the initiative result.
  playBattleStartSfx();
  // The initiative log records how the encounter's first turn order was
  // decided as a white "Initiative rolls:" header followed by THREE lines
  // (Tommy): one roll per monster, then the order —
  //   <Player> rolled ⚁⚄ = N  + Speed X  =  T
  //   <Enemy>  rolled ⚀⚁ = N  + Speed X  =  T
  //   <Monster> goes first!
  // The dice roll is shown as actual dice faces (the same unicode pips as
  // the initiative popup); the SUM stays a number. Styled like the popup:
  // muted text, key numbers gold. The dice faces and the Speed stat are
  // gold; each TOTAL is BOLD and colored by outcome
  // — GREEN (.log-total.win) on the winning total, RED (.log-total.lose) on
  // the losing one (on a tie the player wins, so the player's total is green)
  // — so the deciding side reads at a glance, before the order line. The
  // total is NOT gold-wrapped: its win/lose color IS the highlight. The
  // order sentence stays GREEN (player first) / RED (enemy first). The "why"
  // sentence (higher total / same total) was dropped from the log.
  // The roll block is introduced by a WHITE header (Tommy): "Initiative
  // rolls:" — .log-init-header forces the default text color, since the
  // roll lines below it are muted.
  battleLog("Initiative rolls:", "log-init-header");
  const totalHtml = (total, win) =>
    `<b class="log-total ${win ? "win" : "lose"}">${total}</b>`;
  battleLog(`${info.pName} rolled ${LOG_GOLD(DICE_FACES[info.pRoll.faces[0]] + DICE_FACES[info.pRoll.faces[1]] + " = " + info.pRoll.total)}` +
    ` + Speed ${LOG_GOLD(info.pSpd)} = ${totalHtml(info.pTotal, myBattle.playerFirst)}`, "info");
  battleLog(`${info.eName} rolled ${LOG_GOLD(DICE_FACES[info.eRoll.faces[0]] + DICE_FACES[info.eRoll.faces[1]] + " = " + info.eRoll.total)}` +
    ` + Speed ${LOG_GOLD(info.eSpd)} = ${totalHtml(info.eTotal, !myBattle.playerFirst)}`, "info");
  battleLog(`<span class="log-order ${myBattle.playerFirst ? "win" : "lose"}">${info.order}</span>`, "info");
  // NOTE: the per-turn energy-teaching battle-log line ("Energy: each monster
  // generates energy every turn…") was REMOVED (Tommy) — the energy economy
  // still shows via the under-chips hint and the stat-popup footer.
  renderBattle();
  const seq = startTurnSequence(1, playerMon()?.typeLevels, myBattle.enemy.typeLevels);
  myBattle.initiativeDone = seq;
}

// Logs the encounter-start speed comparison (Tommy): both monsters' Speed
// stats and how the starting turn order was decided, right after the
// "appears!" line. Higher Speed goes first; on a TIE the player goes first.
// NOTE: this helper is DEAD CODE — the encounter-opening order is written by
// the initiative roll (onRollInitiative), and since the alternating-turns
// restructure Speed no longer decides anything after the roll. Kept only as a
// reference; it is not called and no test asserts on it.
function logSpeedOrder(enemy) {
  const pm0 = playerMon();
  const pName = pm0 ? pm0.name : "Your monster";
  const pSpd = pm0 ? pm0.spd : 0;
  const eSpd = enemy.spd || 0;
  const why = eSpd > pSpd
    ? `${enemy.name} is faster.`
    : eSpd === pSpd
      ? "Same speed — the player goes first."
      : `${pName} is faster.`;
  const order = eSpd > pSpd ? `${enemy.name} goes first!` : `${pName} goes first!`;
  battleLog(`${pName}: Speed ${pSpd} — ${enemy.name}: Speed ${eSpd}. ${why} ${order}`, "info");
}

// Moves the gold border to the monster whose turn it is (Tommy): the border
// FOLLOWS the acting monster — it starts on the initiative winner (turn 1)
// and shifts to the other monster as soon as it's their turn (the turns
// strictly alternate). Drops entirely once the battle is over;
// renderBattle() does NOT touch the class, so mid-turn re-renders (hit
// animations) never steal the border.
function setCombatantActive(who) {
  $("#player-combatant").classList.toggle("active", who === "player");
  $("#enemy-combatant").classList.toggle("active", who === "enemy");
}

// The turn-start sequence, shared by the first turn of an encounter
// (onStartBattle) and every following turn (the alternating turn chain):
//   1. "Turn N" popup appears and disappears;
//   2. the banner fades while the ACTING monster's energy row glows gold;
//   3. the instant the glow ends, that monster's energy is stored (§3.1).
// Parked on battle.turnStartBannerDone so the in-flight sequence can be
// awaited. The battle may have ended while the banner played: every step
// re-checks that the battle is still live.
//
// ALTERNATING TURNS (Tommy): ONE turn belongs to ONE monster. The
// initiative roll (battle.playerFirst) decides WHOSE turn 1 is; from then
// on the turns strictly alternate — turn 2 belongs to the opponent, turn 3
// back to the initiative winner, and so on. There is no per-turn Speed
// comparison: Speed only matters through the initiative roll.
//   • The acting monster's turn: banner → its energy lands → if it is the
//     PLAYER the controls unlock and the turn waits for the move (the move
//     itself runs in doPlayerMove); if it is the ENEMY it pauses
//     ENEMY_MOVE_DELAY_MS (its "thinking" beat) and then runs its turn
//     (runEnemyTurn), after which the sequence chains straight into the next
//     turn — the player's.
function startTurnSequence(turnNumber, playerLevels, enemyLevels) {
  // The sequence belongs to THIS battle object. If the battle is replaced
  // (a new stage/encounter), ends, or a new turn sequence starts while the
  // banner plays, this sequence is stale: it must not store energy into the
  // pools or unlock the controls of a newer turn.
  const myBattle = battle;
  myBattle.turnNumber = turnNumber;
  // Whose turn it is (Tommy): turn 1 belongs to the initiative winner
  // (battle.playerFirst — 2d6 + Speed, tie → player, decided in the
  // initiative popup); every ODD turn goes back to that winner and every
  // EVEN turn to the opponent. The gold border and the energy flash follow
  // the acting monster; renderBattle() does NOT touch the border so
  // mid-turn re-renders (hit animations) never steal it.
  const winner = myBattle.playerFirst !== false ? "player" : "enemy";
  const actor = turnNumber % 2 === 1 ? winner : (winner === "player" ? "enemy" : "player");
  myBattle.turnActor = actor;
  if (myBattle.over) {
    setCombatantActive(null);
  } else {
    setCombatantActive(actor);
  }
  let seq; // assigned right after the async IIFE starts (TDZ-safe: the first
           // await inside yields before the stale-check runs)
  seq = (async () => {
    await playTurnStartBanner(turnNumber, actor);
    if (battle !== myBattle || battle.over || myBattle.turnStartBannerDone !== seq) return;
    // Poison tick (Tommy): the poisoned monster loses 1 HP per stack at the
    // START of its own turn — before energy gain, before it acts. Poison
    // CAN KO: if the tick ends the monster, the battle ends right here —
    // its turn never happens.
    const tickStacks = actor === "player"
      ? (myBattle.playerPoison || 0) : (myBattle.enemyPoison || 0);
    if (tickStacks > 0) {
      if (applyPoisonTick(myBattle, actor)) return;
      // A short beat so the tick reads before the energy lands.
      await wait(POISON_TICK_MS);
      if (battle !== myBattle || battle.over) return;
    }
    // Burn tick (Tommy): unlike poison, burn ticks at the start of EVERY
    // turn — BOTH monsters' turns — the burned monster loses 1 HP per
    // current stack and its stacks then reduce by one. Both sides can be
    // burned at once: the actor burns first, then the opponent (a KO on
    // either ends the battle right here — the turn never happens).
    const burnP = myBattle.playerBurn || 0;
    const burnE = myBattle.enemyBurn || 0;
    if (burnP > 0 || burnE > 0) {
      if (actor === "player") {
        if (burnP > 0 && applyBurnTick(myBattle, "player")) return;
        await wait(POISON_TICK_MS);
        if (battle !== myBattle || battle.over) return;
        if (burnE > 0 && applyBurnTick(myBattle, "enemy")) return;
      } else {
        if (burnE > 0 && applyBurnTick(myBattle, "enemy")) return;
        await wait(POISON_TICK_MS);
        if (battle !== myBattle || battle.over) return;
        if (burnP > 0 && applyBurnTick(myBattle, "player")) return;
      }
      // A short beat so the last tick reads before the energy lands.
      await wait(POISON_TICK_MS);
      if (battle !== myBattle || battle.over) return;
    }
    // Drown tick (Tommy): like burn, Drown ticks at the start of EVERY turn
    // — BOTH monsters' turns — the drowning monster loses 10% of its MAX HP
    // (rounded) per tick and its stacks then reduce by one. Both sides can
    // drown at once: the actor drowns first, then the opponent (a KO on
    // either ends the battle right here — the turn never happens).
    const drownP = myBattle.playerDrown || 0;
    const drownE = myBattle.enemyDrown || 0;
    if (drownP > 0 || drownE > 0) {
      if (actor === "player") {
        if (drownP > 0 && applyDrownTick(myBattle, "player")) return;
        await wait(POISON_TICK_MS);
        if (battle !== myBattle || battle.over) return;
        if (drownE > 0 && applyDrownTick(myBattle, "enemy")) return;
      } else {
        if (drownE > 0 && applyDrownTick(myBattle, "enemy")) return;
        await wait(POISON_TICK_MS);
        if (battle !== myBattle || battle.over) return;
        if (drownP > 0 && applyDrownTick(myBattle, "player")) return;
      }
      // A short beat so the last tick reads before the energy lands.
      await wait(POISON_TICK_MS);
      if (battle !== myBattle || battle.over) return;
    }
    // Exposed tick (Tommy): at the beginning of the monster's OWN turn the
    // exposed monster loses 1 Exposed stack (its defense penalties shrink by
    // one with it). No damage, so it can never KO — it simply runs before
    // the energy gain, silently, and the re-rendered badges show the drop.
    const exposedActor = actor === "player" ? (myBattle.playerExposed || 0) : (myBattle.enemyExposed || 0);
    if (exposedActor > 0) {
      if (actor === "player") myBattle.playerExposed = exposedActor - 1;
      else myBattle.enemyExposed = exposedActor - 1;
      renderBattle();
    }
    if (actor === "player") {
      // The PLAYER's turn energy enters storage (§3.1) NOW — there is zero
      // delay between the energy landing in the pool and the moves becoming
      // clickable. Guarded per turn (playerGainedTurn): the sequence may
      // re-run (stale re-render, cancelled-move retry) — a monster that
      // already generated for this turn must not gain twice.
      if (myBattle.playerGainedTurn !== turnNumber) {
        gainTypeEnergy(myBattle.playerEnergy, playerLevels);
        myBattle.playerGainedTurn = turnNumber;
      }
      // The turn is live: the gold border is on the player, the controls
      // unlock and the energy chips re-render in the same tick — the moves
      // the fresh energy affords are clickable immediately, with no gap.
      setCombatantActive("player");
      battle.busy = false;
      // Re-render AFTER unlocking: the move buttons were built while busy
      // was still true, so they are disabled (battle.busy || …). Without
      // this the buttons would stay greyed out forever.
      renderBattle();
      // Energy tutorial (Tommy): in the stage-1 Training Slime fight only,
      // after the Turn 1 banner and the energy-gain flash, Professor Herb
      // pops up to teach the energy rule. The popup waits for its Continue button —
      // the sequence pauses here (the controls are already unlocked, so a
      // click right after Continue still goes through).
      // Dev Training Dummy fights skip the tutorial (Tommy): the player came
      // from Dev mode to test combat, not to be taught — no Herb popup.
      if (turnNumber === 1 && myBattle.enemy && myBattle.enemy.energyTutorial
          && !myBattle.energyTutorialShown && !state.devTraining) {
        await showEnergyTutorial(myBattle);
      }
      // Starting-ability glow (Tommy): after Herb's tutorial message is
      // dismissed, the starting-ability button keeps glowing until it is
      // clicked. Re-applied here because renderBattle() just rebuilt the
      // buttons (plain classList.add before the popup would be wiped by this
      // re-render).
      if (myBattle.enemy && myBattle.enemy.dummy) glowStartingAbility();
      return;
    }
    // The ENEMY's turn: its energy lands FIRST (stored + re-rendered while
    // the gold flash is live), then the battle pauses ENEMY_MOVE_DELAY_MS
    // before runEnemyTurn picks the move and executes it. The battle stays
    // busy the whole time — the player never gets a click window on the
    // enemy's turn.
    if (myBattle.enemyGainedTurn !== turnNumber) {
      gainTypeEnergy(myBattle.enemyEnergy, enemyLevels);
      myBattle.enemyGainedTurn = turnNumber;
      renderBattle();
    }
    // Training Slime only (Tommy): its thinking pause is halved — 500ms
    // instead of the usual ENEMY_MOVE_DELAY_MS — so the tutorial fight keeps
    // its pace snappy. Every other foe keeps the full 1s beat.
    const thinkingPause = myBattle.enemy && myBattle.enemy.dummy
      ? ENEMY_MOVE_DELAY_MS / 2
      : ENEMY_MOVE_DELAY_MS;
    await wait(thinkingPause);
    if (battle !== myBattle || battle.over) return;
    await runEnemyTurn(myBattle, enemyLevels);
    if (battle !== myBattle || battle.over) return;
    // The enemy's turn is over: the next turn belongs to the OTHER monster —
    // chain straight into it (its own banner, its own energy, and for the
    // player the unlocked controls).
    await startTurnSequence(turnNumber + 1, playerLevels, enemyLevels);
  })();
  myBattle.turnStartBannerDone = seq;
  return seq;
}

// Poison tick (Tommy): the start-of-turn damage for the poisoned monster —
// 1 HP per stack, reduced by the monster's Poison Resistance (§6 — Poison
// damage is Poison-type damage). Runs BEFORE the monster's energy gain and
// its move. Returns true when the tick KO'd the
// monster and ended the battle — the caller must then stand the turn down.
// The champion is re-resolved live (playerMon()): a fainted champion is
// removed from the roster, so a captured reference would point at a ghost.
function applyPoisonTick(myBattle, actor) {
  const stacks = actor === "player"
    ? (myBattle.playerPoison || 0) : (myBattle.enemyPoison || 0);
  if (stacks <= 0) return false;
  if (actor === "player") {
    const p = playerMon();
    if (!p) return false;
    const dmg = applyResist(stacks, p, "poison");
    p.hp = Math.max(0, p.hp - dmg);
    battleLog(`${LOG_GOLD(dmg)} poison damage — ${p.name} loses ${dmg} HP (☠️×${stacks}).`, "bad");
    playDamageHitSfx();
    renderBattle();
    if (p.hp <= 0) { endBattleTurn(false); return true; }
    return false;
  }
  const e = myBattle.enemy;
  const dmg = applyResist(stacks, e, "poison");
  e.hp = Math.max(0, e.hp - dmg);
  battleLog(`${ENEMY_LOG_TAG} ${e.name} loses ${LOG_GOLD(dmg)} HP to poison (☠️×${stacks}).`, "bad");
  playDamageHitSfx();
  renderBattle();
  if (e.hp <= 0) { endBattleTurn(true); return true; }
  return false;
}

// Burn tick (Tommy): the start-of-turn damage for the burned monster — 1 HP
// per CURRENT stack, reduced by the monster's Fire Resistance (§6, Tommy —
// Burn is Fire damage), then the stacks reduce by one. Runs at the start of
// EVERY turn (both monsters' turns, see startTurnSequence) BEFORE energy gain
// and the move. Returns true when the
// tick KO'd the monster and ended the battle — the caller must then stand
// the turn down.
function applyBurnTick(myBattle, actor) {
  const stacks = actor === "player"
    ? (myBattle.playerBurn || 0) : (myBattle.enemyBurn || 0);
  if (stacks <= 0) return false;
  // The stacks burn down FIRST: whatever the tick did, it happened at this
  // stack count — the counter then drops by one.
  if (actor === "player") myBattle.playerBurn = stacks - 1;
  else myBattle.enemyBurn = stacks - 1;
  if (actor === "player") {
    const p = playerMon();
    if (!p) return false;
    const dmg = applyResist(stacks, p, "fire");
    p.hp = Math.max(0, p.hp - dmg);
    battleLog(`${LOG_GOLD(dmg)} burn damage — ${p.name} loses ${dmg} HP (🔥×${stacks}).`, "bad");
    playDamageHitSfx();
    // Burn tick animation (Tommy): the same fiery burst the move spawns on a
    // hit flicks up over the burned monster's sprite EVERY turn it takes
    // burn damage — purely cosmetic. Spawned AFTER the re-render: renderBattle
    // sets the sprite's textContent (the emoji), which WIPES its children —
    // a burst appended before the re-render would be deleted instantly.
    renderBattle();
    spawnBurnBurst($("#player-sprite"));
    if (p.hp <= 0) { endBattleTurn(false); return true; }
    return false;
  }
  const e = myBattle.enemy;
  const dmg = applyResist(stacks, e, "fire");
  e.hp = Math.max(0, e.hp - dmg);
  battleLog(`${ENEMY_LOG_TAG} ${e.name} loses ${LOG_GOLD(dmg)} HP to burn (🔥×${stacks}).`, "bad");
  playDamageHitSfx();
  // Burn tick animation (Tommy): same burst over the burned monster — also
  // spawned AFTER the re-render (renderBattle wipes the sprite's children).
  renderBattle();
  spawnBurnBurst($("#enemy-sprite"));
  if (e.hp <= 0) { endBattleTurn(true); return true; }
  return false;
}

// Drown tick (Tommy): the start-of-turn damage for the drowning monster —
// 10% of its MAX HP (rounded, reduced by the monster's Water Resistance —
// §6, Tommy: Drown is Water damage), then the stacks reduce by one. Runs at
// the start of EVERY turn (both monsters' turns, see startTurnSequence)
// BEFORE energy gain and the move. Returns
// true when the tick KO'd the monster and ended the battle — the caller
// must then stand the turn down.
function applyDrownTick(myBattle, actor) {
  const stacks = actor === "player"
    ? (myBattle.playerDrown || 0) : (myBattle.enemyDrown || 0);
  if (stacks <= 0) return false;
  // The stacks drown down FIRST: whatever the tick did, it happened at this
  // stack count — the counter then drops by one (same shape as burn).
  if (actor === "player") myBattle.playerDrown = stacks - 1;
  else myBattle.enemyDrown = stacks - 1;
  if (actor === "player") {
    const p = playerMon();
    if (!p) return false;
    const pct = applyResist(Math.max(1, Math.round(p.maxHp * 0.1)), p, "water");
    p.hp = Math.max(0, p.hp - pct);
    battleLog(`${LOG_GOLD(pct)} drown damage — ${p.name} loses ${pct} HP (🌊×${stacks}).`, "bad");
    playDamageHitSfx();
    // Drown tick animation (Tommy): the water splash the tick spawns over the
    // drowning monster's sprite EVERY turn it takes drown damage — purely
    // cosmetic. Spawned AFTER the re-render (renderBattle wipes the sprite's
    // children, so the overlay must go on afterwards — same rule as the burn
    // burst), BEFORE the KO check so a tick that faints its monster still
    // splashes.
    renderBattle();
    spawnDrownSplash($("#player-sprite"));
    if (p.hp <= 0) { endBattleTurn(false); return true; }
    return false;
  }
  const e = myBattle.enemy;
  const pct = applyResist(Math.max(1, Math.round(e.maxHp * 0.1)), e, "water");
  e.hp = Math.max(0, e.hp - pct);
  battleLog(`${ENEMY_LOG_TAG} ${e.name} loses ${LOG_GOLD(pct)} HP to drown (🌊×${stacks}).`, "bad");
  playDamageHitSfx();
  // Drown tick animation (Tommy): same splash over the drowning monster —
  // also spawned AFTER the re-render, before the KO check (a tick that faints
  // its monster still splashes).
  renderBattle();
  spawnDrownSplash($("#enemy-sprite"));
  if (e.hp <= 0) { endBattleTurn(true); return true; }
  return false;
}

// One ENEMY turn (Tommy): the enemy gains its energy at the start of its
// own turn (§3.1), picks an affordable move from the fresh pool and executes
// it — pick among affordable; brace and wait when it can afford nothing.
// KO is checked the moment the blow lands: the battle ends before the next
// turn is ever announced. The border is already on the enemy
// (startTurnSequence put it on the acting monster).
async function runEnemyTurn(myBattle, enemyLevels) {
  const e = myBattle.enemy;
  // Guarded per turn (enemyGainedTurn): a re-run sequence must not make the
  // enemy gain twice for the same turn. Normally startTurnSequence already
  // stored the energy before the thinking pause; this is the safety net for
  // any direct caller.
  if (myBattle.enemyGainedTurn !== myBattle.turnNumber) {
    gainTypeEnergy(myBattle.enemyEnergy, enemyLevels);
    myBattle.enemyGainedTurn = myBattle.turnNumber;
    renderBattle();
  }
  const affordable = e.moves.filter((id) => canAfford(myBattle.enemyEnergy, moveById(id).cost));
  const enemyMove = affordable.length ? moveById(pick(affordable)) : null;
  if (enemyMove) {
    setCombatantActive("enemy");
    payCost(myBattle.enemyEnergy, enemyMove.cost);
    await execMove(e, playerMon(), enemyMove, false);
  } else {
    battleLog(`${ENEMY_LOG_TAG} ${e.name} has no energy — it braces and waits…`, "info");
  }
  // KO must end the battle the instant HP hits 0 — the next turn must never
  // be announced (the player must never act after being KO'd, Tommy).
  const pm = playerMon();
  if (e.hp <= 0) { endBattleTurn(true); return; }
  if (!pm || pm.hp <= 0) { endBattleTurn(false); return; }
  // Daze tick (Tommy): the dazed monster loses 1 Daze stack at the END of
  // its turn (Hypnotic Gaze) — after the enemy's move resolved, before the
  // battle hands back to the player (a battle that ended on a KO above
  // never ticks — the turn never completes).
  if (myBattle.enemyDaze > 0) myBattle.enemyDaze--;
  renderBattle();
}

// The enemy-move prefix, as a styled tag: "[Enemy]" in red (.enemy-tag),
// the rest of the message stays the default log colour (white).
const ENEMY_LOG_TAG = '<span class="enemy-tag">[Enemy]</span>';
// Gold numbers in a battle-log line (Tommy): the same gold as the key stats
// in the initiative popup (.initiative-speed-num / .initiative-total b).
const LOG_GOLD = (v) => `<span class="log-gold">${v}</span>`;

function battleLog(msg, cls = "") {
  battle.log.push({ msg, cls });
  if (battle.log.length > 40) battle.log.shift();
}

// The champion for the whole run — one monster per dungeon run, no switching.
// The champion is the live combatant. A permanent death (killMonster) removes
// the monster from state.monsters the moment it faints, but the battle view
// still needs to render the KO'd sprite for the "Return to dungeon" screen —
// so fall back to the snapshot taken when the run started.
function playerMon() {
  if (!battle) return null;
  return state.monsters.find((m) => m.id === battle.championId)
    || battle.championSnapshot || null;
}
function continueBattle() {
  if (!battle || !battle.awaitingContinue) return;
  battle.awaitingContinue = false;
  // The battle is NOT over when continuing to the next stage — clear the
  // flag defensively. The normal win flow never sets it here (only
  // finishBattle does), but the Dev Mutation Shop hook fakes the stage-1 KO
  // with battle.over = true; leaving it set would break the next stage
  // (renderBattle would show "Return to dungeon", the stage intro's reveal
  // guard would abort, and "Start the Encounter!" would be refused).
  battle.over = false;
  battle.stageIdx++;
  nextEncounter();
  renderBattle();
}

function doPlayerMove(moveId) {
  if (!battle || battle.over) return;
  // The tutorial glow dies with the first click on the starting ability
  // (Tommy): the nudge has done its job the moment the player responds to it.
  // (Defensive: the node tests' DOM stubs hand out elements without
  // querySelector.)
  const glowGrid = $("#move-buttons");
  const glowBtn = glowGrid && glowGrid.querySelector && glowGrid.querySelector(".btn");
  if (glowBtn) glowBtn.classList.remove("ability-glow");
  // A turn is still resolving (battle.busy): queue the move and run it once
  // the turn completes — never drop it. (The turn-start sequence itself no
  // longer holds the controls: the energy is stored and busy is cleared
  // before the banner plays, so a click right after the gain goes through.)
  if (battle.busy) {
    const seq = battle.turnStartBannerDone;
    if (seq) seq.then(() => doPlayerMove(moveId));
    return;
  }
  const p = playerMon();
  const e = battle.enemy;
  const pm = moveById(moveId);

  // It must be the PLAYER's turn (Tommy): one turn belongs to one monster
  // and the turns alternate. The controls only unlock on the player's own
  // turn, so this guard is belt-and-braces against a stale click.
  if (battle.turnActor !== "player") return;

  // A move can be used only when the monster can pay its energy cost
  // (COMBAT_MECHANICS.md §4) — the button is disabled otherwise, and this
  // guard keeps stale clicks (e.g. mid-animation) from paying twice.
  if (!canAfford(battle.playerEnergy, pm.cost)) return;

  battle.busy = true;
  const turn = async () => {
    // KO must be checked the moment it happens — never wait for the
    // turn-start banner: a KO'd battle ends before any new turn is announced.
    // The champion is re-resolved live at every KO check (playerMon()): a
    // fainted champion is removed from the roster, so a captured reference
    // would point at a ghost and the KO would slip past endBattleTurn().
    // The KO check must return true whenever a KO happened — endBattleTurn()
    // returns nothing, so relying on its return value made the battle look
    // unfinished and the KO'd monster would get one free strike after death
    // (Tommy: the battle ends the moment HP hits 0; no post-death retaliation).
    const koCheck = () => {
      const pm2 = playerMon();
      if (e.hp <= 0) { endBattleTurn(true); return true; }
      if (!pm2 || pm2.hp <= 0) { endBattleTurn(false); return true; }
      return false;
    };
    // Energy is spent only when the player COMMITS to the roll (Tommy):
    // the move button passes a charged payment hook into execMove, and
    // execMove fires it the moment the green "Roll for Attack" is pressed
    // — right before the dice shake. Backing out with the red ✕ before
    // then means no energy is spent at all.
    // A CANCELLED player move (Tommy): the red ✕ backed out of the hit-roll
    // popup before the dice were committed — execMove returned "cancelled".
    // The turn did NOT end (a turn ends only when a move is USED), so the
    // controls are re-enabled in the SAME tick — no turn banner, no energy
    // gain: it is still the player's turn and they can pick any move again.
    const playerPay = () => payCost(battle.playerEnergy, pm.cost);
    setCombatantActive("player");
    const pRes = await execMove(p, e, pm, true, playerPay);
    if (koCheck()) return;
    if (pRes === "cancelled") {
      battle.busy = false;
      renderBattle();
      return;
    }
    if (koCheck()) return;
    // Daze tick (Tommy): the dazed monster loses 1 Daze stack at the END of
    // its turn (Hypnotic Gaze). A cancelled turn never ends, so the ✕ path
    // above returns before this — the stacks only drop on a completed turn.
    if (battle.playerDaze > 0) {
      battle.playerDaze--;
      renderBattle();
    }
    // The player's turn is OVER. The NEXT turn belongs to the other monster
    // (Tommy): chain straight into the alternating turn sequence — its own
    // "Turn N" banner, its own energy gain (§3.1), and for the enemy its own
    // move (runEnemyTurn) before the turn after that hands the battle back
    // to the player. Unspent energy from the turn that just ended
    // accumulates (§3.2). A KO during the banner ends the battle for good —
    // the sequence parks itself on the battle so a stale-check can cancel it.
    const myBattle = battle;
    const pNow = playerMon();
    const seq = startTurnSequence((battle.turnNumber || 1) + 1,
      pNow ? pNow.typeLevels : {}, e.typeLevels);
    await seq;
    // The battle may have ended while the banner played (a KO resolves the
    // moment it happens): never unlock the controls of a finished battle.
    if (battle !== myBattle || battle.over) return;
  };
  turn();
}

// ---- Turn-start banner: the turn number, then a gold energy flash ----
//
// At the beginning of each turn (Tommy's ordering):
//   1. a large gold-bordered "Turn N" text pops up near the center of the
//      arena (shown ~30% longer than before), then disappears. Every turn
//      gets its own banner — one turn belongs to one monster;
//   2. the ACTING monster's energy row flashes gold while its energy is
//      stored (§3.1) — no separate gain popup anymore (Tommy).
const TURN_TEXT_MS = 1430;   // 1100ms + ~30% — how long the turn number stays
const TURN_FLASH_MS = 1000;  // how long the gold flash on the energy row lasts
// Poison tick beat (Tommy): a short pause after the poison damage line so
// the tick reads before the turn's energy lands.
const POISON_TICK_MS = 700;
// The enemy's thinking pause (Tommy): the enemy's energy lands at the start
// of its turn, then the battle rests this long BEFORE the move is picked —
// the player gets a beat to read the log before the enemy commits. Exposed
// (let) so the regression tests can stub it to zero.
let ENEMY_MOVE_DELAY_MS = 1000;

// Initiative popup timing (Tommy): how long the dice shake while "rolling".
// There is NO auto-close delay anymore: after the roll lands, the result
// stays on screen until the player clicks the green "Start battle" button.
// Exposed so the regression tests can stub the roll phase to zero.
const INITIATIVE_ROLL_MS = 600;     // dice-shaking duration

// Flashes the ACTING monster's energy row gold (Tommy): a one-shot CSS
// animation class that is removed once it finishes, so every turn re-triggers
// it. renderBattle() rebuilds the row's contents, so the class is re-applied
// after each render while the flash is live (see energyFlashUntil/energyFlashSel).
let energyFlashUntil = 0;
let energyFlashSel = null;
function flashEnergyRow(sel) {
  const row = $(sel);
  if (!row) return;
  row.classList.remove("energy-flash");
  void row.offsetWidth; // force reflow so the animation restarts
  row.classList.add("energy-flash");
}
function flashActorEnergy(who) {
  energyFlashUntil = Date.now() + TURN_FLASH_MS + 100;
  energyFlashSel = who === "enemy" ? "#enemy-energy" : "#player-energy";
  flashEnergyRow(energyFlashSel);
  // The other row must not keep a stale flash across the turn change.
  const other = who === "enemy" ? "#player-energy" : "#enemy-energy";
  if ($(other)) $(other).classList.remove("energy-flash");
}

// Runs the turn-number phase and the gold energy flash for the ACTING
// monster (Tommy). Awaited by the turn sequence: the caller stores the
// acting monster's energy and — when it is the player's turn — unlocks the
// controls the instant this returns (same tick), so the energy glow is the
// cue that the energy has just landed in the pool.
async function playTurnStartBanner(turnNumber, actor) {
  const banner = $("#turn-banner");
  if (!banner) return;
  const myBattle = battle;
  $("#turn-banner-text").textContent = `Turn ${turnNumber}`;
  $("#turn-banner-text").classList.remove("hidden");
  // Restart the text's CSS animation, even on a re-run of the same turn.
  banner.classList.remove("hidden", "fading");
  const textEl = $("#turn-banner-text");
  textEl.style.animation = "none";
  void textEl.offsetWidth; // force reflow so the animation restarts
  textEl.style.animation = "";
  await wait(TURN_TEXT_MS);
  if (battle !== myBattle) { banner.classList.add("hidden"); return; }
  // 2) The turn text disappears; the banner fades away while the ACTING
  // monster's energy row flashes gold — its energy is stored underneath it.
  banner.classList.add("fading");
  flashActorEnergy(actor);
  await wait(TURN_FLASH_MS);
  if (battle !== myBattle) { banner.classList.add("hidden"); return; }
  banner.classList.add("hidden");
}

// Resolving one monster's move in battle. Order of events (Tommy):
//   1. an ATTACK is rolled for on the dice first (§5): the attacker's 2d6 +
//      its Attack stat versus the defender's 2d6 + its Defense stat —
//      attacker >= defender hits (ties hit). Fixed-damage moves (Tackle) are
//      exempt: they always hit.
//   2. on a hit, the damage and resistance still apply (§6); on a miss the
//      move spends its energy and nothing else happens;
//   3. only a LANDED blow animates — no attack swing, no hit flash on a
//      miss. (A future self-buff move needs no roll at all: anything that
//      affects the OPPONENT is an attack, anything that affects only the
//      user is not.)
//   4. when the player backs out of the hit-roll popup with the red ✕
//      BEFORE committing the dice, the move is CANCELLED: execMove returns
//      the string "cancelled", nothing happens (no damage, no animation,
//      no energy — the caller never charged it), and the turn loop stands
//      the whole attack down.
async function execMove(actor, target, move, isPlayer, onCommit) {
  // onCommit: a one-shot hook the CALLER passes for the player's moves —
  // it charges the energy cost the moment the dice are committed (Tommy).
  // Enemies (and every other caller) pass nothing: they are charged before
  // the turn action as before.
  const actorName = actor.name || actor.id;
  const tag = isPlayer ? "" : ENEMY_LOG_TAG + " ";
  let landed = false;   // did the blow connect (drives the animations)
  if (move.fixedDamage) {
    // A fixed-damage move (the Training Slime's Tackle): always hits, always
    // deals exactly that much damage — no roll, no formula, no resistance,
    // no floor.
    target.hp = Math.max(0, target.hp - move.fixedDamage);
    landed = true;
    // Damage impact (Tommy): the boom fires the moment the HP drops.
    playDamageHitSfx();
    battleLog(`${tag}${actorName} used ${move.name} — ${move.fixedDamage} dmg.`, "");
  } else if (move.power > 0) {
    // 1) The hit roll — the dice decide whether the attack connects at all.
    // The energy is charged on the COMMIT (Tommy): performHitRoll fires
    // onCommit the instant the player presses "Roll for Attack" — right
    // before the dice shake — so backing out with the ✕ beforehand stays
    // free, while a committed roll can never dodge its cost.
    const hit = await performHitRoll(actor, target, move, isPlayer, onCommit);
    if (hit === null) {
      // 2c) CANCELLED (Tommy): the player bailed out with the red ✕ before
      // committing the dice — the attack never happens. No damage, no
      // animation, no energy: the caller is responsible for the refund.
      return "cancelled";
    }
    // Puff Up (Tommy): the puff rides the move itself — using it puffs the
    // user up whether the attack HITS or MISSES (only a cancelled ✕ never
    // gets here). The buff lasts until the beginning of the user's NEXT
    // turn. It is stored as a deadline and read through isPuffedUp
    // (effectivePdef / effectiveSdef feed the hit roll). Turns alternate,
    // so the deadline is turnNumber + 1: the puff holds through the
    // opponent's very next turn and is spent at the start of the user's
    // own next turn (isPuffedUp: turnNumber <= deadline).
    if (move.id === "puff_up" && battle) {
      const until = (battle.turnNumber || 0) + 1;
      if (isPlayer) battle.playerPuffUntil = until;
      else battle.enemyPuffUntil = until;
      battleLog(`${tag}${actorName} puffs up! (+${PUFF_DEF_BONUS} P.Def / +${PUFF_DEF_BONUS} S.Def until its next turn — physical attackers get poisoned ☠️)`,
        isPlayer ? "good" : "bad");
    }
    // Icicle Field (Tommy): the field rides the move itself — using it raises
    // the user's Special Defense HIT or MISS (only a cancelled ✕ never gets
    // here). Same deadline shape as the puff: turnNumber + 1 covers the
    // opponent's very next turn and the field drops at the start of the
    // user's own next turn (isFrostVeiled: turnNumber <= deadline).
    if (move.id === "icicle_field" && battle) {
      const until = (battle.turnNumber || 0) + 1;
      if (isPlayer) battle.playerFrostUntil = until;
      else battle.enemyFrostUntil = until;
      battleLog(`${tag}${actorName} raises a field of icicles! (+${FROST_SDEF_BONUS} S.Def until its next turn 🧊)`,
        isPlayer ? "good" : "bad");
    }
    // Rime Charge (Tommy): the rime rides the move itself — using it hardens
    // the user HIT or MISS (only a cancelled ✕ never gets here). Same
    // deadline shape as the puff and the icicle field: turnNumber + 1.
    if (move.id === "rime_charge" && battle) {
      const until = (battle.turnNumber || 0) + 1;
      if (isPlayer) battle.playerRimeUntil = until;
      else battle.enemyRimeUntil = until;
      battleLog(`${tag}${actorName} hardens with rime ice! (+${RIME_PDEF_BONUS} P.Def until its next turn 🧊)`,
        isPlayer ? "good" : "bad");
    }
    // Mind Tendrils (Tommy): the tendrils ride on a HIT only (applied in
    // the hit block below, after the damage). The deadline is turnNumber +
    // 2: the effect holds through the opponent's next turn AND the user's
    // own next turn, dropping at the END of the user's next turn
    // (isTendrilled: turnNumber <= deadline). One deadline per side — the
    // target's −2 Special Attack debuff and the user's +2 Special Attack
    // buff live off the same window.
    // Heat application (Tommy): a move carrying `heat` stacks (Flaming Fur)
    // gives the stacks to the USER — hit OR miss, like Puff Up / Icicle Field
    // (only a cancelled ✕ never applies it). Each stack BUFFS that combatant
    // by +1 Physical Attack AND +1 Special Attack for the rest of the
    // encounter (reset per stage, like Chill). Stacks never tick — they
    // simply weigh on the stats while they last, and stack indefinitely.
    if (move.heat && battle) {
      if (isPlayer) battle.playerHeat = (battle.playerHeat || 0) + move.heat;
      else battle.enemyHeat = (battle.enemyHeat || 0) + move.heat;
      battleLog(`${tag}${actorName}'s fur blazes! (+${move.heat} Heat stack 🔥 — Physical Attack +${move.heat}, Special Attack +${move.heat})`,
        isPlayer ? "good" : "bad");
    }
    // Armor application (Tommy): a move carrying `armor` stacks (Shell
    // Smash) gives the stacks to the USER — hit OR miss, like Heat (only a
    // cancelled ✕ never applies it). Each stack shaves 1 damage off every
    // ENEMY ATTACK that hits the user (calcDamage) for the rest of the
    // encounter (reset per encounter, like Heat); status damage is NOT
    // reduced by Armor. Stacks stack indefinitely.
    if (move.armor && battle) {
      if (isPlayer) battle.playerArmor = (battle.playerArmor || 0) + move.armor;
      else battle.enemyArmor = (battle.enemyArmor || 0) + move.armor;
      battleLog(`${tag}${actorName} hardens its shell! (+${move.armor} Armor stacks 🛡️ — enemy attacks deal −${move.armor} damage)`,
        isPlayer ? "good" : "bad");
    }
    // Exposed application (Tommy): a move carrying `exposed` stacks (Lightning
    // Dive) gives the stacks to the USER — hit OR miss, like Heat/Armor (only
    // a cancelled ✕ never applies it). Each stack weighs on that combatant's
    // Physical Defense AND Special Defense by 1 (effectivePdef /
    // effectiveSdef) for the rest of the encounter (reset per stage, like
    // Corrode) — but the stacks TICK: at the beginning of the monster's own
    // turn it loses 1 stack (see startTurnSequence). Stacks stack indefinitely.
    if (move.exposed && battle) {
      if (isPlayer) battle.playerExposed = (battle.playerExposed || 0) + move.exposed;
      else battle.enemyExposed = (battle.enemyExposed || 0) + move.exposed;
      battleLog(`${tag}${actorName} throws itself into the dive! (+${move.exposed} Exposed stack ❗ — Physical Defense −${move.exposed}, Special Defense −${move.exposed}, lose 1 stack at the start of its turn)`);
    }
    // Charge application (Tommy): a move carrying `charge` stacks (Charge
    // Up) gives the stacks to the USER — hit OR miss, like Heat/Armor (only
    // a cancelled ✕ never applies it). The stacks stay for the rest of the
    // encounter (reset per encounter, like Heat) and stack indefinitely;
    // the SPEND side of Charge Up (chargeSpend) resolves on the hit below.
    let chargeBurst = 0;
    if (move.charge && battle) {
      if (isPlayer) battle.playerCharge = (battle.playerCharge || 0) + move.charge;
      else battle.enemyCharge = (battle.enemyCharge || 0) + move.charge;
      battleLog(`${tag}${actorName} crackles with static! (+${move.charge} Charge stack 🔋)`,
        isPlayer ? "good" : "bad");
    }
    if (!hit) {
      // 2a) A miss: no damage, no resistance, no impact animation. The hit
      // roll already logged its outcome ("... misses ..."), so no extra line
      // here — the old "missed!" line was redundant (Tommy).
      renderBattle();
      return;
    }
    // Charge burst (Tommy): a move carrying `chargeSpend` (Charge Up) SPENDS
    // that many Charge stacks from the user — but only ON A HIT and only once
    // the user carries `chargeSpend` or more (the stack just gained included).
    // When it fires, the hit deals `chargeBonus` extra damage (flat, added
    // after the resistance/armor pipeline, never below 0). A miss spends
    // nothing — the stacks stay.
    if (move.chargeSpend && battle) {
      const side = isPlayer ? "player" : "enemy";
      if ((battle[side + "Charge"] || 0) >= move.chargeSpend) {
        battle[side + "Charge"] -= move.chargeSpend;
        chargeBurst = move.chargeBonus || 0;
      }
    }
    // 2b) A hit: damage + resistance as before (§6). The Charge burst
    // (Tommy) rides on top: when it fired, the blow carries the flat bonus
    // damage too (the log reports the two numbers separately).
    const dmg = calcDamage(actor, target, move) + chargeBurst;
    target.hp = Math.max(0, target.hp - dmg);
    landed = true;
    // Damage impact (Tommy): the boom fires the moment the HP drops.
    playDamageHitSfx();
    const resKey = resistanceFor(move);
    const r = target.res ? (target.res[resKey] || 0) : 0;
    // Resistance feedback (COMBAT_MECHANICS.md §6). A Physical-category move
    // reports Physical Resistance ("It resists Physical!"); other moves
    // report the matching type. "Enemy's" (Tommy): the resistance always
    // belongs to the DEFENDER, whichever side swung — so the line names the
    // side by owner color (the player's monster is green, the enemy's red,
    // the same split as the hit-roll popup).
    const resLabel = resKey === "physical" ? "Physical"
      : TYPES[resKey] ? TYPES[resKey].name : null;
    const ownerTag = isPlayer
      ? `<span class="log-res-enemy">Enemy's</span>`
      : `<span class="log-res-player">Your monster's</span>`;
    const effTxt = r > 0 ? ` ${ownerTag} resists ${resLabel}!`
      : r < 0 ? ` ${ownerTag} weak to ${resLabel}!` : "";
    battleLog(`${tag}${actorName} used ${move.name} — ${dmg} dmg.${effTxt}`,
      r < 0 ? "good" : "");
    // Charge burst log (Tommy): the spent stacks and the bonus ride their
    // own line, right after the hit line.
    if (chargeBurst) {
      battleLog(`${tag}${actorName} unleashes the stored charge! (−${move.chargeSpend} Charge stacks 🔋, +${LOG_GOLD(chargeBurst)} damage)`,
        isPlayer ? "good" : "bad");
    }
    // Poison application (Tommy): a move carrying `poison` stacks (Stinky
    // Miasma) applies them on a HIT — a miss applies nothing. Stacks land
    // on the DEFENDER's side of the battle and tick at the START of the
    // poisoned monster's own turn (see applyPoisonTick in startTurnSequence).
    if (move.poison && battle) {
      if (isPlayer) battle.enemyPoison = (battle.enemyPoison || 0) + move.poison;
      else battle.playerPoison = (battle.playerPoison || 0) + move.poison;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is poisoned! (+${move.poison} stacks ☠️)`,
        isPlayer ? "good" : "bad");
    }
    // Tangle application (Tommy): a move carrying `web` stacks (Web Shot)
    // applies them on a HIT — a miss applies nothing, like poison. Stacks
    // land on the DEFENDER's side of the battle and each one reduces that
    // combatant's Physical Attack by 1 (effectivePatk) until the encounter
    // ends. They never tick — they simply weigh on the stat.
    if (move.web && battle) {
      if (isPlayer) battle.enemyWeb = (battle.enemyWeb || 0) + move.web;
      else battle.playerWeb = (battle.playerWeb || 0) + move.web;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is tangled! (+${move.web} stack 🕸️ — Physical Attack −${move.web})`,
        isPlayer ? "good" : "bad");
    }
    // Chill application (Tommy): a move carrying `chill` stacks (Wave of
    // Frost) applies them on a HIT — a miss applies nothing, like poison and
    // Tangle. Stacks land on the DEFENDER's side of the battle and each one
    // reduces that combatant's Physical Attack AND Special Attack by 1
    // (effectivePatk / effectiveSatk) until the encounter ends. They never
    // tick — they simply weigh on the stats.
    if (move.chill && battle) {
      if (isPlayer) battle.enemyChill = (battle.enemyChill || 0) + move.chill;
      else battle.playerChill = (battle.playerChill || 0) + move.chill;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is chilled! (+${move.chill} stack 🧊 — Physical Attack −${move.chill}, Special Attack −${move.chill})`,
        isPlayer ? "good" : "bad");
    }
    // Daze application (Tommy): a move carrying `daze` stacks (Hypnotic
    // Gaze) applies them on a HIT — a miss applies nothing, like poison and
    // chill. Stacks land on the DEFENDER's side of the battle: a dazed
    // monster rolls its ATTACKS with a −1 modifier per stack (either
    // category, read at the hit roll — the stats are never changed), and it
    // loses 1 stack at the END of its turn (doPlayerMove / runEnemyTurn).
    // Stacks stack indefinitely and reset per encounter.
    if (move.daze && battle) {
      if (isPlayer) battle.enemyDaze = (battle.enemyDaze || 0) + move.daze;
      else battle.playerDaze = (battle.playerDaze || 0) + move.daze;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is dazed! (+${move.daze} stack 💫 — attacks roll −${move.daze}, lose 1 stack at the end of its turn)`,
        isPlayer ? "good" : "bad");
    }
    // Tendrils application (Tommy): a move carrying `tendrils` (Mind
    // Tendrils) sets the shared turn deadline on a HIT — a miss applies
    // nothing. The deadline (turnNumber + 2) drops at the END of the user's
    // next turn: while it holds, the TARGET's Special Attack is −2 and the
    // USER's is +2 (effectiveSatk). NO status badge (Tommy): the effect is
    // named "Tendrils" in text only — the stat breakdown lines carry it.
    if (move.tendrils && battle) {
      battle.tendrilsUntil = (battle.turnNumber || 0) + 2;
      battle.tendrilsBy = isPlayer ? "player" : "enemy";
      // TWO reminder lines (Tommy), like the other debuff/buff applications:
      // one for the debuff on the target, one for the buff on the user.
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      const actorTag = isPlayer
        ? `<span class="log-res-player">Your monster</span>`
        : `<span class="log-res-enemy">Enemy</span>`;
      battleLog(`${sideTag} ${target.name} is ensnared by tendrils! (Special Attack −${move.tendrils} until the end of ${actorName}'s next turn)`,
        isPlayer ? "good" : "bad");
      battleLog(`${actorTag} ${actorName} basks in the siphoned focus! (Special Attack +${move.tendrils} until the end of its next turn)`,
        isPlayer ? "good" : "bad");
    }
    // Burn application (Tommy): a move carrying `burn` stacks (Flaming
    // Feathers) applies them on a HIT — a miss applies nothing. Stacks land
    // on the DEFENDER's side of the battle and tick at the start of EVERY
    // turn (both monsters' — see the burn block in startTurnSequence): the
    // burned monster loses 1 HP per current stack, then the stacks drop by
    // one.
    if (move.burn && battle) {
      if (isPlayer) battle.enemyBurn = (battle.enemyBurn || 0) + move.burn;
      else battle.playerBurn = (battle.playerBurn || 0) + move.burn;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is burning! (+${move.burn} stacks 🔥 — loses 1 HP per stack at the start of each turn, then −1 stack)`,
        isPlayer ? "good" : "bad");
    }
    // Drown application (Tommy): a move carrying `drown` stacks (Gush)
    // applies them on a HIT — a miss applies nothing. Stacks land on the
    // DEFENDER's side of the battle and tick like burn at the start of EVERY
    // turn (both monsters' — see startTurnSequence): the drowning monster
    // loses 10% of its MAX HP per tick, then the stacks drop by one.
    if (move.drown && battle) {
      if (isPlayer) battle.enemyDrown = (battle.enemyDrown || 0) + move.drown;
      else battle.playerDrown = (battle.playerDrown || 0) + move.drown;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is drowning! (+${move.drown} stacks 🌊 — loses 10% of its max HP at the start of each turn, then −1 stack)`,
        isPlayer ? "good" : "bad");
    }
    // Corrode application (Tommy): a move carrying `acid` stacks (Gecko
    // Spit) applies them on a HIT — a miss applies nothing, like chill.
    // Stacks land on the DEFENDER's side of the battle and each one reduces
    // that combatant's Physical Defense AND Special Defense by 1
    // (effectivePdef / effectiveSdef) until the encounter ends. They never
    // tick — they simply weigh on the defense stats.
    if (move.acid && battle) {
      if (isPlayer) battle.enemyAcid = (battle.enemyAcid || 0) + move.acid;
      else battle.playerAcid = (battle.playerAcid || 0) + move.acid;
      const sideTag = isPlayer
        ? `<span class="log-res-enemy">Enemy</span>`
        : `<span class="log-res-player">Your monster</span>`;
      battleLog(`${sideTag} ${target.name} is corroded! (+${move.acid} stack 🧪 — Physical Defense −${move.acid}, Special Defense −${move.acid})`,
        isPlayer ? "good" : "bad");
    }
    // Puff Up retaliation (Tommy): a PHYSICAL-category attack that hits a
    // puffed-up monster poisons its attacker with 10 stacks — the spiky
    // balloon bites back. A miss triggers nothing. The stacks land on the
    // ATTACKER's side and tick like any other poison.
    if (move.cat === "Physical" && battle && isPuffedUp(target)) {
      const stacks = 10;
      if (isPlayer) battle.playerPoison = (battle.playerPoison || 0) + stacks;
      else battle.enemyPoison = (battle.enemyPoison || 0) + stacks;
      const sideTag = isPlayer
        ? `<span class="log-res-player">Your monster</span>`
        : `<span class="log-res-enemy">Enemy</span>`;
      battleLog(`${sideTag} ${target.name}'s puff bites back! ${tag}${actorName} is poisoned! (+${stacks} stacks ☠️)`,
        isPlayer ? "bad" : "good");
    }
  } else {
    // A non-damage move: a SELF BUFF (the placeholder "<TYPE> MOVE 3" set).
    // A buff affects only the user, so it is NOT an attack — no dice roll,
    // no resistance, no animation (COMBAT_MECHANICS.md §5).
    //
    // DATA ONLY for now (Tommy): the buff system does not exist yet, so the
    // energy is spent and nothing else happens. `move.buff` records the
    // intended effect (+2 Physical Defense, +2 Special Defense, until the
    // end of combat) for when it is implemented — do NOT read it here yet.
    battleLog(`${tag}${actorName} used ${move.name}, but nothing happened…`, "info");
  }
  // 3) Animations only for a blow that actually landed.
  if (landed) {
    animateSprite(isPlayer ? "#player-sprite" : "#enemy-sprite", "attack");
    // Poison cloud (Tommy): a Poison move gets purple puffs over the target
    // as it takes the hit — the cloud runs alongside the rest of the
    // sequence and cleans itself up (see spawnPoisonCloud).
    if (move.type === "poison") spawnPoisonCloud($(isPlayer ? "#enemy-sprite" : "#player-sprite"));
    // Burn burst (Tommy): a move carrying `burn` stacks (Flaming Feathers)
    // gets fiery embers flicking up over the target as it takes the hit —
    // same twice-spawned beat as the poison cloud, so the flames linger
    // past the flinch (see spawnBurnBurst).
    if (move.burn) spawnBurnBurst($(isPlayer ? "#enemy-sprite" : "#player-sprite"));
    await wait(300);
    animateSprite(isPlayer ? "#enemy-sprite" : "#player-sprite", "hit");
    // Second puff over the flinch, so the cloud lingers past the hit.
    if (move.type === "poison") spawnPoisonCloud($(isPlayer ? "#enemy-sprite" : "#player-sprite"));
  }
  renderBattle();
  // Second burn burst over the flinch, so the flames linger past the hit.
  // Spawned AFTER the re-render: renderBattle sets the sprite's textContent
  // (the emoji), which wipes its children — the overlay must go on afterwards.
  if (landed && move.burn) spawnBurnBurst($(isPlayer ? "#enemy-sprite" : "#player-sprite"));
  await wait(350);
}

function endBattleTurn(playerWon) {
  // Guard: the battle may already be finished (or gone) by the time this
  // resolves — e.g. an animation race or a stale turn. Never end a battle
  // twice, and never log to a dead battle.
  if (!battle || battle.over) return;
  // The battle is ending: the gold border on the ACTIVE monster drops off
  // both boxes (KO safety net — an interrupted turn may have left it on
  // either monster; finishBattle re-renders after this).
  setCombatantActive(null);
  // One monster per stage — there is no party to switch to. When your
  // champion faints, the run ends (battles pay no gold at all).
  if (!playerWon) {
    battleLog(`${playerMon().name} fainted!`, "bad");
    return finishBattle(false);
  }
  {
    const e = battle.enemy;
    // No gold for the KO (Tommy) — battles pay nothing; only the faint line.
    battleLog(`${e.dummy ? "The" : "Wild"} ${e.name} fainted!`, "good");
    // Clearing a stage saves progress: the next stage unlocks, and clearing
    // the final (boss) stage clears the whole dungeon.
    state.dungeonProgress[battle.dungeon.id] =
      Math.max(state.dungeonProgress[battle.dungeon.id] || 0, battle.stageIdx + 1);
    if (battle.stageIdx >= battle.encounters.length - 1) {
      state.clearedDungeons.push(battle.dungeon.id); // replayable — dedupe
      state.clearedDungeons = [...new Set(state.clearedDungeons)];
      return finishBattle(true);
    }
    battleLog("Stage cleared! Press Continue for the next stage.", "info");
    battle.busy = false;
    battle.awaitingContinue = true;
    // Victory celebration (Tommy): the enemy was defeated — a celebratory
    // popup opens over the battle (gold glow + "Victory!"); its green
    // "Begin Looting" button clears the popup and runs continueBattle().
    showVictoryPopup();
    save();
    renderBattle();
  }
}

// VICTORY POPUP (Tommy): the celebration window for a defeated enemy. The
// "Begin Looting" button is wired once here: it clears the popup and runs
// the SAME continue flow as the battle's Continue button.
function wireVictoryPopup() {
  const b = $("#btn-begin-looting");
  if (!b) return;
  b.addEventListener("click", () => {
    $("#victory-overlay").classList.add("hidden");
    playContinueSfx();
    // The loot phase (Tommy): the defeated stage may carry a loot table —
    // open the looting popup for it instead of continuing straight to the
    // next stage. Stages without loot data keep the old skip-and-continue.
    const enc = battle && battle.encounters ? battle.encounters[battle.stageIdx] : null;
    if (enc && enc.loot && openLootPopup(enc.loot)) return;
    // No loot table on this stage — the Mutation Lab (Tommy) still comes
    // between the battle and the next one; skip it and continue as before
    // when the stage carries no shop either.
    if (enc && enc.mutations && openMutationShop()) return;
    continueBattle();
  });
}

// ---- LOOTING PHASE (Tommy): the scavenging window between battles ----
//
// "Begin Looting" opens this gold-bordered popup for the defeated monster.
// It shows the monster's LOOTING stat and its base DNA reward, states the
// bonus thresholds clearly, and rolls the dice exactly like the initiative /
// hit-roll popups: the green "Roll for Loot" button makes the PLAYER'S
// monster roll 2d6 and add it to its Looting stat (the defeated monster's
// own Looting skill plays no role). The result — how much DNA was earned
// and which threshold was hit — stays on screen until the green "Continue"
// button closes the popup and the run proceeds to the next stage.
const LOOT_ROLL_MS = 600; // dice-shaking duration — same as the other rolls

// DNA icon used everywhere DNA is shown (the top-bar chip uses the same 🧬).
const DNA_ICON = "🧬";

// The individual's Scouting / Looting (Tommy): a species with an explicit
// range rolls the values onto the monster at birth (m.scouting / m.looting),
// so those birth rolls win; species without ranges keep the species trait.
const effectiveScouting = (species, mon) =>
  mon && mon.scouting != null ? mon.scouting : ((species && species.scouting) || 0);
const effectiveLooting = (species, mon) =>
  mon && mon.looting != null ? mon.looting : ((species && species.looting) || 0);

// The player's monster's Looting stat: the individual's roll (or the
// species trait) plus any Looting bought in the Mutation Lab (Scent Glands).
function lootingSkillOf(mon) {
  const sp = mon ? specById(mon.speciesId) : null;
  return effectiveLooting(sp, mon) + bonusLooting(mon);
}

// Credits DNA into the state and flips the top-bar chip on the FIRST
// acquisition (dnaSeen) — the 🧬 counter appears the moment the player has
// DNA for the first time.
function addDna(amount) {
  if (amount <= 0) return;
  state.dna += amount;
  if (!state.dnaSeen) state.dnaSeen = true;
  renderTopbar();
  save();
}

// The top-bar DNA chip: hidden until the player has acquired DNA once.
function renderTopbar() {
  const chip = $("#dna-counter");
  if (!chip) return;
  chip.classList.toggle("hidden", !state.dnaSeen);
  const n = $("#dna-count");
  if (n) n.textContent = String(state.dna);
}

// The base reward + threshold lines shown BEFORE the roll: the player must
// clearly see what the defeated monster pays and what the bonus check needs.
function lootInfoHtml(loot) {
  const tiers = [...loot.bonus].sort((a, b) => a.at - b.at);
  const lines = tiers.map((t) =>
    `<div class="loot-threshold">${t.at}+ → <b class="loot-dna-amt">+${t.dna} ${DNA_ICON}</b> bonus DNA</div>`);
  // The "Roll 2d6 and add your monster's Looting!" sub-line was removed
  // (Tommy): the base reward and threshold lines stand on their own.
  return `<div class="loot-base">Base reward: <b class="loot-dna-amt">${loot.base} ${DNA_ICON}</b> DNA</div>` +
    lines.join("");
}

// Opens the looting popup for a defeated stage. Returns false when the
// stage carries no loot data (or the popup markup is missing, as in the
// node test stubs) so the caller can fall back to continueBattle().
function openLootPopup(loot) {
  if (!loot) return false;
  if (!$("#loot-overlay")) return false;
  const pm = playerMon();
  const sp = pm ? specById(pm.speciesId) : null;
  $("#loot-player-emoji").textContent = sp ? sp.emoji : "🐣";
  $("#loot-player-name").textContent = pm ? pm.name : "Your monster";
  // The Looting stat line — the value wears the same gold highlight as the
  // Speed number in the initiative popup. DOM nodes (textContent) only.
  const statEl = $("#loot-player-stat");
  statEl.innerHTML = "";
  const b = document.createElement("span");
  b.className = "initiative-speed-num";
  b.textContent = String(lootingSkillOf(pm));
  statEl.appendChild(document.createTextNode("Looting "));
  statEl.appendChild(b);
  // Face-down dice in the preview — the same "+ 🎲 🎲" markup as the other
  // roll popups, with the gold "+" hint and the idle shake.
  $("#loot-player-dice").innerHTML =
    `<span class="dice-plus-hint">+</span>` +
    `<span class="dice idle">🎲</span><span class="dice idle">🎲</span>`;
  // The popup keeps its window size through the whole looting phase
  // (Tommy): the "Total:" row and the outcome box only fill once the dice
  // land — while empty they keep the FILLED box's size (CSS
  // #loot-modal reserves the height + visibility:hidden), so the window
  // never grows or shrinks mid-phase.
  $("#loot-player-total").innerHTML = "";
  $("#loot-player-total").classList.add("hidden");
  $("#loot-info").innerHTML = lootInfoHtml(loot);
  $("#loot-result").innerHTML = "";
  $("#loot-result").classList.add("hidden");
  // The roll button is live; Continue stays hidden until the dice land.
  // Both share ONE footer grid cell (the .loot-actions swap pattern), so
  // the window keeps its size when the label swaps.
  const rollBtn = $("#btn-roll-loot");
  rollBtn.disabled = false;
  rollBtn.classList.remove("hidden");
  $("#btn-continue-loot").classList.add("hidden");
  // Remember the roll so the commit path can read it back. The rolled
  // flag is reset HERE (Tommy): the battle object is SHARED across the
  // whole run (continueBattle only moves stageIdx), so the flag set by a
  // previous stage's loot roll (e.g. the Training Slime's) would still be
  // true on the next stage's popup — and onRollLoot would bail out on the
  // stale flag, making "Roll for Loot" do NOTHING (the Training Piñata
  // bug). Each loot popup opens a fresh roll for its own stage.
  battle && (battle.lootRollPending = loot);
  battle && (battle.lootRolled = false);
  $("#loot-overlay").classList.remove("hidden");
  return true;
}

// Green "Roll for Loot" handler (wired once in init): shake the dice, land
// the 2d6, add the player monster's Looting stat, resolve the thresholds
// (top-down — the highest reached wins), credit the DNA and swap in the
// green "Continue" button. The result stays on screen until Continue.
async function onRollLoot() {
  const loot = battle && battle.lootRollPending;
  if (!loot || battle.lootRolled) return;
  battle.lootRolled = true;
  const btn = $("#btn-roll-loot");
  btn.disabled = true;
  btn.classList.add("hidden"); // the roll button disappears; Continue takes its place
  // 1) Rolling: face-down dice shake with the dice-rattle sound.
  playDiceRollSfx();
  $("#loot-player-dice").innerHTML =
    `<span class="dice rolling">🎲</span><span class="dice rolling">🎲</span>`;
  await wait(LOOT_ROLL_MS);
  if (!battle) return; // the run was abandoned while the dice shook
  // 2) The roll lands: dice faces + equation, exactly like the other rolls.
  const roll = roll2d6();
  $("#loot-player-dice").innerHTML = initiativeDiceHtml(roll.faces, roll.total);
  // 3) Total: 2d6 + the player monster's Looting stat.
  const pm = playerMon();
  const looting = lootingSkillOf(pm);
  const total = roll.total + looting;
  const totalEl = $("#loot-player-total");
  totalEl.innerHTML = "";
  totalEl.appendChild(document.createTextNode("Total: "));
  const tNum = document.createElement("span");
  tNum.className = "initiative-total-num";
  tNum.textContent = String(total);
  totalEl.appendChild(tNum);
  totalEl.classList.remove("hidden");
  // 4) Threshold check — tiers sorted top-down, the highest reached wins.
  const tiers = [...loot.bonus].sort((a, b) => b.at - a.at);
  const tier = tiers.find((t) => total >= t.at) || null;
  const bonus = tier ? tier.dna : 0;
  const earned = loot.base + bonus;
  addDna(earned);
  // The outcome line: how much DNA was earned and which threshold was hit.
  const res = $("#loot-result");
  const outcome = tier
    ? `Threshold ${tier.at}+ reached! +${bonus} bonus DNA.`
    : `No bonus threshold reached.`;
  res.innerHTML =
    `<div class="loot-outcome">You scavenged <b class="loot-dna-amt">${earned} ${DNA_ICON} DNA</b>!</div>` +
    `<div class="loot-outcome-sub ${tier ? "win" : "lose"}">${outcome}</div>`;
  res.classList.remove("hidden");
  // The result sting: a victory flourish when a bonus was hit, the plain
  // continue sound otherwise — the same sound family as the other rolls.
  if (tier) playInitiativeWinSfx();
  else playContinueSfx();
  // 5) Continue takes over the footer — the popup stays open until clicked.
  $("#btn-continue-loot").classList.remove("hidden");
}

// Green "Continue" handler (wired once in init): the player has read the
// loot result. Closes the popup and moves on — into the Mutation Lab when
// the stage also carries a mutation shop, straight to the next stage
// otherwise (Tommy).
function onContinueLoot() {
  $("#loot-overlay").classList.add("hidden");
  playContinueSfx();
  // The Mutation Lab (Tommy): the shop phase sits BETWEEN the looting phase
  // and the next battle. Every stage carries a lab (`mutations: true`) for
  // now; the lab's "Skip" closes it and continues from there.
  const enc = battle && battle.encounters ? battle.encounters[battle.stageIdx] : null;
  if (enc && enc.mutations && openMutationShop()) return;
  continueBattle();
}

// ---- MUTATION SHOP PHASE (Tommy): the DNA shop between battles ----
//
// "Continue" on the looting popup (or "Begin Looting" on a stage with no
// loot data) opens this gold-bordered popup BEFORE the next battle: the
// player's monster's name, their DNA balance, and 3 random DISTINCT
// mutation offers (re-rolled every visit). Buying spends DNA from the
// balance and applies the mutation PERMANENTLY to the monster. Each offer
// is a ONE-TIME purchase per visit: buying it removes it from the shop and
// the remaining offers stay buyable. The same mutation can be bought again
// in a LATER visit (stacking). The player can keep shopping while DNA
// lasts, or hit "Skip" to leave DNA unspent and continue to the next stage.
// A run lives in memory only (quitting mid-run resets to the lobby), so
// the lab is per-visit state on the battle object — nothing to persist.

// Opens the Mutation Lab for a cleared stage. Returns false when the popup
// markup is missing (e.g. the node test stubs) so the caller falls back to
// continueBattle() — same graceful fallback as openLootPopup().
function openMutationShop() {
  if (!$("#mutation-overlay")) return false;
  // slots: this visit's stock as {id, sold} — the ORDER is fixed for the
  // whole visit and a sold slot keeps its card on screen (Tommy), so the
  // popup's size never changes between purchases.
  // The scripted elemental booster (Tommy): the stage can flag its shop
  // with `booster: true` (the tutorial's stage 1, right after the Training
  // Slime). That visit is GATED on the booster (Tommy): until the booster
  // is bought, the 2 random cards are locked AND the player cannot
  // proceed to the next stage — the booster choice is the tutorial's
  // teaching beat, so nothing else may be acted on first.
  // That visit's FIRST card is ALWAYS the elemental gacha item —
  // "<Type> Booster" of the champion's starter type (offer 1 of 3 moves of
  // that type; the opening mechanism is programmed later) — and the 2
  // remaining slots are still random mutations, keeping the shop at 3 cards.
  // The booster NEVER rolls as one of the random slots: it only ever exists
  // as this first scripted slot (it is not part of the MUTATIONS pool, so
  // the random roll cannot pick it even in principle).
  // The scripted ELEMENTAL MUTATION (Tommy): the stage can flag its shop
  // with `elemental: true` (the tutorial's stage 2 — the Training Piñata,
  // right after its looting roll). Same gate shape as the booster visit:
  // the visit's FIRST card is ALWAYS "Elemental Mutation" (rainbow title,
  // 5 DNA) and the 2 random slots are HIDDEN and locked until it is sold.
  // Buying it opens the elemental chooser (openElementalChooser) — 3 random
  // types the monster does not have — and the pick adds +1 level to that
  // type on the monster's typeLevels.
  const enc = battle.encounters ? battle.encounters[battle.stageIdx] : null;
  const pm = playerMon();
  const boosterType = enc && enc.booster && pm ? specById(pm.speciesId).type : null;
  const elemental = !!(enc && enc.elemental && pm);
  const scriptedSlots = elemental
    ? [{ elemental: true, sold: false }]
    : (boosterType ? [{ booster: true, type: boosterType, sold: false }] : []);
  battle.mutationShop = {
    championId: battle.championId,
    slots: [
      ...scriptedSlots,
      ...rollMutationOffers(elemental || boosterType ? 2 : 3).map((id) => ({ id, sold: false })),
    ],
  };
  // The title (Tommy): "<MonsterName> is mutating!" — the word MUTATING
  // carries the rainbow animation (CSS .mutating-rainbow). The old
  // "Mutate your …?" sub-line is gone (Tommy).
  const title = $("#mutation-title");
  if (title) {
    const name = pm ? pm.name : "Monster";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = `${name} is `;
    const rainbow = document.createElement("span");
    rainbow.className = "mutating-rainbow";
    rainbow.textContent = "MUTATING!";
    title.textContent = "🧬 ";
    title.appendChild(nameSpan);
    title.appendChild(rainbow);
  }
  // The champion's icon (Tommy): the species emoji with the idle bob
  // (CSS .mutation-hero-emoji), inside its gold border. Tapping it opens
  // the monster detail popup — the current stats, mutations included.
  const hero = $("#mutation-hero-emoji");
  if (hero) hero.textContent = pm ? specById(pm.speciesId).emoji : "🐣";
  renderMutationShop();
  $("#mutation-overlay").classList.remove("hidden");
  return true;
}

function renderMutationShop() {
  const shop = battle && battle.mutationShop;
  if (!shop) return;
  const bal = $("#mutation-dna-balance");
  if (bal) bal.innerHTML = `Your DNA: <b class="loot-dna-amt">${state.dna} ${DNA_ICON}</b>`;
  const list = $("#mutation-cards");
  if (!list) return;
  list.innerHTML = "";
  // The shop ALWAYS renders its slots in a FIXED order (Tommy): every slot
  // keeps its card on screen for the whole visit — a bought-out slot's
  // card stays EXACTLY as it was (same text, same layout, same line
  // wraps) faded out with a "Sold!" badge over it (.sold). The card is
  // never rebuilt smaller, so the gold-bordered window never changes size
  // after a purchase.
  for (const slot of shop.slots || []) {
    // The scripted elemental mutation (Tommy): its own card build — no
    // mutation def behind it. The title "Elemental Mutation" carries the
    // rainbow animation (CSS .mutating-rainbow, same as the shop title).
    // Buying it spends ELEMENTAL_MUTATION_COST DNA and opens the elemental
    // chooser (openElementalChooser) on top of the lab.
    if (slot.elemental) {
      const card = document.createElement("div");
      card.className = slot.sold
        ? "mutation-card rarity-uncommon mutation-card-sold"
        : "mutation-card rarity-uncommon";
      const info = document.createElement("div");
      info.className = "mutation-info";
      const title = document.createElement("div");
      title.className = "mutation-title mutating-rainbow";
      title.textContent = "Elemental Mutation";
      const desc = document.createElement("div");
      desc.className = "mutation-desc";
      desc.textContent = "Gain +1 level of a new elemental type";
      info.appendChild(title);
      info.appendChild(desc);
      // No cost line on the card (Tommy): the Buy button carries the price
      // ("Buy · 5 🧬") — same rule as the booster and mutation cards.
      const btn = document.createElement("button");
      btn.className = "btn primary mutation-buy";
      btn.textContent = `Buy · ${ELEMENTAL_MUTATION_COST} ${DNA_ICON}`;
      btn.disabled = slot.sold || state.dna < ELEMENTAL_MUTATION_COST;
      if (!slot.sold) btn.addEventListener("click", () => onBuyElemental(slot));
      // Strike-through on the name (Tommy): the sold marker — no "Sold!"
      // text, nothing added to the layout, so the window never resizes.
      if (slot.sold) title.classList.add("mutation-title-sold");
      card.appendChild(info);
      card.appendChild(btn);
      list.appendChild(card);
      continue;
    }
    // The scripted elemental booster (Tommy): its own card build — no
    // mutation def behind it. Buying it spends BOOSTER_COST DNA and opens
    // the move chooser (openBoosterChooser) on top of the lab.
    if (slot.booster) {
      const typeName = TYPES[slot.type] ? TYPES[slot.type].name : "Elemental";
      // The type emoji leads the card name (Tommy): "🍃 Grass Booster" —
      // same emoji the type badges use everywhere else.
      const typeEmoji = TYPES[slot.type] ? TYPES[slot.type].emoji : "";
      const card = document.createElement("div");
      // The rarity class drives the card's border + title colour (style.css
      // .mutation-card.rarity-*): the booster is Uncommon — GREEN. The
      // tutorial's reward screen (the Training Slime fight, stage 1 — the
      // ONLY place a booster stage exists) also glows the card gold
      // (.tutorial-glow, style.css) to draw the player's eye to it. The glow
      // is REMOVED once the booster is bought (Tommy) — a sold card no longer
      // needs to draw the player's eye.
      card.className = slot.sold
        ? "mutation-card rarity-uncommon mutation-card-sold"
        : "mutation-card rarity-uncommon tutorial-glow";
      const info = document.createElement("div");
      info.className = "mutation-info";
      const title = document.createElement("div");
      title.className = "mutation-title";
      title.textContent = `${typeEmoji} ${typeName} Booster`.trim();
      const desc = document.createElement("div");
      desc.className = "mutation-desc";
      // The rule text (Tommy): "Learn 1 of 3 <type emoji> moves" — the type
      // emoji stands in for the element (GRASSICON → 🍃 on a Grass booster).
      desc.textContent = `Learn 1 of 3 ${typeEmoji} moves`;
      info.appendChild(title);
      info.appendChild(desc);
      // No cost line on the card (Tommy): the Buy button already carries
      // the price ("Buy · 3 🧬"), so a separate "3 🧬 DNA" line would be
      // redundant.
      const btn = document.createElement("button");
      btn.className = "btn primary mutation-buy";
      btn.textContent = `Buy · ${BOOSTER_COST} ${DNA_ICON}`;
      // Same affordability rule as the mutations, plus the 6-move cap: a
      // monster that already knows MAX_MOVES can learn nothing more.
      btn.disabled = slot.sold || state.dna < BOOSTER_COST || moveCapReached(shop.championId);
      if (!slot.sold) btn.addEventListener("click", () => onBuyBooster(slot));
      // Strike-through on the name (Tommy): the sold marker — no "Sold!"
      // text, nothing added to the layout, so the window never resizes.
      if (slot.sold) title.classList.add("mutation-title-sold");
      card.appendChild(info);
      card.appendChild(btn);
      list.appendChild(card);
      continue;
    }
    const def = mutById(slot.id);
    if (!def) continue;
    // Hidden until the scripted card is bought (Tommy): on the gated
    // booster or elemental visit the 2 random cards are not merely locked —
    // they are HIDDEN (display:none, .mutation-card-hidden) until the
    // scripted slot is sold, so only the scripted card shows while the gate
    // holds. The slot list is untouched: the cards exist in the DOM and
    // appear the moment the scripted slot is bought (renderMutationShop runs
    // again from onBuyBooster / onBuyElemental).
    const hidden = scriptPending();
    const card = document.createElement("div");
    card.className = (slot.sold ? "mutation-card mutation-card-sold" : "mutation-card") +
      (hidden ? " mutation-card-hidden" : "");
    const info = document.createElement("div");
    info.className = "mutation-info";
    // textContent-only build (no user data in the labels):
    const title = document.createElement("div");
    title.className = "mutation-title";
    title.textContent = def.name;
    const desc = document.createElement("div");
    desc.className = "mutation-desc";
    desc.textContent = def.desc;
    info.appendChild(title);
    info.appendChild(desc);
    // No cost line on the card (Tommy): the Buy button already carries the
    // price ("Buy · N 🧬"), so a separate "N 🧬 DNA" line would be
    // redundant — same rule as the booster card.
    const btn = document.createElement("button");
    btn.className = "btn primary mutation-buy";
    btn.textContent = `Buy · ${def.cost} ${DNA_ICON}`;
    // Disabled only when the DNA balance cannot pay — the same mutation
    // stays buyable (stacking) for as long as the player can afford it.
    // A sold slot's button is disabled: the slot is spent for this visit.
    // On the gated booster/elemental visit (Tommy) the whole card is HIDDEN
    // until the scripted slot is bought — the button is disabled as well so
    // the lock also holds for any path that reaches it. The handler guard
    // lives in onBuyMutation (the logic must not depend on the DOM).
    btn.disabled = slot.sold || scriptPending() || state.dna < def.cost;
    if (!slot.sold) btn.addEventListener("click", () => onBuyMutation(def.id));
    card.appendChild(info);
    card.appendChild(btn);
    // Strike-through on the name (Tommy): the sold marker — no "Sold!"
    // text, nothing added to the layout, so the card's box is the exact
    // size it was before the purchase.
    if (slot.sold) title.classList.add("mutation-title-sold");
    list.appendChild(card);
  }
  // The skip button stays enabled the whole visit — the player is never
  // forced to spend DNA — EXCEPT on the gated scripted visit (Tommy): there
  // it is disabled until the scripted card is bought, and the guard in
  // onSkipMutations() blocks the flow regardless. Its label names the NEXT
  // stage (Tommy): "Next Stage: <StageName> ▶". The button fires on one
  // tap (Tommy): the old hold-to-confirm is gone.
  const skip = $("#btn-mutation-skip");
  if (skip) {
    const next = battle.encounters && battle.encounters[battle.stageIdx + 1];
    skip.textContent = next ? `Next Stage: ${next.name} ▶` : "Next Stage ▶";
    skip.disabled = scriptPending();
  }
}

// The booster gate (Tommy): true while the visit carries an UNSOLD booster
// slot (the tutorial's first shop). While it holds: the random cards' buy
// buttons are locked (see renderMutationShop) and the player cannot proceed
// to the next stage (see onSkipMutations).
function boosterPending() {
  const shop = battle && battle.mutationShop;
  return !!(shop && (shop.slots || []).some((s) => s.booster && !s.sold));
}

// The scripted-card gate (Tommy): true while the visit carries ANY unsold
// scripted slot — the booster (stage 1) or the elemental mutation (stage 2).
// While it holds, exactly like the booster gate: the random cards are hidden
// and locked, and the player cannot proceed to the next stage.
function scriptPending() {
  const shop = battle && battle.mutationShop;
  return !!(shop && (shop.slots || []).some((s) => (s.booster || s.elemental) && !s.sold));
}

// ---- ELEMENTAL BOOSTER: buying it teaches one move (Tommy) ----
//
// Buying the booster spends BOOSTER_COST DNA, marks its slot sold (the gate
// lifts, the shop card fades under "Sold!" like any other purchase) and
// opens the move chooser ON TOP of the Mutation Lab. The chooser offers 3
// RANDOM moves of the monster's OWN elemental type — re-rolled on every
// purchase — and the player picks ONE, which joins the monster's move set
// (m.moves is the single source of truth: the battle buttons, the stat popup
// and the detail card all read it).
//
// Two exclusions on the offered pool (Tommy):
//   • STARTING ABILITIES never appear — the pool is BOOSTER_MOVES only, so
//     Leaf Claw / Vine Whip / Splash / Ember … can never be offered.
//   • A monster CANNOT be offered a move it already knows.
// The move cap (MAX_MOVES) is checked BEFORE the purchase: a monster at the
// cap has its booster card disabled, so it can never spend DNA on a move it
// cannot learn.

// The booster's move pool for one monster: every BOOSTER move of the
// monster's own elemental type that it does NOT already know. `type`
// overrides the own type (Tommy): the Elemental Mutation's second step
// offers the moves of the NEWLY CHOSEN type instead.
function boosterMovePool(m, type) {
  if (!m) return [];
  const t = type || m.type || (specById(m.speciesId) || {}).type;
  const known = m.moves || [];
  return Object.values(BOOSTER_MOVES).filter((mv) =>
    mv.type === t && !known.includes(mv.id));
}

// The SHARED move meta line (Tommy): "Cost: <emoji> n · Power N" — the exact
// wording EVERY move box renders: the combat move-select buttons (renderMoves),
// the hit-roll popup's move box, the battle stat popup's move boxes,
// showMoveRulesPopup and the booster chooser. Extracted here so those surfaces
// can never drift apart in wording again. Cost in green (.mc) FIRST, power in
// gold (.mp), any rider (poison) last; a free move reads "Cost: Free".
// The rider tail of the meta line (Tommy): everything after Cost/Power —
// the debuff/buff riders and, for Charge Up, its conditional burst text.
// Shared by moveMetaLineHtml and moveCardMetaHtml so the wording cannot
// drift between the combat boxes and the compendium/detail cards. The
// burst text names the acting monster (actorName) when the caller passes
// one (the combat move buttons know it; the pre-battle cards and popups
// do not and render the generic wording instead).
function moveRidersHtml(mv, actorName) {
  const power = mv.fixedDamage ? `<span class="mp">${mv.fixedDamage} dmg</span>`
    : mv.power ? `<span class="mp">Power ${mv.power}</span>` : "Buff ATK";
  // The colon on BOTH branches (Tommy): "Cost: 🍃 1" for a paid move, matching
  // the free branch's "Cost: Free" — one wording everywhere.
  const cost = mv.cost
    ? Object.entries(mv.cost).map(([t, n]) => `Cost: ${TYPES[t].emoji} ${n}`).join(" + ")
    : "Cost: Free";
  // Poison rider (Tommy): a move that applies poison stacks on hit (Stinky
  // Miasma) shows it LAST — "· +5 Poison" — so every move box (buttons,
  // popups, rules) tells the same story: cost → power → other effects.
  // NO ☠️ icon (Tommy): the debuff word carries the meaning on its own.
  // ONLY the word "Poison" is INTERACTIVE (Tommy): hovering (desktop) or
  // pressing/tapping (mobile) it shows what Poison means via the shared
  // #mut-tip mechanism (wireMutationTags) — same tip shape as the combat
  // poison badge; the "+N" stacks count in front of it is plain text. The
  // native title attribute stays as the hover fallback.
  const poison = mv.poison
    ? ` · <span class="mv-poison-stack">+${mv.poison}</span> ` +
      `<span class="mv-rider poison-rider" data-poison-tip="${POISON_TIP_TEXT}" title="${escapeAttr(POISON_TITLE_TEXT)}">Poison</span>`
    : "";
  // Tangle rider (Tommy): Web Shot's stacks ride LAST, after poison —
  // "· +1 Tangle". NO 🕸️ icon and ONLY the word "Tangle" interactive (Tommy):
  // same shape as the poison rider — the "+N" stacks count in front of it
  // is plain text, the hover/tap tip is the shared #mut-tip mechanism.
  const web = mv.web
    ? ` · <span class="mv-web-stack">+${mv.web}</span> ` +
      `<span class="mv-rider web-rider" data-poison-tip="${TANGLE_TIP_TEXT}" title="${escapeAttr(TANGLE_TITLE_TEXT)}">Tangle</span>`
    : "";
  // Chill rider (Tommy): Frosty Flippers' stacks ride LAST, after poison and
  // web — "· +1 Chill". Same shape as the Tangle rider: NO 🧊 icon, ONLY the
  // word "Chill" interactive (hover/tap tip), the "+N" count is plain text.
  const chill = mv.chill
    ? ` · <span class="mv-chill-stack">+${mv.chill}</span> ` +
      `<span class="mv-rider chill-rider" data-poison-tip="${CHILL_TIP_TEXT}" title="${escapeAttr(CHILL_TITLE_TEXT)}">Chill</span>`
    : "";
  // Daze rider (Tommy): Hypnotic Gaze's stacks ride after Chill —
  // "· +1 Daze". Same shape as the others: NO 💫 icon, ONLY the word
  // "Daze" interactive (hover/tap tip), the "+N" count is plain text.
  const daze = mv.daze
    ? ` · <span class="mv-daze-stack">+${mv.daze}</span> ` +
      `<span class="mv-rider daze-rider" data-poison-tip="${DAZE_TIP_TEXT}" title="${escapeAttr(DAZE_TITLE_TEXT)}">Daze</span>`
    : "";
  // Tendrils rider (Tommy): Mind Tendrils' effect rides after Daze —
  // "· Tendrils". NOT a stacks rider: there is no "+N" count, only the
  // WORD "Tendrils" interactive (hover/tap tip) — the tip carries the
  // whole effect text. NO icon (Tommy): no visual badge exists for it.
  const tendrils = mv.tendrils
    ? ` · <span class="mv-rider tendrils-rider" data-poison-tip="${TENDRILS_TIP_TEXT}" title="${escapeAttr(TENDRILS_TITLE_TEXT)}">Tendrils</span>`
    : "";
  // Burn rider (Tommy): Flaming Feathers' stacks ride LAST, after poison,
  // web and chill — "· +20 Burn". Same shape as the others: NO 🔥 icon, ONLY
  // the word "Burn" interactive (hover/tap tip), the "+N" count is plain text.
  const burn = mv.burn
    ? ` · <span class="mv-burn-stack">+${mv.burn}</span> ` +
      `<span class="mv-rider burn-rider" data-poison-tip="${BURN_TIP_TEXT}" title="${escapeAttr(BURN_TITLE_TEXT)}">Burn</span>`
    : "";
  // The "Gain" word (Tommy): when a move's rider buff/debuff lands on the
  // USER (self-applied — Heat, Armor, Exposed), the meta line says "Gain"
  // before the stacks — the same wording as the "Gain Puffed Up" state
  // line. PLAIN text (mv-gain-word, white like the state line's "Gain"),
  // only the debuff/buff WORD is interactive. Target-applied riders
  // (poison/web/chill/burn/drown/corrode on the hit target) never gain it.
  const gainWord = ` · <span class="mv-gain-word">Gain </span>`;
  // Heat rider (Tommy): Flaming Fur's stacks ride after poison, web, chill
  // and burn — "· Gain +1 Heat" (self-applied — the Gain word rides it).
  const heat = mv.heat
    ? gainWord +
      `<span class="mv-heat-stack">+${mv.heat}</span> ` +
      `<span class="mv-rider heat-rider" data-poison-tip="${HEAT_TIP_TEXT}" title="${escapeAttr(HEAT_TITLE_TEXT)}">Heat</span>`
    : "";
  // Armor rider (Tommy): Shell Smash's stacks ride LAST, after Heat —
  // "· Gain +5 Armor" (self-applied — the Gain word rides it). Same shape
  // as the others: NO icon, ONLY the word "Armor" interactive (hover/tap
  // tip), the "+N" count is plain text.
  const armor = mv.armor
    ? gainWord +
      `<span class="mv-armor-stack">+${mv.armor}</span> ` +
      `<span class="mv-rider armor-rider" data-poison-tip="${ARMOR_TIP_TEXT}" title="${escapeAttr(ARMOR_TITLE_TEXT)}">Armor</span>`
    : "";
  // Corrode rider (Tommy): Gecko Spit's stacks ride LAST, after Armor —
  // "· +1 Corrode". Same shape as the others: NO icon, ONLY the word
  // "Corrode" interactive (hover/tap tip), the "+N" count is plain text.
  const acid = mv.acid
    ? ` · <span class="mv-acid-stack">+${mv.acid}</span> ` +
      `<span class="mv-rider acid-rider" data-poison-tip="${ACID_TIP_TEXT}" title="${escapeAttr(ACID_TITLE_TEXT)}">Corrode</span>`
    : "";
  // Drown rider (Tommy): Gush's stacks ride LAST, after Corrode —
  // "· +2 Drown". Same shape as the others: NO 🌊 icon, ONLY the word
  // "Drown" interactive (hover/tap tip), the "+N" count is plain text.
  const drown = mv.drown
    ? ` · <span class="mv-drown-stack">+${mv.drown}</span> ` +
      `<span class="mv-rider drown-rider" data-poison-tip="${DROWN_TIP_TEXT}" title="${escapeAttr(DROWN_TITLE_TEXT)}">Drown</span>`
    : "";
  // Exposed rider (Tommy): Lightning Dive's stacks ride LAST, after Drown.
  // "Gain +1 Exposed" (Tommy): when a move's rider buff/debuff lands on the
  // USER, the meta line says "Gain" before the stacks — the same wording as
  // the "Gain Puffed Up" state line. Same shape as the others: NO icon, ONLY
  // the word "Exposed" interactive (hover/tap tip), the "+N" count is plain
  // text.
  const exposed = mv.exposed
    ? gainWord +
      `<span class="mv-exposed-stack">+${mv.exposed}</span> ` +
      `<span class="mv-rider exposed-rider" data-poison-tip="${EXPOSED_TIP_TEXT}" title="${escapeAttr(EXPOSED_TITLE_TEXT)}">Exposed</span>`
    : "";
  // Charge rider (Tommy): Charge Up's stacks ride LAST, after Exposed —
  // "Gain +1 Charge" (self-applied — the Gain word rides it). Same shape as
  // the others: NO icon, ONLY the word "Charge" interactive (hover/tap tip),
  // the "+N" count is plain text.
  let charge = mv.charge
    ? gainWord +
      `<span class="mv-charge-stack">+${mv.charge}</span> ` +
      `<span class="mv-rider charge-rider" data-poison-tip="${CHARGE_TIP_TEXT}" title="${escapeAttr(CHARGE_TITLE_TEXT)}">Charge</span>`
    : "";
  // The charge burst sentence (Tommy): a move that SPENDS Charge for extra
  // damage (chargeSpend) tells the whole story right after the gain —
  // "Gain +1 Charge. Then, if MONSTERNAME has 2 Charges, spend them to deal
  // an extra 35 damage". MONSTERNAME is the acting monster (the combat move
  // buttons pass it); without a name the sentence uses the generic wording.
  // WHITE (.mv-effect-word) — the GENERAL RULE (Tommy): effect-description
  // text in a move text box is never the muted meta-line grey. Only the
  // "Charge" word in the gain rider stays interactive.
  let burst = "";
  if (mv.chargeSpend) {
    const who = actorName ? escapeAttr(actorName) : "you";
    const tail = actorName ? `has ${mv.chargeSpend} Charges` : `have ${mv.chargeSpend} Charges`;
    burst = `. <span class="mv-effect-word">Then, if ${who} ${tail}, spend them to deal an extra ${mv.chargeBonus} damage</span>`;
  }
  return (cost ? `<span class="mc">${cost}</span> · ${power}` : power) + poison + web + chill + daze + tendrils + burn + heat + armor + acid + drown + exposed + charge + burst;
}

// The shared meta line (Cost → Power → riders) — the ONE string every move
// box renders (combat buttons, hit-roll popup, stat popup, booster chooser).
// No actor name here; callers that know the acting monster (the combat move
// buttons) build the line through moveRidersHtml instead so the burst text
// can name it.
function moveMetaLineHtml(mv) {
  return moveRidersHtml(mv);
}

// The state word line (Tommy): moves that put the user into a state (Puff
// Up → "Puffed Up") render an EXTRA line in the combat move-select button,
// the hit-roll popup's move box and the battle stat popup's move boxes —
// "Gain Puffed Up" (Tommy's wording): the verb "Gain" is WHITE like the
// state word but is NOT interactive; only the STATE's name can be clicked
// (mobile) or hovered (desktop) to see the state's full text via the shared
// #mut-tip mechanism (wireMutationTags). The tip rides the move's `state`
// field ("|"-separated lines), same payload as the compendium card's inline
// state word; the native title attribute stays as the hover fallback. NO
// reminder line for the other moves (Tommy): a move with no `state` renders
// nothing here — a `rules` text repeating the rider already in the meta line
// was an unwanted reminder in the combat text box.
function moveRuleLineHtml(mv) {
  if (!mv.state) return "";
  const tip = escapeAttr(mv.state.tip);
  const title = escapeAttr(mv.state.tip.replace(/\|/g, " "));
  return `<span class="mt mv-rules-line"><span class="mv-gain-word">Gain</span> ` +
    `<span class="mv-rider" data-poison-tip="${tip}" title="${title}">${mv.state.name}</span></span>`;
}

// 3 random DISTINCT moves from the pool — re-rolled on every purchase, so a
// later booster never shows the same three (Tommy). Fewer than 3 eligible
// moves simply offers fewer. `type` is passed through to boosterMovePool
// (the Elemental Mutation's second step offers the new type's moves).
function rollBoosterMoves(m, type) {
  const pool = boosterMovePool(m, type);
  const offers = [];
  while (pool.length && offers.length < 3) {
    offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
  }
  return offers;
}

// Buying the booster: pay, mark the slot sold, then open the chooser. The
// DNA is spent and the slot sold HERE (not when a move is picked) so the
// shop's state stays consistent even if the chooser is dismissed.
function onBuyBooster(slot) {
  const shop = battle && battle.mutationShop;
  if (!shop || !slot || slot.booster !== true || slot.sold) return;
  if (state.dna < BOOSTER_COST) return;
  const m = state.monsters.find((x) => x.id === shop.championId);
  if (!m) return;
  // The cap is a hard rule: never spend DNA on a move the monster cannot take.
  if ((m.moves || []).length >= MAX_MOVES) return;
  const slotIdx = (shop.slots || []).indexOf(slot);
  if (slotIdx < 0) return;
  state.dna -= BOOSTER_COST;
  shop.slots[slotIdx].sold = true;
  renderTopbar();
  save();
  playInitiativeWinSfx();
  renderMutationShop();
  openBoosterChooser(m, slot.type);
}

// The chooser popup (Tommy): 3 rows, one per offered move. Each row is a
// MOVE BOX styled exactly like the combat move-select buttons (.move-grid
// .btn — name line, elemental + category badges, muted "Power N · Cost …"
// line) with the SAME fixed height, so the three boxes are always identical
// in size. The "Learn" button sits OUTSIDE the box, to its right. Tapping
// the box itself opens the move's full rules popup (data-move-id, wired per
// open below). Picking one teaches it and closes the popup. Returns false
// when the markup is missing (the node test stubs) so the caller degrades
// gracefully — the DNA is already spent and the slot already sold by then.
function openBoosterChooser(m, type) {
  if (!$("#booster-overlay")) return false;
  const offers = rollBoosterMoves(m, type);
  if (!offers.length) return false; // nothing left to teach — no popup
  // The offer record tracks the open chooser for the battle flow; the
  // Elemental Mutation's second step also opens this chooser, and the node
  // test stubs call it without a battle — guard the assignment.
  if (battle) battle.boosterOffer = { monsterId: m.id, type, offers };
  const typeName = TYPES[type] ? TYPES[type].name : "Elemental";
  const sub = $("#booster-sub");
  if (sub) sub.textContent = `Choose 1 of 3 ${typeName} moves for ${m.name}.`;
  const list = $("#booster-cards");
  if (!list) return false;
  list.innerHTML = "";
  for (const id of offers) {
    const mv = moveById(id);
    if (!mv) continue;
    // The row: the move box on the left, its Learn button on the right.
    const row = document.createElement("div");
    row.className = "booster-move-row";
    // The move box mirrors the combat move-select button (.move-grid .btn):
    // name on its own line, the elemental + category badges beneath, then
    // the muted "Power N · Cost …" line with the same gold/green accents.
    // data-move-id identifies the move for the rules popup wired below.
    const box = document.createElement("div");
    box.className = "booster-move-box";
    box.dataset.moveId = mv.id;
    box.title = "View ability rules";
    const name = document.createElement("span");
    // Element-coloured name (Tommy): same mv-type-<type> class as every other
    // move display (moveLabelHtml, combat buttons, stat popup).
    name.className = mv.type ? `mv-name mv-type-${mv.type}` : "mv-name";
    name.textContent = mv.name;
    box.appendChild(name);
    // innerHTML for the badges + meta line only: move names and the type
    // table are developer-controlled, and this matches how every other move
    // display builds its badges (combatantDetailFoot, showMoveRulesPopup).
    box.insertAdjacentHTML("beforeend",
      `${moveTypeTag(mv)} ${catBadgeHtml(mv.cat)}`);
    // The meta line is built by the SHARED helper (moveMetaLineHtml) — the
    // exact same string the combat move-select buttons render, so the two
    // boxes can never drift apart in wording again.
    box.insertAdjacentHTML("beforeend", `<span class="mt">${moveMetaLineHtml(mv)}</span>`);
    const btn = document.createElement("button");
    btn.className = "btn primary booster-pick";
    btn.textContent = "Learn";
    // stopPropagation: the Learn button sits INSIDE the clickable row, so
    // its click must not also open the rules popup.
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onPickBoosterMove(m.id, id);
    });
    row.appendChild(box);
    row.appendChild(btn);
    list.appendChild(row);
  }
  // Tapping a move BOX opens its full rules text (Tommy): the same ability
  // rules popup the battle stat popup uses. Wired per-open because the
  // cards are rebuilt each time; the row itself is not clickable.
  for (const box of list.querySelectorAll(".booster-move-box")) {
    box.addEventListener("click", (e) => {
      // The Poison/Tangle rider word shows its tip, not the rules popup
      // (Tommy) — same guard as the combat move buttons.
      if (e.target.closest && e.target.closest(".mv-rider")) return;
      showMoveRulesPopup(box.dataset.moveId);
    });
  }
  $("#booster-overlay").classList.remove("hidden");
  return true;
}

// The pick (Tommy): teach the chosen move — push it onto the monster's move
// set (m.moves is what the battle buttons, the stat popup and the detail
// card all read), persist, and close the chooser. Re-picking an already
// known move is impossible: the offer pool excludes known moves.
function onPickBoosterMove(monsterId, moveId) {
  const m = state.monsters.find((x) => x.id === monsterId);
  const mv = moveById(moveId);
  if (!m || !mv) return;
  if ((m.moves || []).includes(moveId)) return; // already known — ignore
  if ((m.moves || []).length >= MAX_MOVES) return; // cap — ignore
  m.moves.push(moveId);
  // The roster record IS the live move set: playerMon() resolves the
  // champion from state.monsters by id, so the battle buttons and the stat
  // popup pick the new move up on the next render — no second copy to sync.
  save();
  playInitiativeWinSfx();
  const overlay = $("#booster-overlay");
  if (overlay) overlay.classList.add("hidden");
  if (battle) battle.boosterOffer = null;
  toast(`${mv.name} learned!`);
  renderMutationShop();
}

// Buying a mutation: pay from the DNA balance, apply it PERMANENTLY to the
// champion (m.mutations is the record; the run's live stats + pristine copy
// are updated so the bonus is visible right away), play the purchase sting,
// and re-render the shop. The bought slot is marked sold but STAYS on
// screen (faded, "Sold!" badge) so the window never changes size; the same
// mutation can still appear (and be bought) in a LATER visit — each
// purchase keeps a copy in m.mutations (stacking).
function onBuyMutation(id) {
  const shop = battle && battle.mutationShop;
  const def = mutById(id);
  if (!shop || !def) return;
  // The scripted-card gate (Tommy): on the tutorial's first shop the booster
  // must be bought FIRST, and on the Piñata shop the Elemental Mutation must
  // be bought FIRST — every random card is locked until the scripted slot is
  // sold (the render disables the buttons too; this guard is the logic).
  if (scriptPending()) return;
  // One-time stock per visit: only unsold slots can be bought.
  const offerIdx = (shop.slots || []).findIndex((s) => s.id === id && !s.sold);
  if (offerIdx < 0) return;
  if (state.dna < def.cost) return;
  const m = state.monsters.find((x) => x.id === shop.championId);
  if (!m) return;
  // Bought out (Tommy): the slot stays on screen — its card is marked sold
  // and fades under the "Sold!" badge, so the window never shrinks.
  shop.slots[offerIdx].sold = true;
  state.dna -= def.cost;
  m.mutations.push(id);
  // Apply the bonus to the run: the champion's LIVE stats only — what the
  // battle reads and what the next stage inherits. The pristine snapshot
  // stays the TRUE BASE line (finishBattle restores it onto the roster, and
  // the next run bakes the bonuses on top of it), so the purchase must NOT
  // touch it — updating both would double-count on the following run.
  // "heal" is a one-shot top-up, not a stored stat.
  if (battle && battle.pristine && battle.pristine.id === m.id) {
    for (const k of STAT_KEYS) {
      // Resilience (Tommy): flat-HP mutations raise Resilience by their
      // HP / RESILIENCE_HP points instead of adding to the stat directly.
      if (k === "resilience") {
        if (def.apply.maxHp) {
          const pts = mutHpToResilience(def.apply.maxHp);
          m[k] = (m[k] || 0) + pts;
          m.maxHp += def.apply.maxHp;
        }
        continue;
      }
      if (def.apply[k]) m[k] += def.apply[k];
    }
    if (def.apply.heal) m.hp = Math.min(m.maxHp, m.hp + def.apply.heal);
  }
  renderTopbar();
  save();
  playInitiativeWinSfx();
  toast(`${def.name}! ${def.desc}`);
  renderMutationShop();
}

// Continue button (one tap, Tommy): the player declines the shop (or is done
// buying). Closes the lab and runs the SAME continue flow as the looting
// Continue.

function onSkipMutations() {
  // The scripted-card gate (Tommy): on the tutorial's first shop the player
  // must buy the booster, and on the Piñata shop the Elemental Mutation,
  // before proceeding — the render already disables the button, this guard
  // covers any path that reaches the handler anyway.
  // (Same graceful-fallback shape as openMutationShop: the overlay lookup
  // is null-checked so the node test stubs don't throw.)
  if (scriptPending()) return;
  const overlay = $("#mutation-overlay");
  if (overlay) overlay.classList.add("hidden");
  playContinueSfx();
  continueBattle();
}

// ---- SCRIPTED ELEMENTAL MUTATION: buying it grants a new elemental level
// (Tommy) ----
//
// Buying it spends ELEMENTAL_MUTATION_COST DNA, marks its slot sold (the
// gate lifts, the hidden random cards appear) and opens the elemental
// chooser ON TOP of the Mutation Lab — same shape as the elemental booster.
// The chooser offers 3 random elemental types the monster does NOT have
// (never a type already on its typeLevels) and the player picks ONE: the
// monster gains +1 level of that type on its typeLevels. Battle energy
// generation already reads typeLevels (gainTypeEnergy), so from the next
// battle the monster gains 1 Energy of its OWN type AND 1 Energy of the new
// type at the beginning of each of its turns — no combat changes needed.
// SECOND STEP (Tommy): right after the type pick the move chooser opens on
// top — 3 random moves of the NEWLY CHOSEN type (the same chooser shape as
// the booster: move boxes + "Learn" button). Each type currently carries
// exactly 3 BOOSTER moves, so all three show up. If the monster is at the
// move cap (MAX_MOVES) the step is skipped and the type alone is granted.

// The elemental chooser's type pool: every game type the monster does NOT
// already have a level in. Types with no level are always eligible, even if
// the level is 0 — a level is only ever "had" when it is set.
function elementalTypePool(m) {
  if (!m) return [];
  return Object.keys(TYPES).filter((t) => !(t in (m.typeLevels || {})));
}

// 3 random DISTINCT types from the pool — re-rolled on every purchase.
// Fewer than 3 eligible types simply offers fewer.
function rollElementalTypes(m) {
  const pool = elementalTypePool(m);
  const offers = [];
  while (pool.length && offers.length < 3) {
    offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return offers;
}

// Buying the elemental mutation: pay, mark the slot sold, then open the
// chooser. The DNA is spent and the slot sold HERE (not when a type is
// picked) so the shop's state stays consistent even if the chooser is
// dismissed — same rule as the booster.
function onBuyElemental(slot) {
  const shop = battle && battle.mutationShop;
  if (!shop || !slot || slot.elemental !== true || slot.sold) return;
  if (state.dna < ELEMENTAL_MUTATION_COST) return;
  const m = state.monsters.find((x) => x.id === shop.championId);
  if (!m) return;
  // Never spend DNA when no new type can be offered at all.
  if (!elementalTypePool(m).length) return;
  const slotIdx = (shop.slots || []).indexOf(slot);
  if (slotIdx < 0) return;
  state.dna -= ELEMENTAL_MUTATION_COST;
  shop.slots[slotIdx].sold = true;
  renderTopbar();
  save();
  playInitiativeWinSfx();
  renderMutationShop();
  openElementalChooser(m);
}

// The chooser popup (Tommy): 3 rows, one per offered type — each row is a
// type box (emoji + type name in the type's own colour class) with its
// "Gain" button on the right, laid out exactly like the booster chooser
// rows. Picking one adds +1 level to that type and closes the popup.
// Returns false when the markup is missing (the node test stubs) so the
// caller degrades gracefully — the DNA is already spent and the slot sold.
function openElementalChooser(m) {
  if (!$("#elemental-overlay")) return false;
  const offers = rollElementalTypes(m);
  if (!offers.length) return false; // no new type exists — no popup
  const sub = $("#elemental-sub");
  if (sub) sub.textContent = `Choose 1 new elemental type for ${m.name}.`;
  const list = $("#elemental-cards");
  if (!list) return false;
  list.innerHTML = "";
  for (const type of offers) {
    const t = TYPES[type];
    // The row mirrors the booster chooser: the box on the left, the pick
    // button on the right.
    const row = document.createElement("div");
    row.className = "booster-move-row";
    const box = document.createElement("div");
    box.className = "booster-move-box";
    const name = document.createElement("span");
    // Type-coloured name (Tommy): the same mv-type-<type> class every move
    // display uses for its element.
    name.className = `mv-name mv-type-${type}`;
    name.textContent = `${t.emoji} ${t.name}`;
    box.appendChild(name);
    const btn = document.createElement("button");
    btn.className = "btn primary booster-pick";
    btn.textContent = "Gain";
    // stopPropagation: the button sits inside the row, same shape as the
    // booster chooser.
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onPickElementalType(m.id, type);
    });
    row.appendChild(box);
    row.appendChild(btn);
    list.appendChild(row);
  }
  $("#elemental-overlay").classList.remove("hidden");
  return true;
}

// The pick (Tommy): grant +1 level of the chosen type — bump it on the
// monster's typeLevels (the battle energy generation reads it every turn),
// persist, and close the chooser. Re-picking an already-held type is
// impossible: the offer pool excludes held types.
// SECOND STEP (Tommy): after the grant the move chooser opens on top with
// 3 random moves of the NEWLY CHOSEN type (openBoosterChooser with the type
// passed in — each type carries exactly 3 BOOSTER moves, so all three show
// up). The step is skipped when the move cap holds or the type has no
// unlearned move left — the type alone is granted in that case.
function onPickElementalType(monsterId, type) {
  const m = state.monsters.find((x) => x.id === monsterId);
  if (!m || !TYPES[type]) return;
  if (type in (m.typeLevels || {})) return; // already has it — ignore
  if (!m.typeLevels || typeof m.typeLevels !== "object") m.typeLevels = {};
  m.typeLevels[type] = (m.typeLevels[type] || 0) + 1;
  save();
  playInitiativeWinSfx();
  const overlay = $("#elemental-overlay");
  if (overlay) overlay.classList.add("hidden");
  toast(`+1 ${TYPES[type].emoji} ${TYPES[type].name}!`);
  renderMutationShop();
  // The ability pick for the new type (Tommy): the SAME chooser the booster
  // uses, locked to the newly chosen type. Skipped only when the move is
  // truly impossible (cap or nothing left to learn).
  if ((m.moves || []).length < MAX_MOVES && boosterMovePool(m, type).length) {
    openBoosterChooser(m, type);
  }
}

function showVictoryPopup() {
  if (!$("#victory-overlay")) return;
  // The fallen enemy in the subtitle — falls back to a generic line if the
  // battle is somehow already gone.
  const e = battle && battle.enemy;
  $("#victory-sub").textContent = e
    ? `${e.dummy ? "The" : "Wild"} ${e.name} was defeated!`
    : "The enemy was defeated!";
  $("#victory-overlay").classList.remove("hidden");
  // The victory sting (Tommy): a celebratory flourish the moment the enemy
  // falls — the same win sound family as the other victory stings.
  playInitiativeWinSfx();
}

// PERMADEATH: a monster that dies in battle is dead PERMANENTLY. It is
// removed from the roster the moment the run ends in defeat — no release
// gold, no revival, no tombstone: it simply no longer exists. Also clears
// any breeding lock or champion pick that pointed at the dead monster.
function killMonster(id) {
  const m = state.monsters.find((x) => x.id === id);
  if (!m) return;
  state.monsters = state.monsters.filter((x) => x.id !== id);
  if (partySelection === id) partySelection = null;
  const t = state.matingTimer;
  if (t && (t.aId === id || t.bId === id)) {
    // resolveMating() drops the timer when a locked parent disappears.
    state.matingTimer = null;
  }
  breedSelection = breedSelection.filter((s) => s && s.id !== id);
  save();
}

function finishBattle(won) {
  battle.over = true;
  battle.busy = false;
  // Mutations (Mutation Lab): restore the champion's pristine roster stats.
  // The bonuses were baked into its live stats at run start; the permanent
  // record lives on in m.mutations and every stat reader re-applies them.
  // The snapshot stays the true base line (purchases update only the live
  // stats), so the restore is exact and a NEW run bakes the bonuses onto
  // the base exactly once — no double-count.
  const champ = battle.championId && state.monsters.find((x) => x.id === battle.championId);
  if (champ && battle.pristine) {
    Object.assign(champ, battle.pristine);
  }
  // Battle outcome sting (Tommy): the same flourish/sigh as the roll
  // outcomes — victory when the run is won, defeat when it ends in loss.
  if (won) playInitiativeWinSfx();
  else playInitiativeLoseSfx();
  if (won) {
    // Dungeon cleared (the final stage fell). No completion bonus and no
    // payout — battles pay no gold at all (Tommy).
    toast(`🏆 ${battle.dungeon.name} cleared!`);
    save();
  } else {
    // Name it in the farewell BEFORE the roster removal drops the id.
    const deadName = (battle.championSnapshot || {}).name || "Your monster";
    // The champion fainted — death is PERMANENT: it is removed from the
    // roster right now (it can never fight, breed or be selected again).
    // No salvage gold either — a lost run pays nothing.
    killMonster(battle.championId);
    toast(`💀 ${deadName} died for good…`);
  }
  save();
  renderBattle();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function animateSprite(sel, cls) {
  const el = $(sel);
  if (!el) return;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 250);
}

// Poison cloud animation (Tommy): when a Poison move (Stinky Miasma) lands,
// a few purple circles puff up over the TARGET's sprite and fade. Purely
// cosmetic — the overlay removes itself once the CSS animation finishes
// (longest delay 260ms + 850ms duration; 1200ms is a safe ceiling).
function spawnPoisonCloud(targetEl) {
  if (!targetEl) return;
  const cloud = document.createElement("div");
  cloud.className = "poison-cloud";
  for (let i = 0; i < 5; i++) {
    const c = document.createElement("div");
    c.className = "pc";
    cloud.appendChild(c);
  }
  targetEl.appendChild(cloud);
  setTimeout(() => cloud.remove(), 1200);
}

// Burn burst animation (Tommy): when a move carrying `burn` stacks (Flaming
// Feathers) lands, a few fiery embers flick up over the TARGET's sprite and
// fade — the fire sibling of the poison cloud, same recipe (overlay on the
// sprite, self-removing; longest delay 260ms + 850ms duration, 1200ms safe
// ceiling). Purely cosmetic — never gates the battle flow.
function spawnBurnBurst(targetEl) {
  if (!targetEl) return;
  const burst = document.createElement("div");
  burst.className = "burn-burst";
  for (let i = 0; i < 5; i++) {
    const e = document.createElement("div");
    e.className = "be";
    burst.appendChild(e);
  }
  targetEl.appendChild(burst);
  setTimeout(() => burst.remove(), 1200);
}

// Drown splash animation (Tommy): when a monster takes DROWN damage at the
// beginning of its turn (applyDrownTick), a few water droplets splash up
// over the DROWNING monster's sprite and fall back — the water sibling of
// the burn burst, same recipe (overlay on the sprite, self-removing; longest
// delay ~170ms + 900ms duration, 1200ms safe ceiling). Purely cosmetic —
// never gates the battle flow.
function spawnDrownSplash(targetEl) {
  if (!targetEl) return;
  const splash = document.createElement("div");
  splash.className = "drown-splash";
  for (let i = 0; i < 5; i++) {
    const d = document.createElement("div");
    d.className = "ds";
    splash.appendChild(d);
  }
  targetEl.appendChild(splash);
  setTimeout(() => splash.remove(), 1200);
}

/* ---------------- Rendering ---------------- */

function showScreen(name) {
  for (const s of document.querySelectorAll(".screen")) s.classList.add("hidden");
  $(`#screen-${name}`).classList.remove("hidden");
  for (const t of document.querySelectorAll(".tab")) {
    t.classList.toggle("active", t.dataset.screen === name);
  }
  // While the starter choice is running the tab bar is hidden — only the
  // chest is tappable, so ignore screen switches other than the starter itself.
  if (state.starter && name !== "starter") return;
  // Only the Quest tab is available — every other screen is locked.
  if (name !== "expedition") name = "expedition";
  if (name === "expedition" && !battle) renderExpeditionLobby();
}

// `opts.stats: false` hides the P.ATK/P.DEF/S.ATK/S.DEF/SPD line (full stats
// live in the monster detail modal). Default: shown.
function monsterCard(m, actions = [], opts = {}) {
  const species = specById(m.speciesId);
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `
    <div class="emoji">${species.emoji}</div>
    <div class="body">
      <div class="name">${m.name} <span class="type-badge type-${species.type}">${TYPES[species.type].emoji} ${TYPES[species.type].name}</span></div>
      <div class="sub">${opts.stats === false
        ? `HP ${Math.round(m.hp)}/${m.maxHp}`
        : `HP ${Math.round(m.hp)}/${m.maxHp} · P.ATK ${m.patk} · P.DEF ${m.pdef} · S.ATK ${m.satk} · S.DEF ${m.sdef} · SPD ${m.spd}`}</div>
      <div class="hpbar"><div class="hpfill ${m.hp / m.maxHp < 0.35 ? "low" : ""}" style="width:${(m.hp / m.maxHp) * 100}%"></div></div>
    </div>`;
  const acts = document.createElement("div");
  acts.className = "actions";
  for (const a of actions) acts.appendChild(a);
  card.appendChild(acts);
  // opts.combat: the quest-lobby champion picker (Tommy) — tapping the card
  // opens the combat-style popup (openCombatantModal) rather than the ranch
  // monster modal, matching how stats are presented during combat.
  card.addEventListener("click", (ev) => {
    if (ev.target.closest(".btn")) return;
    if (opts.combat) {
      openCombatantModal(m, true);
      return;
    }
    showMonsterModal(m);
  });
  return card;
}


function renderRanch() {
  const list = $("#monster-list");
  list.innerHTML = "";
  $("#capacity-note").textContent = `${state.monsters.length}/${capacity()} pens occupied`;
  if (!state.monsters.length) {
    list.innerHTML = `<div class="panel muted">No monsters yet. Your ranch is waiting for your one crazy creation!</div>`;
  }
  for (const m of state.monsters) {
    list.appendChild(monsterCard(m));
  }
}

let breedSelection = [];

function renderBreed() {
  const monsters = state.monsters;
  const info = $("#breed-info");
  const cdLeft = Math.max(0, state.breedCooldownUntil - Date.now());
  const lock = mating();
  // while mating, no info banner — the slots and button show the countdown
  info.textContent =
    `Select two monsters. Offspring inherit stats (sometimes the better parent), ` +
    `and each hatchling gets its own stat variation. Once mating starts the ` +
    `parents are locked in the slot for the whole breeding period. Eggs ` +
    `incubate for ~${Math.round(hatchTimeFor({}) / 1000)}s, ` +
    `then tap the egg to open it.` +
    (cdLeft > 0 ? ` Cooldown: ${Math.ceil(cdLeft / 1000)}s` : "");

  // eggs — the nursery, shown near the bottom of the Breed tab
  renderEggNest();

  // slots — while mating, they show the locked parents with a countdown
  if (lock) {
    renderLockedSlot("#slot-a", lock.aId, lock);
    renderLockedSlot("#slot-b", lock.bId, lock);
  } else {
    renderSlot("#slot-a", breedSelection[0]);
    renderSlot("#slot-b", breedSelection[1]);
  }

  const btn = $("#btn-breed");
  const eggsFull = state.eggs.length >= BALANCE.maxEggs;
  // One point of fertility from EACH parent — a parent with 0 left can't try.
  const brokeA = breedSelection[0] && (breedSelection[0].fertility ?? 0) <= 0;
  const brokeB = breedSelection[1] && (breedSelection[1].fertility ?? 0) <= 0;
  btn.disabled = !!lock || breedSelection.length !== 2 || cdLeft > 0 || state.gold < BALANCE.breedCost || eggsFull || brokeA || brokeB;
  btn.textContent = lock
    ? `Mating in progress… (${Math.ceil(Math.max(0, lock.endsAt - Date.now()) / 1000)}s)`
    : eggsFull
    ? "Egg nest is full!"
    : brokeA || brokeB
    ? "A parent has no Fertility left!"
    : cdLeft > 0 ? `Breeding pen busy (${Math.ceil(cdLeft / 1000)}s)` : `Breed (🪙 ${BALANCE.breedCost})`;

  // candidates
  const cands = $("#breed-candidates");
  cands.innerHTML = "";
  // This game isn't about building a team — it's about breeding ONE crazy
  // monster. Nudge the player to start with a champion.
  if (monsters.length >= 2 && !lock) {
    const top = monsters[0];
    info.textContent = `Tip: start with your best monster — ${specById(top.speciesId).emoji} ${top.name}. Breed for the CRAZIEST offspring!`;
  }
  for (const m of monsters) {
    if (lock && isLockedIn(m.id)) continue; // locked parents can't be picked again
    const selIdx = breedSelection.findIndex((s) => s && s.id === m.id);
    const btnSel = document.createElement("button");
    btnSel.className = "btn small-btn";
    btnSel.textContent = selIdx >= 0 ? (selIdx === 0 ? "A ✓" : "B ✓") : "Select";
    btnSel.addEventListener("click", () => {
      if (selIdx >= 0) breedSelection[selIdx] = null;
      else if (!breedSelection[0]) breedSelection[0] = m;
      else if (!breedSelection[1]) breedSelection[1] = m;
      else { breedSelection[0] = breedSelection[1]; breedSelection[1] = m; }
      breedSelection = breedSelection.filter(Boolean);
      // Fertility check: warn (but allow picking) a parent with no attempts
      for (const p of breedSelection) {
        if ((p.fertility ?? 0) <= 0) toast(`💕 ${p.name} has no Fertility left — it can't breed!`);
      }
      renderBreed();
    });
    const card = monsterCard(m, [btnSel]);
    cands.appendChild(card);
  }
  if (!monsters.length) cands.innerHTML = `<div class="panel muted">No monsters yet. Hatch some eggs first!</div>`;
}

// The egg nursery: a row of tiles below the breeding picker. Incubating
// eggs show a countdown ring; ready eggs pulse and can be tapped to open.
function renderEggNest() {
  if (ranchEggBusy) return; // don't rebuild tiles mid-opening-animation
  const nest = $("#egg-nest");
  const label = $("#egg-nest-label");
  nest.innerHTML = "";
  label.textContent = `Egg Nest — ${state.eggs.length}/${BALANCE.maxEggs}`;
  for (let i = 0; i < BALANCE.maxEggs; i++) {
    const egg = state.eggs[i];
    const slot = document.createElement("div");
    if (!egg) {
      slot.className = "egg-slot empty";
      slot.innerHTML = `<span class="egg-emoji">·</span>`;
      nest.appendChild(slot);
      continue;
    }
    const ready = isEggReady(egg);
    const pct = clamp(((Date.now() - egg.hatchedAt) / hatchTimeFor(egg)) * 100, 0, 100);
    slot.className = "egg-slot" + (ready ? " ready" : "");
    slot.innerHTML = `
      <span class="egg-emoji">🥚</span>
      <span class="egg-label">${ready ? "Tap to open!" : `${Math.ceil((hatchTimeFor(egg) - (Date.now() - egg.hatchedAt)) / 1000)}s`}</span>
      <span class="egg-inc"><span style="width:${pct}%"></span></span>`;
    if (ready) slot.addEventListener("click", () => openRanchEgg(egg, slot));
    nest.appendChild(slot);
  }
}

let ranchEggBusy = false;   // blocks taps while the gacha effect plays

// A ready-to-hatch egg was tapped: shake, gacha burst, then reveal the
// monster inside. The player chooses Add to Ranch or Release to the Wild.
async function openRanchEgg(egg, eggEl) {
  if (ranchEggBusy) return;
  if (!state.eggs.some((e) => e.id === egg.id)) return; // hatched/gone
  ranchEggBusy = true;
  const species = specById(egg.speciesId);

  // 1) the egg shakes on screen…
  eggEl.classList.add("opening");
  playEggShakeSfx();
  await wait(500);

  // 2) …then the gacha burst covers it and flashes
  playEggRevealSfx();
  playGachaBurst(eggEl);
  await wait(1100);
  $("#gacha-overlay").classList.add("hidden");
  ranchEggBusy = false;

  // 3) reveal the monster
  const child = hatchEgg(egg);
  state.eggs = state.eggs.filter((e) => e.id !== egg.id);
  save();

  const modal = $("#modal");
  modal.innerHTML = monsterDetailHtml({
    speciesId: egg.speciesId,
    monName: species.name,
    // Genetic reminder labels (Tommy): the hatched child's rolled stats.
    // Fertility/Scouting/Looting carry the child's BIRTH ROLLS (ranged
    // species) so the label tips can name them ("Blazecrest's Genetic: 3").
    rolled: { patk: child.patk, pdef: child.pdef, satk: child.satk, sdef: child.sdef, spd: child.spd,
      fertility: child.fertility, scouting: child.scouting, looting: child.looting },
    emoji: species.emoji,
    name: species.name,
    type: species.type,
    hp: child.maxHp,
    maxHp: child.maxHp,
    resilience: child.resilience,
    stats: { patk: child.patk, pdef: child.pdef, satk: child.satk, sdef: child.sdef, spd: child.spd },
    fertility: child.fertility,
    scouting: effectiveScouting(species, child),
    looting: effectiveLooting(species, child),
    res: species.res,
    foot: `<div>${species.desc}</div><div>Move: ${moveById(species.startMove).name}</div>`,
  }) + `
    <div class="starter-modal-actions">
      <button class="btn primary" id="btn-egg-add">Add to Ranch</button>
      <button class="btn danger" id="btn-egg-release">Release to the Wild (+🪙 25)</button>
    </div>`;
  $("#modal-overlay").classList.remove("hidden");

  $("#btn-egg-add").addEventListener("click", () => {
    if (state.monsters.length >= capacity()) {
      toast("Pens are full!");
      return;
    }
    state.monsters.push(child);
    playAddToRanchSfx();
    closeModal(); save(); renderBreed();
    toast(`${species.name} joined your ranch!`);
  });

  const eggReleaseBtn = $("#btn-egg-release");
  const eggReleaseLabel = eggReleaseBtn.textContent;
  enableHoldToConfirm(eggReleaseBtn, eggReleaseLabel, () => {
    state.gold += 25;
    closeModal(); save(); renderBreed();
    toast(`${species.name} was released into the wild. +🪙25`);
  });
}

function renderSlot(sel, m) {
  const el = $(sel);
  if (m) {
    el.classList.add("filled");
    el.classList.remove("locked");
    el.innerHTML = `<span class="big">${specById(m.speciesId).emoji}</span> ${m.name} <span class="muted small">💕 ${m.fertility ?? "?"}</span>`;
  } else {
    el.classList.remove("filled", "locked");
    el.innerHTML = sel === "#slot-a" ? "Parent A<br/><span class='muted'>tap a monster</span>" : "Parent B<br/><span class='muted'>tap a monster</span>";
  }
}

// A slot occupied by a parent that is locked in while mating.
function renderLockedSlot(sel, monsterId, lock) {
  const el = $(sel);
  const m = state.monsters.find((x) => x.id === monsterId);
  el.classList.add("filled", "locked");
  const left = Math.max(0, lock.endsAt - Date.now());
  el.innerHTML = m
    ? `<span class="big">${specById(m.speciesId).emoji}</span> ${m.name}
       <span class="muted small">💕 mating… ${Math.ceil(left / 1000)}s (💕 ${m.fertility ?? "?"} left)</span>`
    : `<span class="muted">💕 mating… ${Math.ceil(left / 1000)}s</span>`;
}

function doBreed() {
  const [a, b] = breedSelection;
  if (!a || !b || Date.now() < state.breedCooldownUntil || state.gold < BALANCE.breedCost) return;
  if (mating()) return; // already locked in
  if (state.eggs.length >= BALANCE.maxEggs) {
    toast("The egg nest is full! Open an egg first.");
    return;
  }
  // One Fertility point from each parent pays for the attempt.
  if ((a.fertility ?? 0) <= 0 || (b.fertility ?? 0) <= 0) {
    const broke = (a.fertility ?? 0) <= 0 ? a : b;
    toast(`💕 ${broke.name} has no Fertility left!`);
    return;
  }
  a.fertility -= 1;
  b.fertility -= 1;
  // Start the mating period: pay now, lock the two parents in the slot until
  // the timer ends, then the egg is laid (see resolveMating in the tick).
  state.gold -= BALANCE.breedCost;
  state.matingTimer = {
    aId: a.id,
    bId: b.id,
    startedAt: Date.now(),
    endsAt: Date.now() + matingTimeFor(a, b),
  };
  toast(`💕 Mating started! The parents are locked in for ${Math.round(matingTimeFor(a, b) / 1000)}s.`);
  breedSelection = [];
  save();
  renderBreed();
}

let partySelection = null;   // id of the ONE monster sent on a dungeon run (never a team)

// Quest lobby: dungeon map on top, champion picker last. The player
// switches between dungeons (locked ones show 🔒) and sends ONE champion.
// Stages are cleared consecutively — there is no stage UI at all; a run
// always starts at the furthest unlocked, uncleared stage.
function renderExpeditionLobby() {
  $("#expedition-lobby").classList.remove("hidden");
  $("#battle-view").classList.add("hidden");
  const active = dungeonById(state.activeDungeonId) || DUNGEONS[0];

  renderDungeonMap(active);
  renderChampionPicker(active);
}

// The dungeon whose SELECTED ✓ button the player has explicitly clicked
// (Tommy). Even the only available dungeon starts as a white "Unlocked"
// button — the player must click it to learn the button turns it gold.
// Selecting via the card itself resets this so the button shows
// "Unlocked" again.
let dungeonBtnPickedId = null;

// Tutorial glow (Tommy): every new game (which always opens with the How
// to Play tutorial) teaches the Quest lobby with a gold pulse — first the
// dungeon's "Unlocked" button, then (once the dungeon is picked and the
// champion picker shows) the starter's "Send" button. Armed in
// onHowToCheck; the flag STAYS armed through the starter choice and the
// celebration so the lobby glows when the player first arrives. The Send
// click is the last teaching step and clears it. Cosmetic only.
let tutorialLobbyGlow = false;

// Adds .tutorial-glow to the dungeon-select button while the tutorial run
// hasn't picked a dungeon yet — the very first "press me" step.
function maybeGlowTutorialDungeonBtn() {
  if (!tutorialLobbyGlow || dungeonBtnPickedId) return;
  const btn = document.querySelector(".dungeon-select-btn");
  if (btn) btn.classList.add("tutorial-glow");
}

// The dungeon switcher: every dungeon in the game, unlocked ones tappable.
function renderDungeonMap(active) {
  const map = $("#dungeon-map");
  map.innerHTML = "";
  for (const d of DUNGEONS) {
    const unlocked = isDungeonUnlocked(d);
    const card = document.createElement("div");
    card.className = "dungeon-card" +
      (d.id === active.id ? " active" : "") + (unlocked ? "" : " locked");
    const cleared = state.clearedDungeons.includes(d.id);
    const prog = unlocked ? dungeonProgressFor(d) : 0;
    card.innerHTML = `
      <span class="dungeon-emoji">${unlocked ? d.emoji : "🔒"}</span>
      <span class="dungeon-body">
        <span class="dungeon-name">${d.name}${cleared ? " <span class='dungeon-clear'>✓ Cleared</span>" : ""}</span>
        <span class="dungeon-sub">${unlocked
          ? `${d.stages.length} stages · ${prog}/${d.stages.length} cleared`
          : "Clear new dungeons to unlock this one."}</span>
      </span>`;
    // Unlocked dungeons show an "Unlocked" button (white text); clicking it
    // selects the dungeon and the button becomes the gold "SELECTED ✓".
    if (unlocked) {
      const selBtn = document.createElement("button");
      const picked = d.id === dungeonBtnPickedId;
      selBtn.type = "button";
      selBtn.className = "btn small-btn dungeon-select-btn" +
        (picked ? " selected-gold" : "");
      selBtn.textContent = picked ? "SELECTED ✓" : "Unlocked";
      selBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        // The teaching click ends the dungeon-button step of the glow; the
        // Send-button step takes over on the next render (if still active).
        // clicking the button always marks it picked, even when this
        // dungeon is already the active one (the teaching click) — and
        // clicking a SELECTED one again unselects it back to "Unlocked"
        if (dungeonBtnPickedId === d.id) {
          dungeonBtnPickedId = null;
          save();
          renderExpeditionLobby();
          return;
        }
        dungeonBtnPickedId = d.id;
        if (state.activeDungeonId === d.id) {
          save();
          renderExpeditionLobby();
          return;
        }
        state.activeDungeonId = d.id;
        save();
        renderExpeditionLobby();
      });
      card.appendChild(selBtn);
    }
    if (unlocked) {
      card.addEventListener("click", () => {
        if (state.activeDungeonId === d.id) return;
        // selecting via the card (not the button) resets the picked state
        dungeonBtnPickedId = null;
        state.activeDungeonId = d.id;
        save();
        renderExpeditionLobby();
      });
    }
    map.appendChild(card);
  }
  maybeGlowTutorialDungeonBtn();
}

// Stages cleared in a dungeon (for map badges and the path).
function dungeonProgressFor(d) {
  if (state.clearedDungeons.includes(d.id)) return d.stages.length;
  return Math.min(state.dungeonProgress?.[d.id] || 0, d.stages.length);
}

// The stage a run starts on: the furthest unlocked, uncleared stage.
// Stages must be cleared consecutively — the player never chooses, and the
// lobby shows no stage list (the battle view's header + progress dots show
// where you are).
function nextStageIndex(dungeon) {
  if (!dungeon.stages.length) return 0;
  return Math.min(dungeonProgressFor(dungeon), dungeon.stages.length - 1);
}

// One monster per run: picking a champion replaces the previous pick.
function renderChampionPicker(dungeon) {
  const cands = $("#party-candidates");
  cands.innerHTML = "";
  // monsters locked in the breeding pen can't go on a run
  const fit = state.monsters.filter((m) => m.hp > 0 && !isLockedIn(m.id));
  for (const m of state.monsters) {
    const locked = isLockedIn(m.id);
    const inParty = partySelection === m.id;
    const btn = document.createElement("button");
    btn.className = "btn small-btn";
    btn.textContent = locked ? "💕 Mating" : inParty ? "SELECTED ✓" : "Send";
    if (inParty && !locked) btn.classList.add("selected-gold");
    btn.disabled = locked;
    btn.addEventListener("click", () => {
      if (locked) return;
      // the teaching click ends the glow
      tutorialLobbyGlow = false;
      // one champion at a time — tapping another swaps the pick
      partySelection = inParty ? null : m.id;
      renderChampionPicker(dungeon);
      updateStartButton(dungeon);
    });
    // no stat line here — only HP, keep the card lean. Tapping the card
    // opens the COMBAT-style stat popup (Tommy): the quest lobby is the
    // pre-battle view, so the champion's popup uses the same presentation
    // as showCombatantModal("player") instead of the ranch modal.
    const card = monsterCard(m, [btn], { stats: false, combat: true });
    if (locked) card.classList.add("locked-card");
    cands.appendChild(card);
  }
  // Tutorial glow (Tommy): once the dungeon is picked and no champion is
  // chosen yet, the FIRST tappable "Send" button pulses gold until tapped.
  if (tutorialLobbyGlow && dungeonBtnPickedId && !partySelection) {
    const firstSend = cands.querySelector(".btn:not(:disabled)");
    if (firstSend) firstSend.classList.add("tutorial-glow");
  }
  if (!fit.length) cands.innerHTML = `<div class="panel muted">You need a monster with HP to go on a dungeon run.</div>`;
  updateStartButton(dungeon);
}

function updateStartButton(dungeon) {
  const btn = $("#btn-start-expedition");
  const stageIdx = nextStageIndex(dungeon);
  const stage = dungeon.stages[stageIdx];
  // the dungeon must be SELECTED first (Tommy): the player has to click the
  // dungeon's button ("Unlocked" → gold "SELECTED ✓") before any run can start
  const selected = dungeon.id === dungeonBtnPickedId;
  const ready = selected && partySelection && stage && stageUnlocked(dungeon.id, stageIdx);
  btn.disabled = !ready;
  btn.textContent = !selected
    ? "Select the dungeon to begin"
    : ready
      ? `⚔️ Start ${dungeon.name}`
      : "Choose a champion to begin";
}

function startExpedition() {
  const dungeon = dungeonById(state.activeDungeonId) || DUNGEONS[0];
  if (!partySelection || !isDungeonUnlocked(dungeon)) return;
  // never start an unselected dungeon — the SELECTED ✓ click is required
  if (dungeon.id !== dungeonBtnPickedId) return;
  // A dead champion is gone from the roster for good — never start a run.
  const champ = state.monsters.find((m) => m.id === partySelection);
  if (!champ || champ.hp <= 0) return;
  // Consecutive stages only: always start at the furthest unlocked stage.
  // The run officially begins — play the epic dungeon-start fanfare (Tommy).
  playDungeonStartSfx();
  startRun(dungeon, nextStageIndex(dungeon));
}

function renderBattle() {
  if (!battle) return;
  $("#expedition-lobby").classList.add("hidden");
  $("#battle-view").classList.remove("hidden");

  // progress dots — one per stage, boss stage tinted, current stage wider
  const prog = $("#battle-progress");
  prog.innerHTML = "";
  battle.encounters.forEach((enc, i) => {
    const d = document.createElement("div");
    d.className = "dot" + (enc.boss ? " boss" : "") +
      (i < battle.stageIdx ? " done" : "") + (i === battle.stageIdx ? " current" : "");
    prog.appendChild(d);
  });

  // stage header: dungeon name + current stage
  const header = $("#battle-stage-header");
  const enc = battle.encounters[battle.stageIdx];
  header.textContent = `${battle.dungeon.emoji} ${battle.dungeon.name} — Stage ${battle.stageIdx + 1}/${battle.encounters.length}: ${enc.name}`;

  const p = playerMon();
  const e = battle.enemy;

  const pSp = specById(p.speciesId);
  // Mutations (Mutation Lab) are baked into the champion's LIVE stats for
  // the duration of the run — startRun() applies them once at run start and
  // finishBattle() restores the pristine copy. Rendering just reads the
  // champion's current stats.
  $("#player-sprite").textContent = pSp.emoji;
  // (The enemy sprite below reads e.emoji directly — the Training Slime is
  // not a SPECIES and has no speciesId.)
  $("#player-sprite").classList.toggle("faint", p.hp <= 0);
  $("#player-name").textContent = p.name;
  // Beneath the name: the elemental (type) level — the only "level" monsters
  // have. "⚡ Level 1 Electric" for a Cracklecone; it drives energy generation
  // (COMBAT_MECHANICS.md §3.1). A champion carrying extra elemental types
  // (the Elemental Mutation) gets one badge per type — its own first.
  setCombatantMeta("#player-meta", p.typeLevels, (p.type || pSp.type) || pSp.type);
  setHpBar("#player-hp", "#player-hp-text", p);
  // Status badges under the HP readout (Tommy) — ☠️ ×N while poisoned,
  // 🕸️ ×N while webbed.
  setStatusRow("#player-status", { poison: battle.playerPoison, web: battle.playerWeb,
    chill: battle.playerChill, daze: battle.playerDaze,
    burn: battle.playerBurn, drown: battle.playerDrown,
    heat: battle.playerHeat, armor: battle.playerArmor, acid: battle.playerAcid,
    exposed: battle.playerExposed, charge: battle.playerCharge,
    puff: isPuffedUp("player"), frost: isFrostVeiled("player"), rime: isRimed("player"),
    tendrilsBuff: isTendrilled("player") && battle.tendrilsBy === "player",
    tendrilsDebuff: isTendrilled("player") && battle.tendrilsBy !== "player" }, "player");
  setEnergyRow("#player-energy", battle.playerEnergy);
  // Keep the gold energy flash alive across re-renders (Tommy): setEnergyRow
  // rebuilds the row, so re-apply the class while the flash is still live —
  // and drop it once the flash window has passed.
  const pEnergyRow = $("#player-energy");
  if (Date.now() < energyFlashUntil && energyFlashSel === "#player-energy") pEnergyRow.classList.add("energy-flash");
  else pEnergyRow.classList.remove("energy-flash");
  // The enemy's row keeps the same flash alive across re-renders — only
  // while IT is the acting monster's row (Tommy).
  const eEnergyRow = $("#enemy-energy");
  if (Date.now() < energyFlashUntil && energyFlashSel === "#enemy-energy") eEnergyRow.classList.add("energy-flash");
  else eEnergyRow.classList.remove("energy-flash");
  $("#enemy-sprite").textContent = e.emoji;
  $("#enemy-sprite").classList.toggle("faint", e.hp <= 0);
  $("#enemy-name").textContent = e.name;
  setCombatantMeta("#enemy-meta", e.typeLevels, e.dummy ? null : e.type);
  setHpBar("#enemy-hp", "#enemy-hp-text", e);
  // Status badge under the enemy's HP readout (Tommy) — ☠️ ×N while poisoned,
  // 🕸️ ×N while webbed.
  setStatusRow("#enemy-status", { poison: battle.enemyPoison, web: battle.enemyWeb,
    chill: battle.enemyChill, daze: battle.enemyDaze,
    burn: battle.enemyBurn, drown: battle.enemyDrown,
    heat: battle.enemyHeat, armor: battle.enemyArmor, acid: battle.enemyAcid,
    exposed: battle.enemyExposed, charge: battle.enemyCharge,
    puff: isPuffedUp("enemy"), frost: isFrostVeiled("enemy"), rime: isRimed("enemy"),
    tendrilsBuff: isTendrilled("enemy") && battle.tendrilsBy === "enemy",
    tendrilsDebuff: isTendrilled("enemy") && battle.tendrilsBy !== "enemy" }, "enemy");
  setEnergyRow("#enemy-energy", battle.enemyEnergy);

  // log
  const log = $("#battle-log");
  log.innerHTML = battle.log.map((l) => `<p class="log-line ${l.cls}">${l.msg}</p>`).join("");
  log.scrollTop = log.scrollHeight;

  // controls — one monster per quest, so there are no switch buttons
  const movesEl = $("#move-buttons");
  movesEl.innerHTML = "";

  // "<Monster>'s Moves" title above the player's move buttons (Tommy), in
  // white (.move-title). Hidden after the battle ends or while the victory
  // popup waits for "Begin Looting".
  const titleEl = $("#move-title");
  titleEl.textContent = `${p.name}'s Moves`;

  if (battle.over) {
    const btn = document.createElement("button");
    btn.className = "btn primary wide";
    btn.textContent = "Return to dungeon";
    btn.addEventListener("click", () => {
      battle = null;
      // Permadeath: if the run ended in defeat and that was the player's
      // last monster, there is nothing left to play — GAME OVER.
      if (!state.monsters.length) { showGameOver(); return; }
      renderExpeditionLobby();
      showScreen("expedition");
    });
    movesEl.appendChild(btn);
    titleEl.textContent = "";
    return;
  }

  // A cleared stage waits on the victory popup's "Begin Looting" button
  // (Tommy) — the old "Continue → Stage N" move button was REMOVED. The
  // controls stay empty while the popup is up; it drives the looting phase
  // and continueBattle().
  if (battle.awaitingContinue) {
    return;
  }

  for (const mid of p.moves) {
    const mv = moveById(mid);
    const btn = document.createElement("button");
    btn.className = "btn";
    // A move is usable only when the monster can pay its energy cost (§4).
    btn.disabled = battle.busy || p.hp <= 0 || !canAfford(battle.playerEnergy, mv.cost);
    // Display format: move name, elemental type tag, category tag.
    // Battle button layout (Tommy): move name on its own top line, then the
    // elemental + category tags, then "Power N · Cost …" on one line.
    // The Power segment gets the yellow accent (.mp); the cost segment
    // keeps its green accent (.mc), like the old separate Cost line did.
    // The meta line comes from the SHARED helper (moveMetaLineHtml) — the
    // same string the hit-roll popup, the stat popup and the booster chooser
    // render, so every move box reads identically.
    // The Puff Up rule line (Tommy): moves with `rules` get one more line —
    // the move's own name, clickable/hoverable to read the full rule.
    // The meta line comes from the SHARED builder (moveRidersHtml) with the
    // acting monster's name (Tommy): Charge Up's burst sentence names the
    // monster — "Then, if Joltpaw has 2 Charges, spend them …".
    btn.innerHTML = `<span class="mv-name${mv.type ? " mv-type-" + mv.type : ""}">${mv.name}</span>${moveTypeTag(mv)} ${catBadgeHtml(mv.cat)}<span class="mt">${moveRidersHtml(mv, p.name)}</span>${moveRuleLineHtml(mv)}`;
    btn.addEventListener("click", (e) => {
      // Pressing the Poison/Tangle rider word in the meta line shows its tip
      // instead of using the move (Tommy): the delegated document tip
      // handler (wireMutationTags) already stopped propagation for it, so
      // this guard is belt-and-braces.
      if (e.target.closest && e.target.closest(".mv-rider")) return;
      doPlayerMove(mid);
    });
    movesEl.appendChild(btn);
  }
}

// Elemental-level badge beneath a combatant's name (COMBAT_MECHANICS.md §3.1):
// "Level 1 Electric" badge. The elemental level is the per-type level from
// typeLevels — the only level monsters have. Dummy foes generate no energy,
// so they get no element line.
// Extra types (Tommy): a monster's OWN type badge comes first, then one more
// badge per ADDITIONAL type on its typeLevels ("Level 1 Grass" etc.) — the
// elemental mutation's new types get their own tag here, matching their
// energy generation.
function setCombatantMeta(sel, typeLevels, type) {
  const el = $(sel);
  const badge = (t, lvl) => `<span class="type-badge type-${t}">${TYPES[t].emoji} Level ${lvl} ${TYPES[t].name}</span>`;
  let html = "";
  if (type) {
    const lvl = (typeLevels && typeLevels[type]) || 0;
    if (lvl > 0) html += badge(type, lvl);
  }
  // The extra elemental tags (Tommy): every typeLevels entry that is NOT the
  // combatant's own type — the Elemental Mutation's new types.
  for (const [t, lvl] of Object.entries(typeLevels || {})) {
    if (t === type || !TYPES[t] || !(lvl > 0)) continue;
    html += badge(t, lvl);
  }
  el.innerHTML = html;
}

// (The "+N 🔥/turn" per-turn energy hint under the energy chips was removed
// at Tommy's request — typeEnergyHint()/setEnergyHint() are gone. The energy
// chips themselves are the only energy readout in combat.)

// The debuff word explanations (Tommy): hovering or pressing the "Poison"
// / "Tangle" words in a MOVE BOX meta line shows what the debuff means. The
// tip text is generic (no current stacks — these rides describe the move,
// not a combatant), line-separated with "|" exactly like the badge tips;
// showMutationTip splits on "|". escapeAttr handles the apostrophes.
const POISON_TIP_TEXT = escapeAttr("Poison: Lose 1 HP per stack at the start of its turn.");
const POISON_TITLE_TEXT = "Poison: Lose 1 HP per stack at the start of its turn.";
const TANGLE_TIP_TEXT = escapeAttr("Tangle: -1 Physical Attack per stack.");
const TANGLE_TITLE_TEXT = "Tangle: -1 Physical Attack per stack.";
const CHILL_TIP_TEXT = escapeAttr("Chill: -1 Physical Attack and -1 Special Attack per stack.");
const CHILL_TITLE_TEXT = "Chill: -1 Physical Attack and -1 Special Attack per stack.";
// Daze rider tip (Tommy): Hypnotic Gaze's debuff — a roll-time attack
// modifier, and the stacks tick down at the END of the dazed monster's
// turn. Generic wording, like the other rider tips.
const DAZE_TIP_TEXT = escapeAttr("Daze: if the affected monster attacks, apply a -1 modifier to its attack roll.|Lose 1 stack at the end of its turn.");
const DAZE_TITLE_TEXT = "Daze: if the affected monster attacks, apply a -1 modifier to its attack roll. -1 stack at the end of the affected monster's turn.";
// Tendrils rider tip (Tommy): Mind Tendrils' effect — a HIT gives the target
// −2 Special Attack and the user +2 Special Attack, both until the end of
// the user's next turn. Generic wording, like the other rider tips.
const TENDRILS_TIP_TEXT = escapeAttr("Tendrils: the target gets -2 Special Attack and its attacker gains +2 Special Attack until the end of the attacker's next turn.");
const TENDRILS_TITLE_TEXT = "Tendrils: the target gets -2 Special Attack and its attacker gains +2 Special Attack until the end of the attacker's next turn.";
// Burn rider tip (Tommy): generic wording — the rider describes the MOVE's
// effect, not the current stacks on a combatant.
const BURN_TIP_TEXT = escapeAttr("Burn: at the start of each turn, lose 1 HP per stack, then lose 1 stack.");
const BURN_TITLE_TEXT = "Burn: at the start of each turn, lose 1 HP per stack, then lose 1 stack.";
// Drown rider tip (Tommy): Gush's debuff — the same per-turn shape as Burn,
// but each tick bites for 10% of the drowning monster's max HP (flat, per
// tick — the stacks only decide how long it lasts).
const DROWN_TIP_TEXT = escapeAttr("Drown: at the start of each turn, lose 10% of your max HP, then lose 1 stack.");
const DROWN_TITLE_TEXT = "Drown: at the start of each turn, lose 10% of your max HP, then lose 1 stack.";
// Heat rider tip (Tommy): Chill's opposite — a BUFF. Each stack raises the
// monster's Physical Attack AND Special Attack by 1.
const HEAT_TIP_TEXT = escapeAttr("Heat: +1 Physical Attack and +1 Special Attack per stack.");
const HEAT_TITLE_TEXT = "Heat: +1 Physical Attack and +1 Special Attack per stack.";
// Armor rider tip (Tommy): Shell Smash's BUFF. Each stack shaves 1 damage off
// every enemy attack that hits the monster — status damage is unaffected.
const ARMOR_TIP_TEXT = escapeAttr("Armor: each stack reduces damage taken from enemy attacks by 1.");
const ARMOR_TITLE_TEXT = "Armor: each stack reduces damage taken from enemy attacks by 1.";
// Corrode rider tip (Tommy): Gecko Spit's DEFENSE debuff — Chill's defense
// mirror. Each stack weighs on BOTH defense stats.
const ACID_TIP_TEXT = escapeAttr("Corrode: -1 Physical Defense and -1 Special Defense per stack.");
const ACID_TITLE_TEXT = "Corrode: -1 Physical Defense and -1 Special Defense per stack.";
// Exposed rider tip (Tommy): Lightning Dive's SELF-applied defense debuff —
// Corrode's shape, but the stacks tick down at the start of the user's turn.
const EXPOSED_TIP_TEXT = escapeAttr("Exposed: -1 Physical Defense and -1 Special Defense per stack. At the start of your turn, lose 1 stack.");
const EXPOSED_TITLE_TEXT = "Exposed: -1 Physical Defense and -1 Special Defense per stack. At the start of your turn, lose 1 stack.";
// Charge rider tip (Tommy): the generic resource wording — the tip describes
// what CHARGE is (a resource certain moves can spend), not one move's
// specific effect; Charge Up's meta line already spells out its own burst.
const CHARGE_TIP_TEXT = escapeAttr("Charge: can be spent to power up certain moves.");
const CHARGE_TITLE_TEXT = "Charge: can be spent to power up certain moves.";

// Poison badge (Tommy): the visual indication of the poison debuff in
// combat. renderBattle() fills each combatant's status row with a badge
// ("☠️ ×N") whenever that side carries poison stacks. The badge is
// INTERACTIVE (Tommy): hovering (desktop) or tapping (mobile) it shows the
// detailed info via the shared #mut-tip mechanism (wireMutationTags) — the
// same tip the mutation tags use. The payload lives in data-poison-tip
// (newline-separated lines, like the stat-breakdown payload); the title
// attribute stays as the native hover fallback.
function poisonBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  const side = who === "player" ? "your monster" : "the enemy";
  // Lines are separated by "\n" in the dataset; the HTML attribute stores
  // them as "|" (a literal newline inside an attribute would break the
  // single-line markup) and showMutationTip splits on it.
  const tip = `Poisoned: ${side} loses 1 HP per stack|At the start of its turn|Current stacks: ${stacks}`;
  return `<span class="status-badge poison-badge" `
    + `title="Poisoned: ${side} loses 1 HP per poison stack at the start of its turn. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">`
    + `☠️ ×${stacks}</span>`;
}
// Tangle badge (Tommy): the visual indication of the Tangle debuff in combat —
// a 🕸️ ×N pill beside the poison badge whenever that side carries Tangle
// stacks. Same interactive shared-tip wiring as the poison badge.
function webBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Tangled: ${side} loses 1 Physical Attack per stack|Current stacks: ${stacks}`;
  return `<span class="status-badge web-badge" `
    + `title="Tangled: ${side} loses 1 Physical Attack per Tangle stack for the rest of the encounter. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">`
    + `🕸️ ×${stacks}</span>`;
}
// Chill badge (Tommy): the visual indication of the Chill debuff in combat —
// a ❄️ ×N pill beside the poison/web badges whenever that side carries Chill
// stacks. Same interactive shared-tip wiring as the poison badge.
function chillBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Chilled: ${side} loses 1 Physical Attack and 1 Special Attack per stack|Current stacks: ${stacks}`;
  return `<span class="status-badge chill-badge" `
    + `title="Chilled: ${side} loses 1 Physical Attack and 1 Special Attack per Chill stack for the rest of the encounter. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">`
    + `❄️ ×${stacks}</span>`;
}
// Daze badge (Tommy): the visual indication of the Daze debuff in combat —
// a 💫 ×N pill beside the other status pills whenever that side carries
// Daze stacks (Hypnotic Gaze). Same interactive shared-tip wiring as the
// poison badge; per the standing COPY RULE the tip is only the effect line
// + "Current stacks: N".
function dazeBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Dazed: ${side} rolls its attacks with a -1 modifier per stack|At the end of its turn, lose 1 stack|Current stacks: ${stacks}`;
  return `<span class="status-badge daze-badge" `
    + `title="Dazed: ${side} rolls its attacks with a -1 modifier per Daze stack, and loses 1 stack at the end of its turn. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">💫 ×${stacks}</span>`;
}
// Burn badge (Tommy): the visual indication of the Burn debuff in combat —
// a 🔥 ×N pill beside the poison/web/chill badges whenever that side carries
// Burn stacks. Same interactive shared-tip wiring as the poison badge.
function burnBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Burning: ${side} loses 1 HP per stack|At the start of each turn, then lose 1 stack|Current stacks: ${stacks}`;
  return `<span class="status-badge burn-badge" `
    + `title="Burning: ${side} loses 1 HP per Burn stack at the start of each turn, then the stacks reduce by one. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">`
    + `🔥 ×${stacks}</span>`;
}
// Drown badge (Tommy): the visual indication of the Drown debuff in combat —
// a 🌊 ×N pill beside the burn badge whenever that side carries Drown stacks
// (Gush). Same interactive shared-tip wiring as the burn badge; per the
// standing COPY RULE the tip is the effect line(s) + "Current stacks: N".
function drownBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Drowning: ${side} loses 10% of its max HP|At the start of each turn, then lose 1 stack|Current stacks: ${stacks}`;
  return `<span class="status-badge drown-badge" `
    + `title="Drowning: ${side} loses 10% of its max HP at the start of each turn, then the stacks reduce by one. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">`
    + `🌊 ×${stacks}</span>`;
}
// Heat badge (Tommy): the visual indication of the Heat buff in combat —
// a ♨️ ×N pill beside the other status pills whenever that side carries Heat
// stacks (Chill's opposite). Same interactive shared-tip wiring as the
// poison badge; the ♨️ icon keeps it visually distinct from Burn's 🔥 pill.
function heatBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Heated: gains +1 Physical Attack and +1 Special Attack per stack|Current stacks: ${stacks}`;
  return `<span class="status-badge heat-badge" `
    + `title="Heated: gains +1 Physical Attack and +1 Special Attack per Heat stack for the rest of the encounter. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">♨️ ×${stacks}</span>`;
}
// Armor badge (Tommy): the visual indication of the Armor buff in combat —
// a 🛡️ ×N pill beside the other status pills whenever that side carries
// Armor stacks (Shell Smash). Same interactive shared-tip wiring as the
// poison badge; per the standing COPY RULE the tip is only the effect line
// + "Current stacks: N" — NO duration reminder line.
function armorBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Armored: ${side} takes 1 less damage from enemy attacks per stack|Current stacks: ${stacks}`;
  return `<span class="status-badge armor-badge" `
    + `title="Armored: ${side} takes 1 less damage from every enemy attack per Armor stack. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">🛡️ ×${stacks}</span>`;
}
// Corrode badge (Tommy): the visual indication of the Corrode debuff in
// combat — a 🧪 ×N pill beside the other status pills whenever that side
// carries Corrode stacks (Gecko Spit). Same interactive shared-tip wiring as
// the poison badge; per the standing COPY RULE the tip is only the effect
// line + "Current stacks: N" — NO duration reminder line.
function acidBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Corroded: ${side} loses 1 Physical Defense and 1 Special Defense per stack|Current stacks: ${stacks}`;
  return `<span class="status-badge acid-badge" `
    + `title="Corroded: ${side} loses 1 Physical Defense and 1 Special Defense per Corrode stack. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">🧪 ×${stacks}</span>`;
}
// Puffed-Up badge (Tommy): the self-buff tag in a combatant's monster box —
// a text-only "Puffed" pill shown while that side's Puff Up buff holds
// (+2 P.Def / +2 S.Def) — NO icon (Tommy): the 🛡️ icon now belongs to the
// Armor badge.
// Same interactive shared-tip wiring as the poison/web badges: hovering
// (desktop) or tapping (mobile) shows the buff's detail tip.
function puffBadgeHtml(puffed, who) {
  if (!puffed) return "";
  const side = who === "player" ? "your monster" : "the enemy";
  const tip = `Puffed Up: ${side} gains +2 Physical Defense and +2 Special Defense|Until the beginning of its next turn|Physical attackers get poisoned by the spikes ☠️`;
  return `<span class="status-badge puff-badge" `
    + `title="Puffed Up: ${side} gains +2 Physical Defense and +2 Special Defense until the beginning of its next turn. While puffed up, physical attacks that hit it poison their attacker with 10 Poison stacks." `
    + `data-poison-tip="${tip}">Puffed</span>`;
}
// Icicle-Field badge (Tommy): the self-buff tag in a combatant's monster box
// — a TEXT-ONLY pill (Tommy: NO icon) shown while that side's Icicle Field
// holds (+4 S.Def), matching the Rime Charge pill. Same interactive
// shared-tip wiring as the poison/web/puff badges.
function frostBadgeHtml(veiled, who) {
  if (!veiled) return "";
  const side = who === "player" ? "your monster" : "the enemy";
  const tip = `Icicle Field: ${side} gains +4 Special Defense|Until the beginning of its next turn`;
  return `<span class="status-badge frost-badge" `
    + `title="Icicle Field: ${side} gains +4 Special Defense until the beginning of its next turn." `
    + `data-poison-tip="${tip}">Icicle Field</span>`;
}
// Rime-Charge badge (Tommy): the self-buff tag in a combatant's monster box
// — a TEXT-ONLY pill (Tommy: NO icon) shown while that side's Rime Charge
// holds (+4 P.Def). Same interactive shared-tip wiring as the
// poison/web/puff/frost badges.
function rimeBadgeHtml(rimed, who) {
  if (!rimed) return "";
  const side = who === "player" ? "your monster" : "the enemy";
  const tip = `Rime Charge: ${side} gains +4 Physical Defense|Until the beginning of its next turn`;
  return `<span class="status-badge rime-badge" `
    + `title="Rime Charge: ${side} gains +4 Physical Defense until the beginning of its next turn." `
    + `data-poison-tip="${tip}">Rime Charge</span>`;
}
// Tendrils badges (Tommy): the visual indication of Mind Tendrils on a
// combatant's card — a TEXT-ONLY "Tendrils" pill, like the Puffed pill
// (NO icon, NO number — the effect is a flat ±2, not stacks). The TARGET
// side wears the debuff pill, the USER side the buff pill, both while the
// shared deadline holds. Same interactive shared-tip wiring as the other
// badges (hover desktop / tap mobile).
function tendrilsBadgeHtml(held, who, isBuff) {
  if (!held) return "";
  const side = who === "player" ? "your monster" : "the enemy";
  const tip = isBuff
    ? `Tendrils: ${side} gains +2 Special Attack|Until the end of its next turn`
    : `Tendrils: ${side} loses 2 Special Attack|Until the end of the attacker's next turn`;
  const label = isBuff
    ? `Tendrils: ${side} gains +2 Special Attack until the end of its next turn.`
    : `Tendrils: ${side} loses 2 Special Attack until the end of the attacker's next turn.`;
  return `<span class="status-badge tendrils-badge ${isBuff ? "tendrils-buff" : "tendrils-debuff"}" `
    + `title="${label}" `
    + `data-poison-tip="${tip}">Tendrils</span>`;
}
// Exposed badge (Tommy): the visual indication of the Exposed debuff in
// combat — a ❗ ×N pill beside the other status pills whenever that side
// carries Exposed stacks (Lightning Dive). Same interactive shared-tip
// wiring as the poison badge; per the standing COPY RULE the tip is only the
// effect line(s) + "Current stacks: N" — NO duration reminder line.
function exposedBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Exposed: ${side} loses 1 Physical Defense and 1 Special Defense per stack|At the start of its turn, lose 1 stack|Current stacks: ${stacks}`;
  return `<span class="status-badge exposed-badge" `
    + `title="Exposed: ${side} loses 1 Physical Defense and 1 Special Defense per Exposed stack, and loses 1 stack at the start of its turn. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">❗ ×${stacks}</span>`;
}
// Charge badge (Tommy): the visual indication of Charge Up's Charge counter
// in combat — a 🔋 ×N pill beside the other status pills (Tommy: the BATTERY,
// not ⚡ — ⚡ is reserved for the Electric element). Same interactive
// shared-tip wiring as the poison badge; per the standing COPY RULE the tip
// is only the effect line + "Current stacks: N" — NO duration reminder line.
function chargeBadgeHtml(stacks, who) {
  if (!stacks || stacks <= 0) return "";
  // `who` is "player", "enemy" or "popup" (Tommy): the stat popup's footer
  // tag describes the monster neutrally — it renders for either side.
  const side = who === "player" ? "your monster"
    : who === "enemy" ? "the enemy"
    : "this monster";
  const tip = `Charged: ${side} spends 2 stacks to deal +35 extra damage|Current stacks: ${stacks}`;
  return `<span class="status-badge charge-badge" `
    + `title="Charged: ${side} spends 2 Charge stacks to deal +35 extra damage on the hit. Current stacks: ${stacks}." `
    + `data-poison-tip="${tip}">🔋 ×${stacks}</span>`;
}
// The status row now carries BOTH debuffs (Tommy): {poison, web} counts, plus
// the `chill` count (Frosty Flippers), the `burn` count (Flaming Feathers),
// the `puff` flag while that side's Puff Up self buff holds, the `frost` flag
// while its Icicle Field holds and the `rime` flag while its Rime Charge holds
// (Tommy). The badges sit side by side in the row.
function setStatusRow(sel, counts, who) {
  const el = $(sel);
  if (!el) return;
  const c = typeof counts === "number" ? { poison: counts, web: 0 } : (counts || {});
  el.innerHTML = poisonBadgeHtml(c.poison || 0, who) + webBadgeHtml(c.web || 0, who)
    + chillBadgeHtml(c.chill || 0, who)
    + dazeBadgeHtml(c.daze || 0, who)
    + burnBadgeHtml(c.burn || 0, who)
    + drownBadgeHtml(c.drown || 0, who)
    + heatBadgeHtml(c.heat || 0, who)
    + armorBadgeHtml(c.armor || 0, who)
    + acidBadgeHtml(c.acid || 0, who)
    + exposedBadgeHtml(c.exposed || 0, who)
    + chargeBadgeHtml(c.charge || 0, who)
    + puffBadgeHtml(c.puff, who) + frostBadgeHtml(c.frost, who) + rimeBadgeHtml(c.rime, who)
    + tendrilsBadgeHtml(c.tendrilsBuff, who, true)
    + tendrilsBadgeHtml(c.tendrilsDebuff, who, false);
}

// Physical/Special attack-category badge (COMBAT_MECHANICS.md §4/§5). Every
// move is one of the two categories — Physical (a physical hit: clawing,
// tackling, punching, whipping) or Special (shooting fire, lightning bolts,
// sprays, rays). Shown next to every move so the player always knows which
// stats the attack uses.
const CAT_BADGE = {
  Physical: { emoji: "👊", cls: "cat-physical", label: "Physical", resLabel: "Physical" },
  Special:  { emoji: "✨", cls: "cat-special",  label: "Special",  resLabel: null },
};
function catBadgeHtml(cat) {
  const b = CAT_BADGE[cat];
  if (!b) return "";
  return `<span class="type-badge ${b.cls}">${b.emoji} ${b.label}</span>`;
}

// Shared move-label format (Tommy): "Move name, elemental type tag,
// Physical/Special category tag" — e.g. "Fiery Peck 🔥 Fire 👊 Physical".
// Used by the battle move buttons and the move rows on detail cards/popup.
// The NAME wears the element colour (Tommy): its .mv-name span carries a
// mv-type-<type> class that style.css maps to the matching --<type> colour
// variable (e.g. every Poison move's name renders purple).
function moveTypeTag(mv) {
  return mv.type
    ? `<span class="type-badge type-${mv.type}">${TYPES[mv.type].emoji} ${TYPES[mv.type].name}</span>`
    : "";
}
function moveLabelHtml(mv) {
  const nameHtml = mv.type
    ? `<span class="mv-name mv-type-${mv.type}">${mv.name}</span>`
    : mv.name;
  return `${nameHtml} ${moveTypeTag(mv)} ${catBadgeHtml(mv.cat)}`;
}

// The card readout tail (the starter pick / compendium popup). UNIFIED with
// every other move box (Tommy): it delegates to the shared moveMetaLineHtml,
// so the starter card and the compendium read exactly like the combat move
// buttons — "Power 40 · Cost: 🔥 1" — instead of the old longer
// "Cost: 1 🔥 Energy" wording. Kept as a named function so the call site and
// the tests that reference it stay meaningful.
// One twist (Tommy): a move carrying `state` (Puff Up → the "Puffed Up"
// state) appends "Gain <STATE>" to the SAME line — "Cost: ☠️ 1 · Power 35 ·
// Gain Puffed Up" (the verb "Gain" leads the state word) — instead of a
// rule word. It still wears .mv-rider, so
// hovering/tapping it shows the state's full text (the buff detail) via the
// shared #mut-tip tip.
function moveCardMetaHtml(mv, actorName) {
  const state = mv.state
    ? ` · <span class="mv-gain-word mv-rule-inline">Gain</span> <span class="mv-rider mv-rule-inline" `
      + `data-poison-tip="${escapeAttr(mv.state.tip)}" `
      + `title="${escapeAttr(mv.state.tip.replace(/\|/g, " "))}">${mv.state.name}</span>`
    : "";
  return moveRidersHtml(mv, actorName) + state;
}

// A starting-ability readout for pre-battle cards (the starter pick) and
// the compendium species popup. Same tag badges as the combat move buttons —
// name, elemental type pill, and the Physical/Special category pill — in a
// box inside the detail card, placed by monsterDetailHtml between the HP bar
// and the stats. The box is clickable (Tommy, compendium): data-move-id lets
// init()'s delegated click open the ability rules popup (showMoveRulesPopup).
function startMoveHtml(moveId, actorName) {
  const mv = moveById(moveId);
  if (!mv) return "";
  // The state word rides the meta line for this box (Tommy): moveCardMetaHtml
  // appends "· Puffed Up" on the SAME line (clickable/hoverable for the
  // state's full text via the delegated #mut-tip handler), so no separate
  // rule line here.
  return `
    <div class="m-move-box" data-move-id="${mv.id}" title="View ability rules">
      <div class="k">Starting Ability</div>
      <div class="v">${moveLabelHtml(mv)}</div>
      <div class="mt">${moveCardMetaHtml(mv, actorName)}</div>
    </div>`;
}

// Stored energy of one combatant: one chip per type with energy, or a muted
// "Energy: 0" when the pool is empty (§3.2 — energy accumulates, never lost).
function setEnergyRow(sel, energy) {
  const el = $(sel);
  const entries = Object.entries(energy || {}).filter(([, n]) => n > 0);
  if (!entries.length) {
    el.innerHTML = `<span class="energy-empty">Energy: 0</span>`;
    return;
  }
  el.innerHTML = entries
    .map(([t, n]) => `<span class="energy-chip">Energy: ${TYPES[t].emoji} ${n}</span>`)
    .join("");
}

function setHpBar(fillSel, textSel, mon) {
  const pct = clamp((mon.hp / mon.maxHp) * 100, 0, 100);
  const fill = $(fillSel);
  fill.style.width = pct + "%";
  fill.classList.toggle("low", pct < 35);
  $(textSel).textContent = `${Math.round(mon.hp)} / ${mon.maxHp}`;
}

function showMonsterModal(m) {
  const species = specById(m.speciesId);
  const mv = moveById(species.startMove);
  // Stat-breakdown tip (Tommy): the popup shows the mutation-baked TOTAL of
  // every stat, and hovering/tapping a value reveals how the sum is built —
  // "Base stat is 7 · Thick Mucus +1 → 8". The roster carries the true base
  // line (m.patk etc.), so the total is base + bonus (live=false).
  const mb = mutationBonus(m);
  const base = m.variance ? baseStatsFor(species, m.variance) : null;
  const statTotal = (k) => (base ? base[k] + mb[k] : m[k]);
  // Resilience (Tommy) may be missing on saves predating the stat — fall
  // back to maxHp / 10.
  const resTotal = m.resilience != null ? statTotal("resilience")
    : Math.round((base ? base.maxHp : m.maxHp) / RESILIENCE_HP);
  const breakdown = monsterStatBreakdown(m, species, false);
  const modal = $("#modal");
  modal.innerHTML = monsterDetailHtml({
    speciesId: m.speciesId,
    monName: m.name,
    // Genetic reminder labels (Tommy): the ROLLED (generated) base stats —
    // what the variance roll produced, before mutations/bonuses. The stat
    // labels' tips name these on their second line. Fertility/Scouting/
    // Looting carry the monster's birth rolls (ranged species).
    rolled: m.patk != null ? { patk: m.patk, pdef: m.pdef, satk: m.satk, sdef: m.sdef, spd: m.spd,
      fertility: m.fertility, scouting: m.scouting, looting: m.looting } : null,
    emoji: species.emoji,
    name: m.name,
    type: species.type,
    hp: m.hp,
    maxHp: m.maxHp,
    resilience: resTotal,
    stats: { patk: statTotal("patk"), pdef: statTotal("pdef"), satk: statTotal("satk"), sdef: statTotal("sdef"), spd: statTotal("spd") },
    fertility: m.fertility,
    // The individual's birth rolls (or the species traits) plus the
    // mutation bonuses (Scent Glands / Alert Eyes).
    scouting: effectiveScouting(species, m) + mb.scouting,
    looting: effectiveLooting(species, m) + mb.looting,
    breakdown,
    res: species.res,
    foot: `<div>Move: ${moveLabelHtml(mv)} — PWR ${mv.power}${mv.cost ? ", " + Object.entries(mv.cost).map(([t, n]) => `Cost: ${TYPES[t].emoji} ${n}`).join(" + ") : ", Cost: Free"}</div>
      <div>${species.desc}</div>
      ${m.parents ? `<div>Parents: ${m.parents[0]} × ${m.parents[1]}</div>` : ""}
      ${mutationsLineHtml(m)}`,
  }) + `
    <div style="margin-top:12px"><button class="btn danger" id="btn-release">Release (+🪙 25)</button></div>`;
  $("#modal-overlay").classList.remove("hidden");
  const releaseBtn = $("#btn-release");
  const releaseLabel = releaseBtn.textContent;
  enableHoldToConfirm(releaseBtn, releaseLabel, () => {
    if (battle) return;
    state.monsters = state.monsters.filter((x) => x.id !== m.id);
    state.gold += 25;
    closeModal(); save(); renderRanch();
    toast(`${m.name} was released. +🪙25`);
  });
}

// Hold-to-confirm buttons (used for Release / Delete): the player must press
// and keep holding for `durationMs` milliseconds; releasing early cancels.
// Both actions use a 1s hold.
const CONFIRM_HOLD_MS = 1000;

function enableHoldToConfirm(btn, label, onConfirm, durationMs = CONFIRM_HOLD_MS) {
  let timer = null;
  let raf = null;

  function paint(frac) {
    btn.style.setProperty("--hold", Math.min(1, frac));
  }
  function finish() {
    if (raf) cancelAnimationFrame(raf);
    if (timer) clearTimeout(timer);
    timer = raf = null;
    btn.classList.remove("holding");
    paint(0);
  }
  function startHold(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    finish();
    const start = Date.now();
    btn.classList.add("holding");
    const tick = () => {
      const frac = (Date.now() - start) / durationMs;
      paint(frac);
      if (frac >= 1) { finish(); onConfirm(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function cancelHold() {
    if (!timer && !raf) return;
    finish();
  }

  btn.addEventListener("pointerdown", startHold);
  btn.addEventListener("pointerup", cancelHold);
  btn.addEventListener("pointercancel", cancelHold);
  btn.addEventListener("pointerleave", cancelHold);
  btn.addEventListener("contextmenu", (ev) => ev.preventDefault());
}

// Tapping a combatant in the battle arena (own monster or the enemy) opens a
// read-only stat popup — the same layout as the ranch monster modal, with no
// action buttons. Works at any point of the fight: it never touches the turn
// state, so it is safe even while battle.busy is animating.
function showCombatantModal(who) {
  // The stage intro's stat buttons call this too (Tommy): during the intro
  // the popup is opened while the battle is busy — showCombatantModal never
  // touches the turn state, so it is safe at any point of the flow.
  // The quest lobby uses openCombatantModal directly (Tommy) — it has no
  // battle running yet.
  if (!battle) return;
  const isPlayer = who === "player";
  const mon = isPlayer ? playerMon() : battle.enemy;
  if (!mon) return;
  openCombatantModal(mon, isPlayer);
}

// Opens the read-only combat-style popup for one combatant: renders the
// content and wires the Close button. Shared by showCombatantModal (battle)
// and the quest-lobby champion card (Tommy).
function openCombatantModal(mon, isPlayer) {
  combatantModalHtmlFor(mon, isPlayer);
  $("#modal-overlay").classList.remove("hidden");
  $("#btn-combatant-close").addEventListener("click", closeModal);
}

// Builds the read-only combat-style popup content for one combatant (player
// or foe).
function combatantModalHtmlFor(mon, isPlayer) {
  const species = mon.speciesId ? specById(mon.speciesId) : null;
  const modal = $("#modal");
  // Read-only variant of the monster modal: no Release button here.
  // Ranch monsters carry no `type`/`emoji` of their own (only wild monsters
  // do), so fall back to the species — otherwise TYPES[undefined] throws
  // and the player's own popup never opens.
  // Stat-breakdown tip (Tommy): the player's champion carries its bought
  // mutations; the popup shows the live (baked) totals and hovering/tapping
  // a value reveals the sum — "Base stat is 7 · Thick Mucus +1 → 8". Mid-run
  // the live stats already include the bonuses (live=true); the quest-lobby
  // popup passes the roster monster (live=false, base + bonus). Wild foes
  // and the dummy never mutate, so they get no breakdown.
  const breakdown = isPlayer ? monsterStatBreakdown(mon, species, !!battle) : {};
  // Combat-modifier breakdown (Tommy): while the combatant carries Tangle,
  // Chill, Heat or Corrode stacks, the affected stat lines show the modified
  // value with the FULL calculation tip (combatBreakdownHtml) — base +
  // mutation lines + every combat modifier line → total — so the
  // buffs/debuffs are visible in the stat popup and mutations are always
  // listed too:
  //   patk: Tangle −N (debuff), Chill −N (debuff), Heat +N (buff)
  //   satk: Chill −N (debuff), Heat +N (buff)
  //   pdef/sdef: Corrode −N (debuff)
  // The tip REPLACES any mutation breakdown for that one line so the two can
  // never contradict each other (the mutations ride inside it). The popup
  // stats above already read effectivePatk/effectiveSatk, which apply them.
  if (battle) {
    const pWeb = isPlayer ? (battle.playerWeb || 0) : (battle.enemyWeb || 0);
    const pChill = isPlayer ? (battle.playerChill || 0) : (battle.enemyChill || 0);
    const pHeat = isPlayer ? (battle.playerHeat || 0) : (battle.enemyHeat || 0);
    const pAcid = isPlayer ? (battle.playerAcid || 0) : (battle.enemyAcid || 0);
    const pExposed = isPlayer ? (battle.playerExposed || 0) : (battle.enemyExposed || 0);
    // Display order: Tangle, then Chill, then Heat — one line per modifier.
    // Tangle weighs on patk only; Chill and Heat on BOTH attack stats.
    const patkMods = [];
    const satkMods = [];
    if (pWeb > 0) patkMods.push({ name: "Tangle", delta: -pWeb });
    if (pChill > 0) patkMods.push({ name: "Chill", delta: -pChill });
    if (pHeat > 0) patkMods.push({ name: "Heat", delta: pHeat });
    if (pChill > 0) satkMods.push({ name: "Chill", delta: -pChill });
    if (pHeat > 0) satkMods.push({ name: "Heat", delta: pHeat });
    if (patkMods.length) {
      const html = combatBreakdownHtml(mon, species, "patk", patkMods, !!battle);
      if (html) breakdown.patk = html;
    }
    if (satkMods.length) {
      const html = combatBreakdownHtml(mon, species, "satk", satkMods, !!battle);
      if (html) breakdown.satk = html;
    }
    // Corrode (Tommy): both defense lines show the modified value with the
    // full calculation tip when the combatant carries Corrode stacks. Exposed
    // (Tommy) rides the same defense lines — one line per modifier.
    if (pAcid > 0 || pExposed > 0) {
      const defMods = [];
      if (pAcid > 0) defMods.push({ name: "Corrode", delta: -pAcid });
      if (pExposed > 0) defMods.push({ name: "Exposed", delta: -pExposed });
      const pdefHtml = combatBreakdownHtml(mon, species, "pdef", defMods, !!battle);
      if (pdefHtml) breakdown.pdef = pdefHtml;
      const sdefHtml = combatBreakdownHtml(mon, species, "sdef", defMods, !!battle);
      if (sdefHtml) breakdown.sdef = sdefHtml;
    }
  }
  modal.innerHTML = monsterDetailHtml({
    speciesId: species ? species.id : null,
    // The genetic tip names the monster the player is looking at — "Blazecrest",
    // "Wild Blazecrest"… same wording as the popup title (no "Your" prefix).
    monName: isPlayer ? mon.name : (mon.dummy ? mon.name : `${mon.boss ? "Boss " : "Wild "}${mon.name}`),
    // Genetic reminder labels (Tommy): wild foes and the dummy carry their
    // rolled stats too (createMonster); the dummy is a Training Slime with no
    // species, so its labels fall back to plain text anyway. Fertility /
    // Scouting / Looting carry the combatant's birth rolls (ranged species).
    rolled: mon.patk != null ? { patk: mon.patk, pdef: mon.pdef, satk: mon.satk, sdef: mon.sdef, spd: mon.spd,
      fertility: mon.fertility, scouting: mon.scouting, looting: mon.looting } : null,
    emoji: mon.emoji || (species ? species.emoji : "❓"),
    name: isPlayer ? mon.name : (mon.dummy ? mon.name : `${mon.boss ? "Boss ": "Wild "}${mon.name}`),
    // The Training Slime has neither a type nor a species — null means
    // "no type", rendered as a plain label rather than a type badge.
    type: mon.type || (species ? species.type : null),
    // Elemental level shown in the type badge ("Level 1 Water"), same as the
    // combat meta line (setCombatantMeta). The dummy has no type, so it
    // renders "No type" regardless.
    typeLevel: species
      ? ((mon.typeLevels && mon.typeLevels[species.type]) || 1)
      : (mon.type && mon.typeLevels ? (mon.typeLevels[mon.type] || 0) : null),
    // Extra elemental tags (Tommy): the Elemental Mutation's new types — one
    // type badge each next to the monster's own (order as on typeLevels).
    // Each entry is [type, level] so typeLabelHtml can show the level
    // ("Level 1 Fire") — typeLabelHtml also accepts bare strings (default 1).
    extraTypes: mon.typeLevels
      ? Object.keys(mon.typeLevels)
          .filter((t) => t !== (mon.type || (species ? species.type : null)))
          .map((t) => [t, mon.typeLevels[t]])
      : [],
    hp: mon.hp,
    maxHp: mon.maxHp,
    // Resilience (Tommy): wild foes and the dummy have no resilience stat —
    // the line stays hidden ("—") for them.
    resilience: mon.resilience != null ? mon.resilience : null,
    // Combat modifiers (Tommy): mid-battle the popup shows the LIVE stats —
    // effectivePatk/effectiveSatk apply the combatant's Tangle, Chill and Heat
    // stacks — so the buffs/debuffs are reflected here too, not just in the
    // hit roll. The quest lobby has no battle, so it keeps the raw stats.
    // The modified values ride the SAME breakdown-tip shape as the mutation
    // sums (combatBreakdownHtml): hovering/tapping the number shows the
    // calculation, every modifier line included. The stacks themselves are
    // announced by their ×N tags in the popup footer (combatantDetailFoot),
    // like the poison badge — never inside the stat value.
    stats: { patk: effectivePatk(mon), pdef: effectivePdef(mon), satk: effectiveSatk(mon), sdef: effectiveSdef(mon), spd: mon.spd },
    fertility: species ? mon.fertility : null,
    // The individual's birth rolls (or the species traits) plus the
    // mutation bonuses (Scent Glands / Alert Eyes).
    scouting: species ? effectiveScouting(species, mon) + bonusScouting(mon) : "—",
    looting: species ? effectiveLooting(species, mon) + bonusLooting(mon) : "—",
    res: mon.res || R(),
    breakdown,
    // Combat-style footer: the pop-move-box list (from the species' starting
    // move for roster monsters — they have no live `moves` yet) plus the
    // dummy/boss notes, then the mutation tags, then the Tangle debuff tag.
    foot: combatantDetailFoot({ moves: mon.moves || (species ? [species.startMove] : []), dummy: mon.dummy, boss: mon.boss,
      web: battle ? (isPlayer ? (battle.playerWeb || 0) : (battle.enemyWeb || 0)) : 0,
      chill: battle ? (isPlayer ? (battle.playerChill || 0) : (battle.enemyChill || 0)) : 0,
      daze: battle ? (isPlayer ? (battle.playerDaze || 0) : (battle.enemyDaze || 0)) : 0,
      burn: battle ? (isPlayer ? (battle.playerBurn || 0) : (battle.enemyBurn || 0)) : 0,
      drown: battle ? (isPlayer ? (battle.playerDrown || 0) : (battle.enemyDrown || 0)) : 0,
      heat: battle ? (isPlayer ? (battle.playerHeat || 0) : (battle.enemyHeat || 0)) : 0,
      armor: battle ? (isPlayer ? (battle.playerArmor || 0) : (battle.enemyArmor || 0)) : 0,
      acid: battle ? (isPlayer ? (battle.playerAcid || 0) : (battle.enemyAcid || 0)) : 0,
      exposed: battle ? (isPlayer ? (battle.playerExposed || 0) : (battle.enemyExposed || 0)) : 0,
      charge: battle ? (isPlayer ? (battle.playerCharge || 0) : (battle.enemyCharge || 0)) : 0 })
      + mutationsLineHtml(mon),
  }) + `
    <div style="margin-top:12px"><button class="btn wide" id="btn-combatant-close">Close</button></div>`;
}

// Footer of the battle stat popup: the moves the monster can use — at the
// BOTTOM of the card (Tommy), below the stats and resistances — then the
// dummy/boss notes. The Training Slime has no species, so it gets a plain
// description.
// Each move gets its own combat-style move box (.pop-move-box) — the same
// look as the battle move buttons: name on its own line, then the
// elemental + category tags, then "Power N · Cost …" with the yellow
// (.mp) / green (.mc) accents. Every move box is clickable (Tommy):
// tapping a move opens its rules popup (showMoveRulesPopup) — the flavor
// text plus the move's `rules` text once moves define one (no current
// move does yet).
// NOTE: the whole "Energy: …" line was removed on Tommy's request — both the
// per-turn suffix and the stored-energy chips. Do not re-add it; energy is
// still visible via the chips and hint in the battle HUD itself.
function combatantDetailFoot(mon) {
  const lines = [];
  const movesHtml = popMovesHtml(mon);
  if (movesHtml) lines.push(movesHtml);
  // The dummy note was removed on Tommy's request — the Training Slime gets
  // no description line. The boss note stays.
  if (mon.boss) {
    lines.push("<div>⚠️ This is a boss — its stats are boosted.</div>");
  }
  // Tangle debuff tag (Tommy): the 🕸️ ×N pill sits at the BOTTOM of the popup
  // (same shared-tip wiring as the combat status-row badge) whenever the
  // combatant carries Tangle stacks — hover/tap shows the detail tip.
  if (mon.web && mon.web > 0) {
    lines.push(`<div class="web-line">${webBadgeHtml(mon.web, "popup")}</div>`);
  }
  // Chill debuff tag (Tommy): the ❄️ ×N pill sits with the Tangle tag at the
  // BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Chill stacks — hover/tap shows the detail tip.
  if (mon.chill && mon.chill > 0) {
    lines.push(`<div class="web-line">${chillBadgeHtml(mon.chill, "popup")}</div>`);
  }
  // Daze debuff tag (Tommy): the 💫 ×N pill sits with the Tangle/Chill tags
  // at the BOTTOM of the popup (same shared-tip wiring) whenever the
  // combatant carries Daze stacks — hover/tap shows the detail tip.
  if (mon.daze && mon.daze > 0) {
    lines.push(`<div class="web-line">${dazeBadgeHtml(mon.daze, "popup")}</div>`);
  }
  // Burn debuff tag (Tommy): the 🔥 ×N pill sits with the Tangle/Chill tags at
  // the BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Burn stacks — hover/tap shows the detail tip.
  if (mon.burn && mon.burn > 0) {
    lines.push(`<div class="web-line">${burnBadgeHtml(mon.burn, "popup")}</div>`);
  }
  // Drown debuff tag (Tommy): the 🌊 ×N pill sits with the Burn tag at the
  // BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Drown stacks — hover/tap shows the detail tip.
  if (mon.drown && mon.drown > 0) {
    lines.push(`<div class="web-line">${drownBadgeHtml(mon.drown, "popup")}</div>`);
  }
  // Heat buff tag (Tommy): the ♨️ ×N pill sits with the Tangle/Chill/Burn tags at
  // the BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Heat stacks — hover/tap shows the detail tip.
  if (mon.heat && mon.heat > 0) {
    lines.push(`<div class="web-line">${heatBadgeHtml(mon.heat, "popup")}</div>`);
  }
  // Armor buff tag (Tommy): the 🪨 ×N pill sits with the other tags at the
  // BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Armor stacks — hover/tap shows the detail tip.
  if (mon.armor && mon.armor > 0) {
    lines.push(`<div class="web-line">${armorBadgeHtml(mon.armor, "popup")}</div>`);
  }
  // Corrode debuff tag (Tommy): the 🧪 ×N pill sits with the other tags at
  // the BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Corrode stacks — hover/tap shows the detail tip.
  if (mon.acid && mon.acid > 0) {
    lines.push(`<div class="web-line">${acidBadgeHtml(mon.acid, "popup")}</div>`);
  }
  // Exposed debuff tag (Tommy): the ❗ ×N pill sits with the other tags at
  // the BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Exposed stacks — hover/tap shows the detail tip.
  if (mon.exposed && mon.exposed > 0) {
    lines.push(`<div class="web-line">${exposedBadgeHtml(mon.exposed, "popup")}</div>`);
  }
  // Charge tag (Tommy): the 🔋 ×N pill sits with the other tags at the
  // BOTTOM of the popup (same shared-tip wiring) whenever the combatant
  // carries Charge stacks (Charge Up) — hover/tap shows the detail tip.
  if (mon.charge && mon.charge > 0) {
    lines.push(`<div class="web-line">${chargeBadgeHtml(mon.charge, "popup")}</div>`);
  }
  return lines.join("");
}

// The combat-style move boxes (.pop-move-box) of a combatant's moves — one
// per move: name, elemental + category tags, then "Power N · Cost …". Shared
// by the battle popup (combatantDetailFoot) and the quest-lobby champion
// popup (showCombatantModal) so both present moves the same way.
function popMovesHtml(mon) {
  if (!mon.moves || !mon.moves.length) return "";
  return `<div class="pop-moves">${mon.moves.map((id) => {
    const mv = moveById(id);
    // The meta line comes from the SHARED builder (moveRidersHtml).
    // The state line (Tommy): a state move (Puff Up → "Puffed Up") also
    // carries the "Gain Puffed Up" line here — same shared helper, same
    // interactive state word as the combat move buttons.
    return `<div class="pop-move-box" data-move-id="${mv.id}" title="View ability rules"><span class="mv-name${mv.type ? " mv-type-" + mv.type : ""}">${mv.name}</span>${moveTypeTag(mv)} ${catBadgeHtml(mv.cat)}<span class="mt">${moveRidersHtml(mv, mon.name)}</span>${moveRuleLineHtml(mv)}</div>`;
  }).join("")}</div>`;
}

// Ability rules popup (Tommy): clicking a move in the battle stat popup
// opens a second window with the move's basic info (the same "Power N ·
// Cost …" line as its move box) and its flavor text. A move that grants a
// STATE (Puff Up → "Puffed Up") appends the state word to the SAME
// Cost/Power meta line — "Cost: ☠️ 1 · Power 35 · Puffed Up" — like the
// compendium card's meta line; hover/tap on the word shows the state's tip
// text (the move's `rules` text rides in that tip — the window itself has
// NO separate Rules section anymore, Tommy). Clicking anywhere outside the
// box closes it; it never touches the battle stat popup underneath, which
// stays open behind.
function showMoveRulesPopup(moveId) {
  const mv = moveById(moveId);
  if (!mv) return;
  const modal = $("#move-rules-modal");
  // Basic info (Tommy): the SAME "Power N · Cost …" meta line every move box
  // renders (moveMetaLineHtml) — Power/fixed damage in gold (.mp), the cost
  // in green (.mc).
  // The granted STATE (Tommy): a move that puts its user into a state (Puff
  // Up → "Puffed Up") appends the state word to the meta line — on the SAME
  // line as Cost and Power, like the compendium card's meta line (Tommy's
  // correction: it is NOT its own "State" section at the bottom). The word
  // wears .mv-rider, so hover/tap shows the state's tip text; the tip rides
  // the same `state` field as every other surface.
  // Exception (Tommy): only a move that grants a `state` appends a word here
  // (Puff Up → "Puffed Up"). A move with just `rules` and no state adds NO
  // white reminder word (e.g. Stinky Miasma, Frosty Flippers) — the rider in
  // the meta line already tells the story.
  const stateName = mv.state ? mv.state.name : mv.name;
  const stateTip = mv.state ? mv.state.tip : "";
  const stateWord = mv.state && stateTip
    ? ` · <span class="mv-gain-word mv-state-name">Gain</span> <span class="mv-rider mv-state-name" `
      + `data-poison-tip="${stateTip}" `
      + `title="${escapeAttr(stateTip.replace(/\|/g, " "))}">${stateName}</span>`
    : "";
  const metaText = moveRidersHtml(mv) + stateWord;
  const flavorHtml = mv.flavor
    ? `<div class="mr-flavor">“${mv.flavor}”</div>`
    : "";
  // The title leads with the move's OWN NAME (Tommy) — the same .mv-name
  // span every other move box carries (element colour via mv-type-*), on its
  // own line above the type/category badges.
  modal.innerHTML = `
    <div class="mr-name"><span class="mv-name${mv.type ? " mv-type-" + mv.type : ""}">${mv.name}</span> ${moveTypeTag(mv)} ${catBadgeHtml(mv.cat)}</div>
    <div class="mr-meta">${metaText}</div>
    ${flavorHtml}`;
  $("#move-rules-overlay").classList.remove("hidden");
}

function closeMoveRulesPopup() { $("#move-rules-overlay").classList.add("hidden"); }

function closeModal() {
  $("#modal-overlay").classList.add("hidden");
  // The mutation tag reminder (#mut-tip) is per-popup ephemera (Tommy) —
  // closing the popup always takes any open tip with it.
  hideMutationTip();
}

function upgradeCost(u) {
  return Math.round(u.baseCost * Math.pow(u.costMult, state.upgrades[u.id]));
}

function renderUpgrades() {
  const list = $("#upgrade-list");
  list.innerHTML = "";
  for (const u of UPGRADES) {
    const lvl = state.upgrades[u.id];
    const maxed = lvl >= u.max;
    const cost = upgradeCost(u);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="emoji">${u.emoji}</div>
      <div class="body">
        <div class="name">${u.name} <span class="muted small">Lv.${lvl}/${u.max}</span></div>
        <div class="sub">${u.desc}</div>
      </div>`;
    const btn = document.createElement("button");
    btn.className = "btn small-btn";
    btn.textContent = maxed ? "MAX" : `🪙 ${fmt(cost)}`;
    btn.disabled = maxed || state.gold < cost;
    btn.addEventListener("click", () => {
      if (state.gold < cost) return;
      state.gold -= cost;
      state.upgrades[u.id]++;
      toast(`${u.emoji} ${u.name} upgraded to Lv.${state.upgrades[u.id]}`);
      save(); renderUpgrades();
    });
    card.appendChild(btn);
    list.appendChild(card);
  }
}

// (The top bar shows no gold counter — no 🪙 icon, no "0"; gold is only
// surfaced where it is spent. The DNA counter lives in renderTopbar() above
// — it appears once the player has acquired DNA for the first time.)

/* ---------------- Save / load (3 slots) ---------------- */

const SLOT_COUNT = 3;
const slotKey = (i) => `idle-monster-ranch-save-${i}`;
let currentSlot = null;   // null = no game loaded (on the menu)
let gameActive = false;   // game loop paused while on the menu

function readSlot(i) {
  try {
    const raw = localStorage.getItem(slotKey(i));
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function save() {
  if (currentSlot === null) return;
  try {
    localStorage.setItem(slotKey(currentSlot), JSON.stringify({ savedAt: Date.now(), state }));
  } catch (e) { /* ignore */ }
}

function load(slot) {
  const data = readSlot(slot);
  if (!data || !data.state) return false;
  state = Object.assign(freshState(), data.state);
  migrateVariance();
  state.lastTick = Date.now(); // don't accrue idle time while the menu was open
  return true;
}

// Old saves had rarity ratings; rarity is gone. For monsters created before
// the change, back out an equivalent variance from their current stats so
// their power is preserved across level-ups. Old saves also used a single
// atk/def pair — that power is mapped onto both defensive stats of the new
// schema (atk → patk, def → pdef/sdef). Saves from when "Physical" was a game
// type are retyped too — see the type migration below.
function migrateVariance() {
  // Species migration: removed species are retyped onto their replacements —
  // Mosslupine → Stagsprout, Rattick → Carabark, Thorn Boar → Twigecko,
  // Boulder → Boulderhorn, Dustpup → Dusthog, Voltmouse → Cracklecone,
  // Bog Serpent → Miaskunk, Venomscale → Gloomfang — so
  // old saves keep the monster (stats carry over; moves are fixed below).
  const SPECIES_RETIRED = { mosslupine: "stagsprout", rattick: "carabark", thornboar: "twigecko",
                            boulder: "boulderhorn", dustpup: "dusthog", voltmouse: "cracklecone",
                            bogserpent: "miaskunk", venomscale: "gloomfang" };
  for (const m of state.monsters) {
    if (SPECIES_RETIRED[m.speciesId]) m.speciesId = SPECIES_RETIRED[m.speciesId];
  }
  // Species removal without replacement: saved Dreammoth monsters are gone
  // for good — Psychic now runs on Somnadrift/Hootwise/Mesmerplume/Noctpurr.
  // Permadeath migration: saves from before permanent death could hold a
  // 0-HP monster (it used to be revived by idle healing). It is dead for
  // good — remove it from the roster on load.
  state.monsters = state.monsters.filter((m) => m.hp > 0 && m.speciesId !== "dreammoth");
  for (const m of state.monsters) {
    delete m.rarity;
    // Old single atk/def schema → split into the new Physical/Special stats.
    if (m.atk != null || m.def != null) {
      if (m.patk == null) m.patk = Math.max(1, Math.round(m.atk || 0));
      if (m.pdef == null) m.pdef = Math.max(1, Math.round(m.def || 0));
      if (m.satk == null) m.satk = Math.max(1, Math.round(m.atk || 0));
      if (m.sdef == null) m.sdef = Math.max(1, Math.round(m.def || 0));
      delete m.atk; delete m.def;
    }
    // Energy migration (COMBAT_MECHANICS.md §3): monsters saved before the
    // energy system existed get level 1 of their own type — the same
    // baseline every freshly spawned monster starts with.
    if (!m.typeLevels || typeof m.typeLevels !== "object") {
      const sp = specById(m.speciesId);
      m.typeLevels = sp ? { [sp.type]: 1 } : {};
    }
    if (m.variance && m.variance.patk != null) continue;
    const s = specById(m.speciesId);
    if (!s) { m.variance = Object.fromEntries(VARIANCE_KEYS.map((k) => [k, 1])); continue; }
    // Monster levels are gone: back the old level growth out so the
    // monster's current stats are preserved as pure variance.
    m.variance = Object.fromEntries(VARIANCE_KEYS.map((k) =>
      [k, m[k] / s.base[BASE_KEY[k]] || 1]));
    // Resilience (Tommy): saves from before the stat existed carried a
    // maxHp variance — derive the resilience from the monster's HP.
    if (m.variance.resilience == null) {
      const hpBase = s.base[BASE_KEY.maxHp] || 1;
      m.resilience = Math.max(1, Math.round(m.maxHp / RESILIENCE_HP));
      m.variance.resilience = m.resilience / hpBase;
      delete m.variance.maxHp;
    }
    // Monsters always know exactly their species' starting move now —
    // old saves carried the removed universal Tackle/Focus list.
    m.moves = [s.startMove];
    // Monster levels no longer exist — strip them from old saves.
    delete m.level; delete m.exp;
    // Monsters born before the Fertility stat existed get the birth roll
    // so every monster has some breeding attempts — standard 1-4, or the
    // species' fertRange for ranged species (Tommy).
    if (m.fertility == null) m.fertility = fertRollFor(s);
  }
  if (state.matingTimer && (!state.monsters.some((m) => m.id === state.matingTimer.aId) ||
                           !state.monsters.some((m) => m.id === state.matingTimer.bId))) {
    // a locked parent no longer exists — drop the timer
    state.matingTimer = null;
  }
  if (typeof partySelection !== "undefined" &&
      !state.monsters.some((m) => m.id === partySelection)) {
    // the picked champion died or was released — clear the stale pick
    partySelection = null;
  }
  for (const m of state.monsters) delete m.mutated;
  // "Physical" is no longer a game type (it is an attack category only, and
  // every monster can use Physical attacks). Retype anything saved while it
  // existed: Boulder, the old Physical monster, is Earth now, and a move's
  // type is always one of the 8 monster types.
  for (const m of state.monsters) {
    const sp = specById(m.speciesId);
    if (!sp) continue;
    if (!TYPES[m.type]) m.type = sp.type;                 // e.g. "physical" → species type
    if (Array.isArray(m.moves)) {
      m.moves = m.moves.filter((id) => MOVES[id] && TYPES[MOVES[id].type]);
      if (!m.moves.length) m.moves = [sp.startMove];       // e.g. old Physical-type Rock Throw
      // Monsters always know exactly their species' starting move (the
      // filter above keeps valid ids, so a species whose start move was
      // REPLACED — e.g. Mudtusk's old Rock Throw → Nasal Goo — still
      // migrates to the new one).
      if (m.moves[0] !== sp.startMove) m.moves = [sp.startMove];
    }
    // Every monster carries a Physical Resistance now (COMBAT_MECHANICS.md §6):
    // fill in the key for older saves, and drop any stale resistance keys
    // that are no longer valid.
    if (m.res && typeof m.res === "object") {
      for (const k of Object.keys(m.res)) if (!RES_KEYS.includes(k)) delete m.res[k];
      for (const k of RES_KEYS) if (typeof m.res[k] !== "number") m.res[k] = 0;
    } else {
      m.res = R();
    }
  }
  for (const egg of state.eggs) { delete egg.rarity; delete egg.mutated; }
  if (state.starter) for (const egg of state.starter.eggs) { delete egg.rarity; delete egg.mutated; }
  // Dungeon migration: old saves predate the dungeon map. Default the new
  // fields and drop any saved dungeon id that no longer exists.
  if (!state.dungeonProgress || typeof state.dungeonProgress !== "object") state.dungeonProgress = {};
  if (!Array.isArray(state.clearedDungeons)) state.clearedDungeons = [];
  // DNA migration: saves from before the looting phase existed have no dna /
  // dnaSeen fields — default them (load() Object.assigns over freshState,
  // but old saved states carry their own copies).
  if (typeof state.dna !== "number" || !isFinite(state.dna)) state.dna = 0;
  if (typeof state.dnaSeen !== "boolean") state.dnaSeen = state.dna > 0;
  // Mutation migration: saves from before the Mutation Lab existed have no
  // m.mutations arrays — default them, and drop unknown mutation ids.
  for (const m of state.monsters) {
    if (!Array.isArray(m.mutations)) m.mutations = [];
    else m.mutations = m.mutations.filter((id) => mutById(id));
  }
  if (!dungeonById(state.activeDungeonId) || !isDungeonUnlocked(dungeonById(state.activeDungeonId))) {
    state.activeDungeonId = DUNGEONS[0].id;
  }
}

/* ---------------- Main menu ---------------- */

function renderMenu() {
  const list = $("#slot-list");
  list.innerHTML = "";
  for (let i = 1; i <= SLOT_COUNT; i++) {
    const data = readSlot(i);
    const card = document.createElement("div");
    card.className = "card slot-card";
    const btns = document.createElement("div");
    btns.className = "actions";

    if (data && data.state) {
      const s = data.state;
      const when = data.savedAt ? new Date(data.savedAt).toLocaleString() : "";
      card.innerHTML = `
        <div class="emoji">🏡</div>
        <div class="body">
          <div class="name">Save ${i}</div>
          <div class="sub">🪙 ${fmt(s.gold)} · ${s.monsters.length} monsters · ${s.eggs.length} eggs</div>
          <div class="sub">${when}</div>
        </div>`;
      const cont = document.createElement("button");
      cont.className = "btn small-btn";
      cont.textContent = "Continue";
      cont.addEventListener("click", () => { playContinueSfx(); startGame(i); });
      const del = document.createElement("button");
      del.className = "btn small-btn danger";
      del.textContent = "Delete";
      // Hold for 0.5s instead of a confirm popup: releasing early cancels.
      enableHoldToConfirm(del, "Delete", () => {
        try { localStorage.removeItem(slotKey(i)); } catch (e) {}
        renderMenu();
      }, 500);
      btns.appendChild(cont);
      btns.appendChild(del);
    } else {
      card.innerHTML = `
        <div class="emoji">➕</div>
        <div class="body">
          <div class="name">Save ${i}</div>
          <div class="sub">Empty</div>
        </div>`;
      const nw = document.createElement("button");
      nw.className = "btn small-btn";
      nw.textContent = "New Game";
      nw.addEventListener("click", () => newGame(i));
      btns.appendChild(nw);
    }
    card.appendChild(btns);
    list.appendChild(card);
  }
}

// Which part of the menu is showing: "main" (title screen), "slots" (save slots),
// "compendium" (monster library), "settings" (sound etc.) or "dev" (dev mode).
function showMenuView(view) {
  $("#menu-main").classList.toggle("hidden", view !== "main");
  $("#menu-slots").classList.toggle("hidden", view !== "slots");
  $("#menu-compendium").classList.toggle("hidden", view !== "compendium");
  $("#menu-settings").classList.toggle("hidden", view !== "settings");
  $("#menu-dev").classList.toggle("hidden", view !== "dev");
  if (view === "slots") renderMenu();
  if (view === "compendium") renderCompendium();
  if (view === "settings") syncSoundSettingsUi();
}

// Reflects the current sound settings in the Settings screen controls.
function syncSoundSettingsUi() {
  const slider = $("#volume-slider");
  const val = $("#volume-value");
  const mute = $("#btn-mute");
  if (!slider || !mute) return;
  const pct = Math.round(sfxVolume * 100);
  slider.value = String(pct);
  slider.disabled = sfxMuted;
  if (val) val.textContent = sfxMuted ? "Muted" : `${pct}%`;
  mute.setAttribute("aria-checked", String(sfxMuted));
}

/* ---------------- Compendium (monster library) ---------------- */

// Green HP bar (with numbers underneath), placed right under the name/type.
// label (optional, Tommy): overrides the "HP x / y" numbers line — used by
// the compendium card for a species with a Resilience roll range ("HP 90-100").
function hpBarHtml(cur, max, label) {
  const pct = Math.max(0, Math.min(100, (cur / max) * 100));
  return `
    <div class="hpbar big"><div class="hpfill ${pct < 35 ? "low" : "green"}" style="width:${pct}%"></div></div>
    <div class="muted small" style="margin-top:2px">${label != null ? label : `HP ${Math.round(cur)} / ${max}`}</div>`;
}

// The "Resilience" stat-line label (Tommy): the word itself is a reminder
// trigger — hover (desktop) / click-tap (mobile) shows a two-line genetic tip
// via the shared #mut-tip mechanism:
//   "Genetic Variation: 9-10"
//   "Blazecrest's Genetic: 10" — the rolled NUMBER itself is colour-coded
//   against the range midpoint: above green, average gold, below red.
// `monName`/`rolled` come from the calling popup (the compendium species card
// has neither — the second line shows "—" there). Only species with a
// `resRange.resilience` carry the tip; every other species keeps the plain
// label until its own rebalance. Wired through the .res-range class in
// wireMutationTags (a .stat-brk is not present here).
// The verdict keys the genetic tip may colour its rolled number with
// (Tommy): above (green) / avg (gold) / below (red) — see .res-num in style.css.
const VERDICT_CLASSES = ["above", "avg", "below"];

// Shared tip wrapper (Tommy): EVERY stat and resistance label in the stat
// block carries the same two-line genetic reminder as Resilience does:
//   "Genetic Variation: <range or ->" + "<Monster>'s Genetic: <value>"
// rendered through the shared #mut-tip mechanism (.res-range class +
// data-res-tip/data-res-verdict, see wireMutationTags).
function genTipHtml(label, rangeText, genText, verdictCls, genLabel = "'s Genetic") {
  const lines = [`Genetic Variation: ${rangeText}`, genLabel ? `${genLabel}: ${genText}` : genText];
  return `<span class="res-range" data-res-tip="${escapeAttr(lines.join("\n"))}"${verdictCls ? ` data-res-verdict="${verdictCls}"` : ""}>${label}</span>`;
}

// The rolled-number verdict colour (Tommy's rule): ANY roll above the range
// midpoint is green (above average), below is red (below average), and only
// a roll landing ON the midpoint is gold (average). Null when there is
// nothing to colour. The midpoint is the TRUE (unrounded) middle, so an
// even span's midpoint is a .5 value — in a two-value range like 9-10 the
// upper value (10 > 9.5) is ALWAYS above average (green), never gold.
function verdictFor(rolled, lo, hi) {
  if (rolled == null) return null;
  const mid = (lo + hi) / 2;
  return rolled > mid ? "above" : rolled < mid ? "below" : "avg";
}

function resilienceNameHtml(speciesId, monName, rolled) {
  const s = speciesId ? specById(speciesId) : null;
  const r = s && s.resRange && s.resRange.resilience;
  if (!r) return "Resilience";
  if (rolled != null && monName) {
    // genLabel carries the monster name (Tommy): genTipHtml prepends the
    // "'s Genetic:" label itself — passing the full "<name>'s Genetic: N"
    // line as genText doubled the lead-in.
    return genTipHtml("Resilience", `${r[0]} - ${r[1]}`, String(rolled), verdictFor(rolled, r[0], r[1]), `${monName}'s Genetic`);
  }
  // No individual monster in view (compendium card) — nothing to colour.
  // genTipHtml appends the label + value itself: pass "—" as the value and
  // the label carries the name (or plain "Genetic" without one).
  return genTipHtml("Resilience", `${r[0]} - ${r[1]}`, "—", null, monName ? `${monName}'s Genetic` : "Genetic");
}

// The generic ±statVariance roll range for a species base stat (Tommy): the
// same numbers baseStatsFor rolls with — base × (1 ± statVariance), with the
// endpoints rounded the way Math.round does on .5 (so 0.5 rolls UP, keeping
// the displayed range reachable). Shown for every core stat without an
// explicit resRange. A base of 0 rolls 0 — the tip stays plain.
function statVarianceRange(baseVal) {
  const v = BALANCE.statVariance;
  const lo = Math.round(baseVal * (1 - v));
  const hi = Math.round(baseVal * (1 + v));
  return lo === hi ? null : [lo, hi];
}

// A ±15%-variance stat label (Tommy): the five core stats share the Resilience
// tip shape — the rounded base range as the variation, the rolled stat as the
// monster's genetic. `rolled` is the generated base stat (m.patk etc.); a
// monster whose save predates the stat (rolled == null) shows "—" on line 2.
// The compendium card (no monName) shows the range with "Genetic: —".
function varianceStatLabelHtml(label, key, speciesId, monName, rolled) {
  const s = speciesId ? specById(speciesId) : null;
  if (!s) return label;
  const range = statVarianceRange(s.base[key]);
  if (!range) return label;
  if (monName && rolled != null) {
    // Same shape as the Resilience tip (Tommy): the name rides in genLabel,
    // the rolled value in genText — no doubled "'s Genetic:" lead-in.
    return genTipHtml(label, `${range[0]} - ${range[1]}`, String(rolled), verdictFor(rolled, range[0], range[1]), `${monName}'s Genetic`);
  }
  return genTipHtml(label, `${range[0]} - ${range[1]}`, "—", null, monName ? `${monName}'s Genetic` : "Genetic");
}

// A resistance label (Tommy): resistances are fixed species traits — the
// variation line reads "—" and the monster's line simply names what it has
// ("Blazecrest's Genetic: 50%"). No verdict colour (nothing is rolled).
// `name` is the popup's monster name; without it the second line reads
// "Genetic: <value>" (compendium-style fallback).
// Shared by the resistance lines AND the fixed-trait exploration lines
// (Scouting / Looting) — same tip shape, no verdict colour.
function fixedTraitLabelHtml(label, valueText, name) {
  const v = valueText != null ? valueText : "—";
  return genTipHtml(label, "—", v, null, name ? `${name}'s Genetic` : "Genetic");
}
const resistanceLabelHtml = (label, resVal, name) =>
  fixedTraitLabelHtml(label, resVal != null ? `${resVal > 0 ? "+" : ""}${resVal}%` : "—", name);

// The exploration-trait labels (Tommy): Fertility, Scouting and Looting
// share the shared tip shape with the ranges folded in. A species WITH an
// explicit range (fertRange / scoutingRange / lootingRange — Blazecrest)
// shows it on the variation line ("Genetic Variation: 2-3"); every other
// species keeps the plain "—". `rolled` is the individual's birth roll when
// the card has one (a RANGED card with no roll yet shows "—" with no verdict
// colour, like the compendium fallback); `value` is the current total the
// monster's line reports (roll + mutation bonus, or the species trait).
// Shared builder used by the three helpers below — the card passes the
// species id, not just the name.
function exploreTipHtml(label, range, monName, rolled, value) {
  const rangeText = range ? `${range[0]} - ${range[1]}` : "—";
  let v;
  if (range) {
    // A ranged card reports the INDIVIDUAL's birth roll; a card without one
    // (compendium / starter preview) shows "—".
    v = rolled != null ? String(rolled) : "—";
  } else {
    v = value != null ? String(value) : "—";
  }
  // Verdict colour on the reported number (Tommy): same rule as Resilience —
  // above the range midpoint green, below red, on the midpoint gold. Only a
  // numeric reported value against a real range can be coloured.
  let verdict = null;
  if (range && /^-?\d+$/.test(v)) {
    verdict = verdictFor(Number(v), range[0], range[1]);
  }
  return genTipHtml(label, rangeText, v, verdict, monName ? `${monName}'s Genetic` : "Genetic");
}
function fertilityLabelHtml(speciesId, monName, rolled, value) {
  const s = speciesId ? specById(speciesId) : null;
  return exploreTipHtml("Fertility", s && s.fertRange, monName, rolled, value);
}
function scoutingLabelHtml(speciesId, monName, rolled, value) {
  const s = speciesId ? specById(speciesId) : null;
  return exploreTipHtml("Scouting", s && s.scoutingRange, monName, rolled, value);
}
function lootingLabelHtml(speciesId, monName, rolled, value) {
  const s = speciesId ? specById(speciesId) : null;
  return exploreTipHtml("Looting", s && s.lootingRange, monName, rolled, value);
}

// Type line for a monster card. Rendered as the same tag pill as the combat
// badges (see setCombatantMeta) so every card reads consistently. A monster
// with no type (the Training Slime) gets a muted "No type" label instead of a
// badge — there is no Physical type to fall back on any more.
// typeLevel (optional): the monster's elemental level from typeLevels — the
// battle stat popup passes it so the badge reads "Level 1 Water" exactly like
// the combat meta line (setCombatantMeta); every other card leaves it out and
// shows the plain type name.
function typeLabelHtml(type, typeLevel, extraTypes) {
  const t = type ? TYPES[type] : null;
  if (!t) return `<span class="muted">No type</span>`;
  const lvlText = typeLevel != null ? `Level ${typeLevel} ` : "";
  const own = `<span class="type-badge type-${type}">${t.emoji} ${lvlText}${t.name}</span>`;
  // Extra elemental tags (Tommy): the monster's additional types (the
  // Elemental Mutation) — one type badge each, in insertion order. Each new
  // type CARRIES ITS LEVEL (Tommy): its typeLevels value, defaulting to 1 —
  // so the stat block reads "Level 1 Fire" next to the own-type badge, the
  // same wording the combat meta line uses (setCombatantMeta).
  const extra = (extraTypes || [])
    .map((et) => {
      // Accept both a bare type string and a [type, level] pair (the stat
      // popup passes pairs so the tag can read "Level 1 Fire").
      const etType = Array.isArray(et) ? et[0] : et;
      const etLvl = (Array.isArray(et) ? et[1] : 0) || 1;
      return etType !== type && TYPES[etType]
        ? `<span class="type-badge type-${etType}">${TYPES[etType].emoji} Level ${etLvl} ${TYPES[etType].name}</span>`
        : "";
    })
    .join("");
  return own + extra;
}

// Full-width monster detail card: name + type on one line, HP bar,
// optional move box directly under it, 7 stat lines stacked on the LEFT,
// all resistances on the RIGHT, and a muted footer for move/description/
// parents. Used by the hatch reveal and the monster detail modal.
function monsterDetailHtml(opts) {
  // Stat-breakdown tip (Tommy): when `breakdown` is supplied (a stat key ->
  // rendered-value html map, e.g. from statBreakdownHtml), hovering/tapping
  // the stat's value shows how the sum is built (base + mutation bonuses →
  // total) via the shared #mut-tip. Stats without an entry render plain.
  // Combat modifiers (Tommy): while the monster carries Tangle/Chill/Heat
  // stacks its attack values are the modified ones and wear the SAME
  // breakdown-tip shape (combatBreakdownHtml in combatantModalHtmlFor) — the
  // number itself carries no icon or note; the calculation is what the
  // hover/tap reveals.
  // Genetic reminder labels (Tommy): EVERY stat and resistance label in this
  // card carries the Resilience tip shape — see genTipHtml / varianceStatLabelHtml
  // / resistanceLabelHtml. `rolled` carries the monster's GENERATED base stats
  // (m.patk etc.); `resName` is the popup's monster name (same wording as
  // `monName`) used by the resistance tips.
  const bd = opts.breakdown || {};
  const statVal = (key, v) => bd[key] != null ? bd[key] : v;
  // Ranged-species compendium VIEW (Tommy): the species card (showSpeciesModal
  // sets opts.speciesView) shows the ROLL RANGE on the value itself instead
  // of a single base/trait number — Resilience "9-10" via opts.resilience,
  // the five core stats via statVarianceRange, the ranged resistances via
  // physicalResRange / resRollRanges, and Fertility / Scouting / Looting via
  // fertRange / scoutingRange / lootingRange. LOW end red, HIGH end green
  // (the genetic tip's verdict palette — .res-num in style.css).
  const speciesView = !!opts.speciesView;
  const speciesForView = speciesView && opts.speciesId ? specById(opts.speciesId) : null;
  // A range pair rendered with the verdict palette: low red, high green.
  // Optional prefix/suffix ride along as plain text (resistances: "" / "%").
  const rangePairHtml = (lo, hi, pre = "", suf = "") =>
    `${pre}<span class="res-num res-below">${lo}</span> - <span class="res-num res-above">${hi}</span>${suf}`;

  const statCls = (key) => bd[key] != null ? " has-brk" : "";
  const rolled = opts.rolled || {};
  const statLabel = (label, key) => varianceStatLabelHtml(label, key, opts.speciesId, opts.monName, rolled[key]);
  const resName = opts.resName || opts.monName;
  const resLabel = (label, key) => {
    // Ranged resistances (Tommy): a species that rolls a resistance at birth
    // (Physical via physicalResRange, the 8 elementals via resRollRanges)
    // shows its range on the variation line and the individual's rolled value
    // on the monster's line ("Blazecrest's Genetic: +12%"); every other
    // resistance keeps the fixed-trait tip shape.
    const s = opts.speciesId ? specById(opts.speciesId) : null;
    const range = key === "physical" && s && s.physicalResRange
      ? s.physicalResRange
      : s && s.resRollRanges && s.resRollRanges[key];
    if (range) {
      const rolled = opts.res && opts.res[key];
      const v = rolled != null ? `${rolled > 0 ? "+" : ""}${rolled}%` : "—";
      // Verdict colour on the rolled number (Tommy): same rule as
      // Resilience — above the range midpoint green, below red, on it gold.
      const verdict = rolled != null ? verdictFor(rolled, range[0], range[1]) : null;
      return genTipHtml(label, `${range[0]} - ${range[1]}%`, v, verdict,
        resName ? `${resName}'s Genetic` : "Genetic");
    }
    return resistanceLabelHtml(label, opts.res && opts.res[key], resName);
  };
  // Exploration-trait lines (Tommy): Fertility, Scouting and Looting carry
  // the shared genetic tip with their per-species ranges folded in
  // (fertRange / scoutingRange / lootingRange). `rolled` carries the
  // individual's birth roll; the monster's line reports the CURRENT total
  // (opts.scouting / opts.looting / opts.fertility — roll + mutation bonus).
  const exploreLabel = (label, rangeKey, value) => {
    const s = opts.speciesId ? specById(opts.speciesId) : null;
    const range = s ? s[rangeKey] : null;
    const rollKey = rangeKey === "fertRange" ? "fertility" : rangeKey.replace("Range", "");
    return exploreTipHtml(label, range, resName, range ? rolled[rollKey] : null, value);
  };
  // Exploration-trait VALUE cell (Tommy): Scouting and Looting carry the
  // mutation-baked TOTAL like every other stat — when a bought mutation
  // touched the trait, the value rides the shared .stat-brk breakdown tip
  // ("Base: 4 / Alert Eyes +2 / Total: 6"). The 💰/🔎 prefix stays OUTSIDE
  // the breakdown span (only the number is interactive).
  const exploreValue = (emoji, rangeKey, value) => {
    const emojiPrefix = emoji ? `${emoji} ` : "";
    if (speciesView && speciesForView) {
      const r = speciesForView[rangeKey];
      if (r) return emojiPrefix + rangePairHtml(r[0], r[1]);
    }
    if (value != null && bd[rangeKey.replace("Range", "")] != null) {
      return emojiPrefix + bd[rangeKey.replace("Range", "")];
    }
    return emojiPrefix + (value != null ? value : "—");
  };
  // Big icon (Tommy): the compendium species card (speciesView) shows the
  // monster icon 3× larger (132px) than the standard 44px detail icon.
  const emojiSize = speciesView ? 132 : 44;
  return `
    <div class="m-detail${speciesView ? " m-detail-species" : ""}">
      <div class="m-head">
        <div class="emoji" style="font-size:${emojiSize}px">${opts.emoji}</div>
        <div class="m-id">
          <div class="m-name">${opts.name}</div>
          <div class="sub">${typeLabelHtml(opts.type, opts.typeLevel, opts.extraTypes)}</div>
          ${hpBarHtml(opts.hp, opts.maxHp, opts.hpText)}
        </div>
      </div>
      ${opts.moveHtml || ""}
      <div class="m-cols">
        <div class="m-stats">
          <div class="k res-title">Stats</div>
          <div class="m-stat"><span class="k">${resilienceNameHtml(opts.speciesId, opts.monName, opts.resilience)}</span><span class="v${statCls("resilience")}">${statVal("resilience", (typeof opts.resilience === "string" && /^\d+ - \d+$/.test(opts.resilience)) ? rangePairHtml(...opts.resilience.split(" - ")) : opts.resilience != null ? opts.resilience : "—")}</span></div>
          <div class="m-stat"><span class="k">${statLabel("Physical Attack", "patk")}</span><span class="v${statCls("patk")}">${speciesView && speciesForView ? (() => { const r = statVarianceRange(speciesForView.base.patk); return r ? rangePairHtml(r[0], r[1]) : opts.stats.patk; })() : statVal("patk", opts.stats.patk)}</span></div>
          <div class="m-stat"><span class="k">${statLabel("Physical Defense", "pdef")}</span><span class="v${statCls("pdef")}">${speciesView && speciesForView ? (() => { const r = statVarianceRange(speciesForView.base.pdef); return r ? rangePairHtml(r[0], r[1]) : opts.stats.pdef; })() : statVal("pdef", opts.stats.pdef)}</span></div>
          <div class="m-stat"><span class="k">${statLabel("Special Attack", "satk")}</span><span class="v${statCls("satk")}">${speciesView && speciesForView ? (() => { const r = statVarianceRange(speciesForView.base.satk); return r ? rangePairHtml(r[0], r[1]) : opts.stats.satk; })() : statVal("satk", opts.stats.satk)}</span></div>
          <div class="m-stat"><span class="k">${statLabel("Special Defense", "sdef")}</span><span class="v${statCls("sdef")}">${speciesView && speciesForView ? (() => { const r = statVarianceRange(speciesForView.base.sdef); return r ? rangePairHtml(r[0], r[1]) : opts.stats.sdef; })() : statVal("sdef", opts.stats.sdef)}</span></div>
          <div class="m-stat"><span class="k">${statLabel("Speed", "spd")}</span><span class="v${statCls("spd")}">${speciesView && speciesForView ? (() => { const r = statVarianceRange(speciesForView.base.spd); return r ? rangePairHtml(r[0], r[1]) : opts.stats.spd; })() : statVal("spd", opts.stats.spd)}</span></div>
          <div class="m-stat"><span class="k">${exploreLabel("Fertility", "fertRange", opts.fertility)}</span><span class="v">${exploreValue("💕", "fertRange", opts.fertility)}</span></div>
          <div class="m-stat"><span class="k">${exploreLabel("Scouting", "scoutingRange", opts.scouting != null ? `🔎 ${opts.scouting}` : "—")}</span><span class="v${statCls("scouting")}">${exploreValue("🔎", "scoutingRange", opts.scouting)}</span></div>
          <div class="m-stat"><span class="k">${exploreLabel("Looting", "lootingRange", opts.looting != null ? `💰 ${opts.looting}` : "—")}</span><span class="v${statCls("looting")}">${exploreValue("💰", "lootingRange", opts.looting)}</span></div>
        </div>
        <div class="m-res">
          <div class="k res-title">Resistances</div>
          ${RES_KEYS.map((k) => {
            const r = opts.res[k] || 0;
            const cls = r > 0 ? "res-pos" : r < 0 ? "res-neg" : "";
            const sign = r > 0 ? "+" : "";
            // Ranged-species compendium view (Tommy): the value is the roll
            // RANGE ("0-25%" / "50-75%" / "-75--25%"), not a fixed trait
            // number — low end red, high end green (rangePairHtml).
            const vHtml = speciesView && speciesForView ? (() => {
              const rr = k === "physical" ? speciesForView.physicalResRange
                : speciesForView.resRollRanges && speciesForView.resRollRanges[k];
              return rr ? rangePairHtml(rr[0], rr[1], "", "%") : `${sign}${r}%`;
            })() : `${sign}${r}%`;
            // Physical is a resistance key, not a game type — it gets the
            // attack-category badge's look (👊) instead of TYPES[k].
            const label = k === "physical"
              ? `${CAT_BADGE.Physical.emoji} ${CAT_BADGE.Physical.resLabel}`
              : `${TYPES[k].emoji} ${TYPES[k].name}`;
            return `<div class="m-stat"><span class="k">${resLabel(label, k)}</span><span class="v ${speciesView ? "" : cls}">${vHtml}</span></div>`;
          }).join("")}
        </div>
      </div>
      <div class="m-foot">${opts.foot}</div>
    </div>`;
}

// Species sorted by type (TYPES declaration order), then alphabetically by
// name within a type. Used by both compendium lists (menu + popup).
function speciesByType() {
  const typeOrder = Object.keys(TYPES);
  return [...SPECIES].sort((a, b) => {
    const ta = typeOrder.indexOf(a.type);
    const tb = typeOrder.indexOf(b.type);
    return (ta - tb) || a.name.localeCompare(b.name);
  });
}

function renderCompendium() {
  // One roster: every species doubles as a collectible AND as the wild
  // monsters the player fights on quests — there is no foes section.
  const spList = $("#compendium-species");
  spList.innerHTML = "";
  for (const s of speciesByType()) {
    const card = document.createElement("div");
    card.className = "card";
    // Type badge on its own line under the name (Tommy) — .comp-type-line.
    card.innerHTML = `
      <div class="emoji">${s.emoji}</div>
      <div class="body">
        <div class="name">${s.name}</div>
        <div class="comp-type-line"><span class="type-badge type-${s.type}">${TYPES[s.type].emoji} ${TYPES[s.type].name}</span></div>
      </div>`;
    card.addEventListener("click", () => showSpeciesModal(s));
    spList.appendChild(card);
  }
}

/* In-game compendium popup: opened from the top bar 📖 button so the player
   doesn't have to exit to the main menu. It reuses the same card rendering as
   the menu compendium, built into a scrollable popup panel. */

function buildCompendiumContent() {
  const frag = document.createDocumentFragment();
  // One roster — collectible monsters are also the wild quest foes.
  const hSp = document.createElement("h3");
  hSp.textContent = "Monsters";
  frag.appendChild(hSp);
  const spList = document.createElement("div");
  spList.className = "card-list";
  for (const s of speciesByType()) {
    const card = document.createElement("div");
    card.className = "card";
    // Type badge on its own line under the name (Tommy) — .comp-type-line.
    card.innerHTML = `
      <div class="emoji">${s.emoji}</div>
      <div class="body">
        <div class="name">${s.name}</div>
        <div class="comp-type-line"><span class="type-badge type-${s.type}">${TYPES[s.type].emoji} ${TYPES[s.type].name}</span></div>
      </div>`;
    card.addEventListener("click", () => showSpeciesModal(s));
    spList.appendChild(card);
  }
  frag.appendChild(spList);
  return frag;
}

function openCompendiumPopup() {
  const body = $("#compendium-modal-body");
  body.innerHTML = "";
  body.appendChild(buildCompendiumContent());
  $("#compendium-overlay").classList.remove("hidden");
}

function closeCompendiumPopup() {
  $("#compendium-overlay").classList.add("hidden");
}

function showSpeciesModal(s) {
  const modal = $("#modal");
  // Base stats — same monsterDetailHtml layout as the starter reveal cards.
  // Resilience roll range (Tommy): the compendium ONLY shows the species'
  // range for a rebalanced species ("9-10", HP "90-100") instead of a single
  // base number. Everything else in the game keeps showing the monster's
  // current value.
  const resRange = s.resRange && s.resRange.resilience;
  const resLo = resRange ? resRange[0] : s.base.hp;
  const resHi = resRange ? resRange[1] : s.base.hp;
  modal.innerHTML = monsterDetailHtml({
    // speciesId drives the label tips' ranges (Tommy) — the compendium card
    // shows the species' fertRange / scoutingRange / lootingRange too.
    speciesId: s.id,
    // Species card flag (Tommy): monsterDetailHtml switches the stat and
    // resistance VALUES to their roll ranges ("11-15", "50-75%") instead of
    // the single base/trait numbers.
    speciesView: true,
    emoji: s.emoji,
    name: s.name,
    type: s.type,
    // The species card is always full HP — pass the top of the range so the
    // bar reads "HP 100 / 100" for a ranged species; hpText overrides the
    // label with the range ("HP 90-100") on the compendium card only.
    hp: resHi * RESILIENCE_HP,
    maxHp: resHi * RESILIENCE_HP,
    hpText: resRange ? `HP ${resLo * RESILIENCE_HP} - ${resHi * RESILIENCE_HP}` : undefined,
    // Spaced dash (Tommy): the value itself reads "9 - 10" — monsterDetailHtml's
    // range-value branch splits on " - " and colours the ends red / green.
    resilience: resRange ? `${resLo} - ${resHi}` : resLo,
    stats: { patk: s.base.patk, pdef: s.base.pdef, satk: s.base.satk, sdef: s.base.sdef, spd: s.base.spd },
    // species view: no individual monster — the ranged species show their
    // per-species ranges on the label tips; scouting/looting keep the
    // species trait values on the card.
    fertility: null,
    scouting: s.scouting,
    looting: s.looting,
    res: s.res,
    foot: "",
    // Starting Ability box: right under the HP bar, above the stat lines.
    moveHtml: startMoveHtml(s.startMove, s.name),
  });
  $("#modal-overlay").classList.remove("hidden");
}

function showMenu() {
  gameActive = false;
  closeCompendiumPopup(); // never leave the popup open behind the menu
  for (const s of document.querySelectorAll("#screen-root .screen")) s.classList.add("hidden");
  $("#screen-menu").classList.remove("hidden");
  $("#topbar").classList.add("hidden");
  $("#tabbar").classList.add("hidden");
  showMenuView("main");
}

function startGame(slot) {
  if (!load(slot)) { toast("Could not load that save."); return; }
  currentSlot = slot;
  // Permadeath: loading a save with no monsters left (and no starter choice
  // in progress) is a dead run — show Game Over instead of entering the game.
  if (!state.starter && !state.monsters.length) { showGameOver(); return; }
  enterGame();
}

/* ---------------- GAME OVER (all monsters permanently dead) ----------------
   Permadeath means an empty roster is final: the run is over. A
   gold-bordered popup offers the only way out — back to the main menu, where
   the player can start a New Game or load another save slot. */

function showGameOver() {
  gameActive = false; // stop the idle loop — nothing is left to tend
  closeModal();
  const modal = $("#modal");
  modal.innerHTML = `
    <div class="gameover">
      <div class="gameover-emoji">💀</div>
      <div class="gameover-title">GAME OVER</div>
      <div class="gameover-sub">Every monster you owned has died. In this ranch, death is forever.</div>
    </div>
    <div class="starter-modal-actions">
      <button class="btn primary" id="btn-gameover-menu">Return to Menu</button>
    </div>`;
  $("#modal-overlay").classList.remove("hidden");
  $("#btn-gameover-menu").addEventListener("click", () => {
    // Fully wipe the dead run — state, battle, selections, transient UI
    // flags and the save slot itself — then go home. Nothing may leak into
    // the next game.
    resetToMenu(currentSlot);
    showMenu();
  });
}

// Hard reset for a finished (dead) run: replaces every piece of run state
// with pristine values so no HP, battle, or dungeon progress can leak into
// the next game. `slot` (optional) is the save the dead run lived in — it
// is removed from storage so the menu never offers the corpse again.
function resetToMenu(slot) {
  // 1) the dead run's save slot — gone for good
  if (slot != null) {
    try { localStorage.removeItem(slotKey(slot)); } catch (e) { /* ignore */ }
  }
  // 2) all persisted + in-memory run state
  state = freshState();
  currentSlot = null;
  battle = null;
  partySelection = null;
  breedSelection = [];
  // 3) transient UI flags — a half-played gacha animation or a selected
  // starter egg must not carry over into the next game's screens
  starterSelected = null;
  starterBusy = false;
  ranchEggBusy = false;
  gameActive = false;
  tutorialLobbyGlow = false; // the tutorial lobby glow never leaks to the menu
  // 4) popups: close whatever is open so nothing lingers behind the menu
  closeModal();
  closeCompendiumPopup();
  $("#howto-overlay").classList.add("hidden");
  hideProfessorIntro();
  hideStarterCelebration();
}

// Dev mode → Quick Start (Tommy): starts a new game (first empty slot, else
// slot 1) and skips every intro step — greeting, How to Play and the chest
// taps. The save is seeded straight into the "eggs" stage with all three
// eggs already opened (result: "revealed"), so the first decision the player
// faces is choosing one of the three revealed starters.
function devQuickStart() {
  let slot = 1;
  for (let i = 1; i <= SLOT_COUNT; i++) {
    if (!readSlot(i)) { slot = i; break; }
  }
  state = freshState();
  state.starter = {
    stage: "eggs",
    eggs: rollStarterEggs(),
    chosen: null,
    taps: CHEST_TAPS_NEEDED,
  };
  for (const egg of state.starter.eggs) egg.result = "revealed";
  currentSlot = slot;
  save();
  enterGame();
  // Skip the concealment newGame adds for the greeting/tutorial, then open
  // the starter screen directly — eggs revealed, pick one to keep.
  document.getElementById("screen-starter").classList.remove("hidden-soft");
  showStarter();
  toast(`🛠️ Dev: Quick Start on Save ${slot}`);
}

// Dev mode → Mutation Shop (Tommy): the fast lane into the Mutation Lab.
// Three random monsters are offered; once one is picked the game jumps
// straight into the FIRST mutation shop — the lab that normally opens after
// defeating the stage-1 Training Slime — with 100 DNA in the wallet. It
// mirrors Quick Start (first empty slot, else slot 1) but stops at the
// starter choice instead of skipping it: the player must pick a monster
// first (the lab needs a champion). The DNA grant and the jump are flagged
// on the state so they survive the save in between and fire exactly once.
function devMutationShop() {
  let slot = 1;
  for (let i = 1; i <= SLOT_COUNT; i++) {
    if (!readSlot(i)) { slot = i; break; }
  }
  state = freshState();
  state.starter = {
    stage: "eggs",
    eggs: rollStarterEggs(),
    chosen: null,
    taps: CHEST_TAPS_NEEDED,
  };
  for (const egg of state.starter.eggs) egg.result = "revealed";
  state.devMutationShop = true; // fires once in chooseStarter, then cleared
  currentSlot = slot;
  save();
  enterGame();
  // Same skips as Quick Start — greeting, How to Play, chest taps — then
  // straight to the revealed-egg choice.
  document.getElementById("screen-starter").classList.remove("hidden-soft");
  showStarter();
  toast(`🛠️ Dev: Mutation Shop on Save ${slot} — pick one of the three!`);
}

// Dev mode → Loot (Tommy): like Mutation Shop but for the looting phase.
// It mirrors Mutation Shop (first empty slot, else slot 1) and stops at the
// starter choice instead of skipping it: the player picks one of the three
// revealed monsters, then the game jumps straight into the tutorial
// dungeon's Training Slime defeat — the looting roll screen opens right away.
// The jump is flagged on the state so it survives the save in between and
// fires exactly once.
function devLoot() {
  let slot = 1;
  for (let i = 1; i <= SLOT_COUNT; i++) {
    if (!readSlot(i)) { slot = i; break; }
  }
  state = freshState();
  state.starter = {
    stage: "eggs",
    eggs: rollStarterEggs(),
    chosen: null,
    taps: CHEST_TAPS_NEEDED,
  };
  for (const egg of state.starter.eggs) egg.result = "revealed";
  state.devLoot = true; // fires once in chooseStarter, then cleared
  currentSlot = slot;
  save();
  enterGame();
  // Same skips as Quick Start — greeting, How to Play, chest taps — then
  // straight to the revealed-egg choice.
  document.getElementById("screen-starter").classList.remove("hidden-soft");
  showStarter();
  toast(`🛠️ Dev: Loot on Save ${slot} — pick one of the three!`);
}

// Dev mode → Loot 2 (Tommy): identical to Loot but the jump targets stage 2
// instead of stage 1 — after the starter pick the run starts at the Training
// Piñata (Murky Pond), its defeat is faked, and its looting roll screen opens
// right away. The flag carries the target stage index so it survives the save
// in between and fires exactly once.
function devLoot2() {
  let slot = 1;
  for (let i = 1; i <= SLOT_COUNT; i++) {
    if (!readSlot(i)) { slot = i; break; }
  }
  state = freshState();
  state.starter = {
    stage: "eggs",
    eggs: rollStarterEggs(),
    chosen: null,
    taps: CHEST_TAPS_NEEDED,
  };
  for (const egg of state.starter.eggs) egg.result = "revealed";
  state.devLoot = { stageIdx: 1 }; // fires once in chooseStarter, then cleared
  currentSlot = slot;
  save();
  enterGame();
  // Same skips as Quick Start — greeting, How to Play, chest taps — then
  // straight to the revealed-egg choice.
  document.getElementById("screen-starter").classList.remove("hidden-soft");
  showStarter();
  toast(`🛠️ Dev: Loot 2 on Save ${slot} — pick one of the three!`);
}

// Dev mode → Training Dummy (Tommy): a compendium-style picker for just the
// monsters. No save slot is touched — the picked species is spun into a
// throwaway monster and dropped straight into combat against the stage-1
// Training Slime (the tutorial dungeon's Practice Ring). Back returns to the
// dev menu.
function devTrainingDummy() {
  gameActive = false; // no idle loop while the picker is up
  $("#screen-menu").classList.add("hidden");
  $("#topbar").classList.add("hidden");
  $("#tabbar").classList.add("hidden");
  closeCompendiumPopup();
  renderDevTrainingPicker();
  for (const s of document.querySelectorAll("#screen-root .screen")) s.classList.add("hidden");
  $("#screen-dev-training").classList.remove("hidden");
}

// The picker itself: one compendium-style card per species (same markup as
// the compendium lists) — but clicking a card goes STRAIGHT into combat,
// there is no stats popup.
function renderDevTrainingPicker() {
  const list = $("#dev-training-list");
  list.innerHTML = "";
  for (const s of speciesByType()) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="emoji">${s.emoji}</div>
      <div class="body">
        <div class="name">${s.name} <span class="type-badge type-${s.type}">${TYPES[s.type].emoji} ${TYPES[s.type].name}</span></div>
      </div>`;
    card.addEventListener("click", () => devTrainingFight(s));
    list.appendChild(card);
  }
}

// The picked species enters combat: a fresh monster of it (rolled variance,
// like a wild-born one) becomes the champion and the run starts at the
// tutorial dungeon's stage 1 — the Training Slime. The state is replaced
// outright (freshState): the dev fight never touches any save slot, and
// showMenu()'s screen reset hides the picker again on the way out.
function devTrainingFight(species) {
  state = freshState();
  state.devTraining = true; // dev fight: skips the energy tutorial popup
  const mon = createMonster(species.id);
  state.monsters.push(mon);
  currentSlot = null; // nothing is ever saved from a dev training fight
  gameActive = true;
  battle = null;
  breedSelection = [];
  partySelection = mon.id;
  hideProfessor();
  $("#topbar").classList.remove("hidden");
  showAllTabs();
  // Straight into the fight: startRun opens the expedition view and the
  // battle view; the normal stage intro → initiative → turn flow follows.
  startRun(DUNGEONS[0], 0);
  toast(`🥊 Dev: Training fight — ${species.name} vs the Training Slime`);
}

// After the chosen starter joins the roster (chooseStarter): the dev Loot
// hook — straight into the tutorial dungeon's Training Slime defeat so the
// looting roll screen opens right away. Only runs while state.devLoot is set
// (set by devLoot() / devLoot2(), cleared here — never fires on a normal
// starter pick). The flag may carry the target stage index (state.devLoot
// {stageIdx}) — Loot 2 targets stage 2, the Training Piñata; plain Loot
// (state.devLoot === true) targets stage 1, the Training Slime.
function devEnterLoot() {
  const stageIdx = (state.devLoot && typeof state.devLoot === "object")
    ? state.devLoot.stageIdx : 0;
  state.devLoot = false;
  const dungeon = dungeonById(state.activeDungeonId);
  partySelection = state.monsters[state.monsters.length - 1].id; // the picked starter
  // Start the tutorial dungeon AT the target stage and fake its defeat
  // exactly like devEnterMutationShop does — stage cleared, awaiting continue
  // — then open the looting popup for that stage's loot table so the player
  // can roll for loot straight away.
  startRun(dungeon, stageIdx);
  battle.over = true; // the fake KO: no turn sequence may ever run
  setCombatantActive(null);
  const enc0 = battle.encounters[battle.stageIdx];
  const foeName = enc0 && enc0.pinata ? TRAINING_PINATA.name
    : (enc0 && enc0.dummy ? TRAINING_DUMMY.name : enc0.name);
  battleLog(`The ${foeName} fainted!`, "good");
  state.dungeonProgress[dungeon.id] =
    Math.max(state.dungeonProgress[dungeon.id] || 0, battle.stageIdx + 1);
  battleLog("Stage cleared! Press Continue for the next stage.", "info");
  battle.busy = false;
  battle.awaitingContinue = true;
  const enc = battle.encounters[battle.stageIdx];
  if (enc && enc.loot && openLootPopup(enc.loot)) {
    save();
    renderBattle();
    toast(`🛠️ Dev: ${foeName} defeated — roll for loot!`);
    return;
  }
  // Fallback (loot table missing): the stage carries no shop either, so just
  // continue as a normal win would.
  continueBattle();
}

// After the chosen starter joins the roster (chooseStarter): the dev Mutation
// Shop hook — 100 DNA, straight into the tutorial dungeon at stage 2 so the
// Mutation Lab opens right after the stage-1 Training Slime would have been
// defeated. Only runs while state.devMutationShop is set (set by
// devMutationShop(), cleared here — never fires on a normal starter pick).
function devEnterMutationShop() {
  state.devMutationShop = false;
  addDna(100);
  const dungeon = dungeonById(state.activeDungeonId);
  partySelection = state.monsters[state.monsters.length - 1].id; // the picked starter
  // Start the tutorial dungeon AT the Training Slime (stage 1) and fake its
  // defeat exactly like endBattleTurn does — stage cleared, awaiting continue —
  // so the Mutation Lab opens immediately. "Skip — Next Battle" then runs the
  // normal continue flow into stage 2 (Murky Pond), just like a real win.
  startRun(dungeon, 0);
  battle.over = true; // the fake KO: no turn sequence may ever run
  setCombatantActive(null);
  battleLog("The Training Slime fainted!", "good");
  state.dungeonProgress[dungeon.id] =
    Math.max(state.dungeonProgress[dungeon.id] || 0, battle.stageIdx + 1);
  battleLog("Stage cleared! Press Continue for the next stage.", "info");
  battle.busy = false;
  battle.awaitingContinue = true;
  openMutationShop(); // the FIRST mutation shop visit, straight away
  save();
  renderBattle();
  toast(`🛠️ Dev: Mutation Lab — 100 ${DNA_ICON} DNA granted`);
}

function newGame(slot) {
  state = freshState();
  // New games start by choosing a starter: the chest reveals 3 eggs of
  // unique elemental types; the player keeps exactly one of them.
  state.starter = { stage: "chest", eggs: [], chosen: null, taps: 0 };
  currentSlot = slot;
  save();
  enterGame();
  // A new game opens with Professor Herb's greeting screen — the How to
  // Play tutorial only appears after the player taps the green OK button.
  // enterGame can't know the intro is about to open (the tutorial overlay
  // isn't up yet) so it reveals the starter screen by default — re-hide it
  // here. It stays concealed behind the greeting AND the whole How to Play
  // tutorial; onHowToCheck reveals it once the last checkmark is tapped.
  document.getElementById("screen-starter").classList.add("hidden");
  showProfessorIntro();
}

/* ---------------- HOW TO PLAY tutorial (shown on New Game) ----------------
   The player taps the checkbox on each step to proceed: each step unlocks
   the next, and tapping the last step's checkbox closes the popup and starts
   the starter chest. The checkbox of the next actionable step flashes gold
   as a hint, and every checkmark plays a completion chime. Steps are listed
   in order; LAST_STEP is the final one. */

const HOWTO_STEPS = ["1", "2", "3"];

/* ---------------- Professor's opening greeting (new game) ----------------
   The very first thing a new game shows: Professor Herb above a speech
   bubble saying "So you want to be a monster master? Then you better listen
   up!" with a single green OK button. Tapping OK dismisses her and opens
   the How to Play tutorial. */

const PROFESSOR_INTRO_LINE =
  "So you want to be a monster master? Then you better listen up!";

// Reward message: after the last How to Play checkbox is tapped, Professor
// Herb reappears with this line above a green OK button. Tapping OK then
// reveals the Choose Your Starter screen.
const PROFESSOR_REWARD_LINE =
  "Extraordinary! You learn so fast! Please take this as a reward!";

// True when the greeting overlay currently shows the reward message
// (vs. the opening greeting), so its OK button knows what to do next.
function profIntroIsReward() {
  return $("#prof-intro-line").textContent === PROFESSOR_REWARD_LINE;
}

function showProfessorIntro(line, sfx) {
  const overlay = $("#prof-intro-overlay");
  if (!overlay) { showHowToPlay(); return; } // safety: never block the flow
  $("#prof-intro-line").textContent = line || PROFESSOR_INTRO_LINE;
  const fig = $("#prof-intro-fig");
  if (fig && !fig.innerHTML) fig.innerHTML = PROFESSOR_SVG;
  overlay.classList.remove("hidden");
  if (sfx === false) playHowtoCheckSfx(); // reward pops right after a checkmark
  else playProfAppearSfx(); // greet the player as Professor appears
}

function hideProfessorIntro() {
  const overlay = $("#prof-intro-overlay");
  if (overlay) overlay.classList.add("hidden");
}

/* ---------------- Starter spotlight (Tommy) ----------------
   The very first beat after the starter is chosen: the monster's icon zooms
   in huge at the screen centre, wiggles and glows for ~1s, then fades out
   and the celebration popup takes over. */

// Plays the zoom-in spotlight and resolves once it has faded out. The DOM
// nodes are (re)built for every pick so the CSS animations always restart.
function playStarterSpotlight(species) {
  return new Promise((resolve) => {
    const overlay = $("#starter-spotlight-overlay");
    if (!overlay) { resolve(); return; } // safety: never block the flow
    const fig = $("#starter-spotlight-fig");
    fig.replaceWith(fig.cloneNode(false)); // restart the CSS animations
    const figEl = $("#starter-spotlight-fig");
    figEl.textContent = species.emoji;
    overlay.classList.remove("hidden");
    playAddToRanchSfx(); // the zoom pop deserves a fanfare too
    // Handover without a gap (Tommy): after the zoom + wiggle the
    // celebration is shown in the SAME frame the spotlight is dropped —
    // showStarterCelebration hides the spotlight itself. Both overlays use
    // the identical opaque dark backdrop, so the dark never lifts and the
    // Quest screen behind is never visible between the beats.
    setTimeout(() => {
      showStarterCelebration(species);
      resolve();
    }, 1550); // 0.5s zoom + 1s wiggle/glow
  });
}

/* ---------------- Starter celebration (after keeping the starter) ----------------
   Right after the starter is chosen, Professor Herb pops up above the new
   monster with a congratulation line and a green Continue button. */

function showStarterCelebration(species) {
  const overlay = $("#starter-celebrate-overlay");
  if (!overlay) return;
  // The spotlight is dropped in the SAME frame the celebration appears
  // (Tommy) — both overlays share the identical dark backdrop, so the swap
  // is invisible and the Quest screen behind never peeks through.
  const spotlight = $("#starter-spotlight-overlay");
  if (spotlight) spotlight.classList.add("hidden");
  $("#starter-celebrate-fig").textContent = species.emoji;
  $("#starter-celebrate-name").textContent = species.name;
  $("#starter-celebrate-line").textContent =
    `A great choice! Now it's time for ${species.name} to enter a dungeon!`;
  const fig = $("#starter-celebrate-prof-fig");
  if (fig && !fig.innerHTML) fig.innerHTML = PROFESSOR_SVG;
  overlay.classList.remove("hidden");
  playWelcomeSfx();
}

function hideStarterCelebration() {
  const overlay = $("#starter-celebrate-overlay");
  if (overlay) overlay.classList.add("hidden");
}

function showHowToPlay() {
  const overlay = $("#howto-overlay");
  // Reset to the initial state: Step 1 unchecked, the rest locked.
  for (const btn of overlay.querySelectorAll(".howto-check")) {
    btn.setAttribute("aria-checked", "false");
    btn.textContent = "";
    btn.disabled = btn.dataset.step !== HOWTO_STEPS[0];
    btn.classList.remove("howto-check-hint");
  }
  // Step 1's checkbox is the first action — flash it gold.
  const first = document.querySelector('.howto-check[data-step="1"]');
  if (first) first.classList.add("howto-check-hint");
  // Professor Herb greets the player above the title, inside the gold border.
  const profFig = document.getElementById("howto-prof-fig");
  if (profFig && !profFig.innerHTML) profFig.innerHTML = PROFESSOR_SVG;
  overlay.classList.remove("hidden");
  playWelcomeSfx(); // greet the player as the tutorial appears
}

function onHowToCheck(btn) {
  if (btn.disabled) return;
  btn.setAttribute("aria-checked", "true");
  btn.textContent = "✓";
  btn.classList.remove("howto-check-hint"); // done — stop flashing
  playHowtoCheckSfx();
  const idx = HOWTO_STEPS.indexOf(btn.dataset.step);
  if (idx === HOWTO_STEPS.length - 1) {
    // Last step — close the tutorial, but BEFORE the starter screen appears,
    // Professor Herb pops in with a reward message. Its green OK button then
    // reveals the starter screen (chest + eggs).
    $("#howto-overlay").classList.add("hidden");
    // Tutorial glow (Tommy): arm the lobby gold pulses — the dungeon's
    // "Unlocked" button first, then the starter's "Send" button. The flag
    // survives the starter choice; the Send click ends the tutorial.
    tutorialLobbyGlow = true;
    showProfessorIntro(PROFESSOR_REWARD_LINE, false);
  } else {
    // Unlock the next step and flash its checkbox gold as a hint.
    const next = document.querySelector(`.howto-check[data-step="${HOWTO_STEPS[idx + 1]}"]`);
    if (next) {
      next.disabled = false;
      next.classList.add("howto-check-hint");
    }
  }
}

function enterGame() {
  gameActive = true;
  $("#screen-menu").classList.add("hidden");
  $("#topbar").classList.remove("hidden");
  battle = null;
  breedSelection = [];
  partySelection = null;
  hideProfessor(); // only the starter screen shows the professor
  // A brand-new game starts hidden: the starter screen stays concealed
  // while Professor Herb's greeting and the How to Play tutorial run;
  // onHowToCheck reveals it once the last step is checked. Only resume it
  // directly when the tutorial isn't open (e.g. a future skip path).
  if (state.starter) {
    document.getElementById("screen-starter").classList.add("hidden");
    if (document.getElementById("howto-overlay").classList.contains("hidden")) showStarter();
  } else { showAllTabs(); showScreen("expedition"); }
  renderTopbar();
}

// The bottom tab bar is hidden entirely while the starter choice runs — the
// player's only option is the chest. Once the starter is chosen the tab bar
// returns with only the Quest tab visible.
function updateTabVisibility() {
  $("#tabbar").classList.toggle("hidden", !!state.starter);
}

// Only the Quest tab is shown; Ranch/Breed/Build stay hidden.
function showAllTabs() {
  for (const t of document.querySelectorAll(".tab")) {
    t.classList.toggle("hidden", t.dataset.screen !== "expedition");
  }
}

/* ---------------- Starter choice (new game) ---------------- */

// One egg per game type, so the three starters are always unique types
// (no duplicate monster types). Each egg is a random species of its type —
// now drawn from all 8 types, so any monster can appear as a starter.
function rollStarterEggs() {
  const types = Object.keys(TYPES).sort(() => Math.random() - 0.5); // shuffled
  return types.slice(0, 3).map((type) => {
    const species = pick(SPECIES.filter((s) => s.type === type));
    return {
      speciesId: species.id,
      variance: rollVariance(),        // rolled once at reveal, so the preview
                                       // and the final monster always match
      fertility: fertRollFor(species), // rolled once here (fertRange for
                                       // ranged species) so the preview and
                                       // the final monster always match
      result: null,                    // null | "revealed" | "kept" | "released"
    };
  });
}

/* ---------------- Professor (starter choice) ----------------
   A friendly cartoon professor, drawn as inline SVG so it scales cleanly
   on any screen and needs no image files. She greets the player at the
   chest and coaches the choice with short lines in her speech bubble. */

const PROFESSOR_SVG = `
<svg viewBox="0 0 120 132" width="100%" height="100%" role="img" aria-label="Professor Herb">
  <!-- lab coat / body -->
  <path d="M28 132 C28 96 40 84 60 84 C80 84 92 96 92 132 Z" fill="#e8ecf5"/>
  <path d="M52 88 L60 100 L68 88 L64 86 L56 86 Z" fill="#5ad1a0"/>
  <path d="M46 92 C46 110 48 124 50 132 M74 92 C74 110 72 124 70 132" stroke="#c6cede" stroke-width="2" fill="none"/>
  <!-- head -->
  <circle cx="60" cy="52" r="30" fill="#f6cfa5"/>
  <!-- hair: bun + fringe -->
  <path d="M30 50 C28 26 44 16 60 16 C76 16 92 26 90 50 C88 38 80 30 60 30 C40 30 32 38 30 50 Z" fill="#9b6b46"/>
  <circle cx="88" cy="24" r="9" fill="#9b6b46"/>
  <!-- glasses -->
  <circle cx="48" cy="52" r="10" fill="rgba(255,255,255,.25)" stroke="#3a4560" stroke-width="2.5"/>
  <circle cx="72" cy="52" r="10" fill="rgba(255,255,255,.25)" stroke="#3a4560" stroke-width="2.5"/>
  <path d="M58 52 L62 52 M38 50 L32 46 M82 50 L88 46" stroke="#3a4560" stroke-width="2.5" fill="none"/>
  <!-- eyes + smile + blush -->
  <circle cx="48" cy="53" r="2.6" fill="#2b3348"/>
  <circle cx="72" cy="53" r="2.6" fill="#2b3348"/>
  <path d="M52 68 Q60 75 68 68" stroke="#b06a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <circle cx="40" cy="64" r="3.5" fill="#f0a58a" opacity=".6"/>
  <circle cx="80" cy="64" r="3.5" fill="#f0a58a" opacity=".6"/>
  <!-- raised arm waving -->
  <path d="M88 100 C100 92 106 82 106 70" stroke="#e8ecf5" stroke-width="10" fill="none" stroke-linecap="round"/>
  <circle cx="106" cy="66" r="7" fill="#f6cfa5"/>
  <!-- pocket + pen -->
  <rect x="36" y="110" width="12" height="10" rx="2" fill="#d4dae8"/>
  <rect x="39" y="106" width="3" height="8" rx="1.5" fill="#5aa8e0"/>
</svg>`;

// A wooden treasure chest with a golden lock and a hint of sparkle inside —
// drawn as inline SVG (like Professor Herb) so it needs no image files and
// scales cleanly. Replaces the 🧰 emoji, which read as a toolbox.
const CHEST_SVG = `
<svg viewBox="0 0 160 140" width="220" height="192" role="img" aria-label="Treasure chest">
  <!-- glow peeking from under the lid -->
  <ellipse cx="80" cy="92" rx="52" ry="8" fill="#ffd75e" opacity=".45"/>
  <!-- body -->
  <rect x="22" y="86" width="116" height="44" rx="7" fill="#8a5a33"/>
  <rect x="22" y="86" width="116" height="10" fill="#6f4526"/>
  <!-- wood grain -->
  <path d="M34 104 H126 M34 116 H126" stroke="#6f4526" stroke-width="3" stroke-linecap="round" opacity=".6"/>
  <!-- arched lid -->
  <path d="M22 88 C22 52 46 36 80 36 C114 36 138 52 138 88 Z" fill="#a06a3c"/>
  <path d="M32 88 C32 58 52 45 80 45 C108 45 128 58 128 88" fill="none" stroke="#7c4e2a" stroke-width="3" opacity=".6"/>
  <!-- gold bands -->
  <path d="M22 88 C22 52 46 36 80 36 C114 36 138 52 138 88" fill="none" stroke="#e3b23c" stroke-width="8"/>
  <rect x="70" y="36" width="20" height="94" fill="#e3b23c"/>
  <rect x="74" y="36" width="4" height="94" fill="#f6d36b" opacity=".8"/>
  <!-- lock plate + keyhole -->
  <rect x="64" y="82" width="32" height="26" rx="6" fill="#f2c14e" stroke="#b8860b" stroke-width="2.5"/>
  <circle cx="80" cy="92" r="5" fill="#5a3d1a"/>
  <path d="M80 95 L80 102" stroke="#5a3d1a" stroke-width="4" stroke-linecap="round"/>
  <!-- sparkles -->
  <path d="M28 44 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#ffd75e"/>
  <path d="M136 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="#ffd75e"/>
  <circle cx="122" cy="62" r="3" fill="#fff2b0"/>
</svg>`;

// Professor Herb appears during the starter choice with NO dialogue — no
// speech bubble, no chatbox above her. She is purely decorative now.
function showProfessor() {
  const el = $("#professor");
  const fig = $("#professor-fig");
  if (!el || !fig) return;
  if (!fig.innerHTML) fig.innerHTML = PROFESSOR_SVG;
  el.classList.remove("hidden");
}

function hideProfessor() {
  const el = $("#professor");
  if (el) el.classList.add("hidden");
}

function showStarter() {
  for (const s of document.querySelectorAll("#screen-root .screen")) s.classList.add("hidden");
  // Clear the pre-tutorial concealment class so the screen is visible.
  document.getElementById("screen-starter").classList.remove("hidden-soft");
  $("#screen-starter").classList.remove("hidden");
  $("#topbar").classList.remove("hidden");
  updateTabVisibility(); // no bottom tabs during the starter screen
  // The starter screen is a single-focus moment: the chest is the only thing
  // to tap, so the whole bottom tab bar (Quest included) stays hidden.
  if (!state.starter) hideStarterPanels();
  renderStarter();
}

// The stats panel lives at the bottom of the starter screen instead of a
// popup. `selected` is the egg index currently shown (or null = hidden).
let starterSelected = null;

// Invisible stand-in rendered inside the hidden panel while no egg has been
// revealed yet. It has the same layout as a real stats card, so the panel
// reserves roughly its final height from the moment the eggs appear — the
// egg row no longer jumps up when the first reveal opens the panel.
// CSS (see #screen-starter #starter-panels.hidden) keeps the panel in the
// flow but invisible until real content replaces this.
function renderStarterPanelPlaceholder() {
  const panels = $("#starter-panels");
  panels.innerHTML = `
    <div class="m-detail">
      <div class="m-head">
        <div class="emoji" style="font-size:44px">🥚</div>
        <div class="m-id">
          <div class="m-name">&nbsp;</div>
          <div class="sub">&nbsp;</div>
        </div>
      </div>
      <div class="m-cols">
        <div class="m-stats">${"<div class='m-stat'><span class='k'>&nbsp;</span><span class='v'>&nbsp;</span></div>".repeat(8)}</div>
        <div class="m-res">${"<div class='m-stat'><span class='k'>&nbsp;</span><span class='v'>&nbsp;</span></div>".repeat(RES_KEYS.length)}</div>
      </div>
      <div class="starter-modal-actions"><div class="btn primary">&nbsp;</div></div>
    </div>`;
}

// `keepContent` skips emptying the panel — renderStarter passes it so the
// placeholder it just rendered survives.
function hideStarterPanels(keepContent = false) {
  starterSelected = null;
  const panels = $("#starter-panels");
  if (!panels) return;
  panels.classList.add("hidden");
  if (!keepContent) panels.innerHTML = "";
}

// Title swap: while the chest is still locked the header reads
// "Open your REWARD!" (REWARD in rainbow), and once the chest bursts and
// the eggs appear it switches to a waving "CHOOSE YOUR STARTER!" — every
// letter bobs on a staggered delay so the wave rolls across the phrase,
// and STARTER itself stays bold + rainbow.
const STARTER_TITLE = {
  chest: `Open your <span class="starter-reward-rainbow">REWARD</span>!`,
  eggs: `CHOOSE YOUR <span class="starter-title-rainbow">STARTER</span>!`,
};
// The wave title gets one span per letter with an incremental delay (see
// .starter-letter in style.css), grouped into nowrap .starter-word spans so
// the title can still wrap between words on narrow screens.
function starterWaveHtml(text) {
  let delay = starterTitleDelay;
  return text.split(" ").map((word) => {
    const letters = [...word].map((ch) => {
      const html = `<span class="starter-letter" style="animation-delay:${(delay * 0.07).toFixed(2)}s">${ch}</span>`;
      delay++;
      return html;
    }).join("");
    return `<span class="starter-word">${letters}</span>`;
  }).join(" ");
}
// Delay counter for the wave: continues across the words of one title so the
// roll never restarts mid-phrase. Reset per render by setStarterTitle.
let starterTitleDelay = 0;
function setStarterTitle(stage) {
  const el = $("#starter-title");
  if (!el) return;
  starterTitleDelay = 0;
  if (stage === "eggs") {
    // Two lines (Tommy): "CHOOSE YOUR" (default text color) on top,
    // rainbow "STARTER!" below.
    el.innerHTML = starterWaveHtml("CHOOSE YOUR") + "<br>" +
      `<span class="starter-title-rainbow">${starterWaveHtml("STARTER!")}</span>`;
  } else if (STARTER_TITLE[stage]) {
    el.innerHTML = STARTER_TITLE[stage];
  }
}

function renderStarter() {
  const area = $("#starter-area");
  const note = $("#starter-note");
  area.innerHTML = "";
  const st = state.starter;
  // Right-side panel placement (Tommy): on the eggs stage the stats panel
  // moves to the right of the screen (CSS: #starter-panels.side) so the full
  // card is visible without scrolling. Other stages keep the old layout.
  const panelsEl = $("#starter-panels");
  if (panelsEl) panelsEl.classList.toggle("side", !!(st && st.stage === "eggs"));
  if (!st) return;
  starterBusy = false;
  setStarterTitle(st.stage);

  if (st.stage === "chest") {
    showProfessor();
    if (chestAnimating) {
      // A gacha opening sequence is playing — don't rebuild the chest mid-burst.
      return;
    }
    const tapsLeft = CHEST_TAPS_NEEDED - (st.taps || 0);
    note.textContent = tapsLeft > 1
      ? `Tap the chest to open it! (${tapsLeft} more)`
      : "Tap the chest to open it! (1 more)";
    const chest = document.createElement("button");
    chest.className = "chest-btn";
    chest.setAttribute("aria-label", "Open the chest");
    chest.innerHTML = CHEST_SVG;
    chest.addEventListener("click", tapStarterChest);
    area.appendChild(chest);
    return;
  }

  // Egg stage: tap to reveal a monster. The type stays a secret until the
  // egg is opened. After revealing, all three can be inspected again (tap
  // a hatched monster) before committing to exactly one — no releasing.
  // No hint text under the title at this stage (Tommy).
  showProfessor();
  note.textContent = "";
  const row = document.createElement("div");
  row.className = "starter-egg-row";
  st.eggs.forEach((egg, i) => {
    const el = document.createElement("div");
    const sp = specById(egg.speciesId);
    const revealed = egg.result === "revealed" || egg.result === "kept";
    el.className = "starter-egg" + (starterSelected === i ? " selected" : "");
    const label = revealed ? "Tap to view" : "Tap to reveal";
    // Unopened eggs hide both species and type — the surprise is the point.
    el.innerHTML = `<span class="egg-emoji">${revealed ? sp.emoji : "🥚"}</span>
      <span class="egg-label">${label}</span>`;
    el.addEventListener("click", () => {
      if (egg.result === "revealed") selectStarter(i);    // show its stats below
      else if (!egg.result) openStarterEgg(i);            // first reveal: gacha animation
    });
    row.appendChild(el);
  });
  area.appendChild(row);
  // Keep the bottom panel in sync with the current selection (e.g. after a
  // reload mid-choice, or when the selection was cleared). While nothing is
  // selected, show an invisible placeholder so the panel's space is already
  // reserved and the eggs don't shift when the first stats panel opens.
  const panels = $("#starter-panels");
  if (starterSelected !== null && st.eggs[starterSelected]?.result === "revealed") {
    renderStarterPanels(starterSelected);
  } else {
    hideStarterPanels(true); // keep `hidden` but keep the space reserved
    panels.innerHTML = "";
    renderStarterPanelPlaceholder();
  }
}

// Show one revealed monster's stats in the bottom panel. Tapping another
// egg simply re-renders this panel — the quick way to compare all three.
function selectStarter(idx) {
  const st = state.starter;
  if (!st || st.stage !== "eggs") return;
  const egg = st.eggs[idx];
  if (!egg || egg.result !== "revealed") return;
  starterSelected = idx;
  renderStarter(); // refreshes the selected-egg highlight and the panel
}

// Bottom stats panel content for one revealed starter egg.
function renderStarterPanels(idx) {
  const st = state.starter;
  const panels = $("#starter-panels");
  const egg = st.eggs[idx];
  const species = specById(egg.speciesId);
  // Neutral variance fallback — every core key must be present, or the
  // stats compute as NaN (resilience included since the Resilience change).
  const variance = egg.variance && egg.variance.resilience != null
    ? egg.variance
    : Object.fromEntries(VARIANCE_KEYS.map((k) => [k, 1]));
  const stats = baseStatsFor(species, variance);
  panels.classList.remove("hidden");
  // Same monsterDetailHtml layout as every other monster card.
  panels.innerHTML = monsterDetailHtml({
    speciesId: species.id,
    monName: species.name,
    // Genetic reminder labels (Tommy): the starter's rolled stats (same
    // variance roll the panel shows). Fertility carries the egg's roll;
    // scouting/looting have no roll yet (the starter is created on commit),
    // so a ranged species' labels show "—" for those lines.
    rolled: { patk: stats.patk, pdef: stats.pdef, satk: stats.satk, sdef: stats.sdef, spd: stats.spd,
      fertility: egg.fertility, scouting: null, looting: null },
    emoji: species.emoji,
    name: species.name,
    type: species.type,
    // Starters begin at level 1 of their elemental type (same badge format
    // as the battle meta line) — pass it so the card reads "Level 1 Water".
    typeLevel: 1,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    resilience: stats.resilience,
    stats: { patk: stats.patk, pdef: stats.pdef, satk: stats.satk, sdef: stats.sdef, spd: stats.spd },
    fertility: egg.fertility ?? fertRollFor(species),
    scouting: species.scouting,
    looting: species.looting,
    res: species.res,
    foot: "",
    // Starting Ability box: right under the HP bar, above the stat lines.
    moveHtml: startMoveHtml(species.startMove, species.name),
  }) + `
    <div class="starter-modal-actions">
      <button class="btn primary" id="btn-starter-keep">Keep ${species.name}</button>
    </div>`;
  $("#btn-starter-keep").addEventListener("click", () => chooseStarter(idx));
}

// The chest is locked: it takes 5 taps to open it. Each tap shakes the
// chest with a wooden knock; on the final tap the lid bursts open.
const CHEST_TAPS_NEEDED = 5;

function tapStarterChest() {
  const st = state.starter;
  if (!st || st.stage !== "chest") return;
  st.taps = (st.taps || 0) + 1;
  if (st.taps >= CHEST_TAPS_NEEDED) {
    openStarterChest();
    return;
  }
  save();
  playChestKnockSfx();
  renderStarter(); // update the "X more" hint (also rebuilds the button)
  shakeChest();    // shake the freshly-rendered chest
}

// Quick shake animation on the chest element after a tap.
function shakeChest() {
  const el = document.querySelector(".chest-btn");
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth; // restart the animation
  el.classList.add("shake");
}

// Gacha-style chest opening: charge-up shake → flash + light rays +
// confetti burst centered on the chest → eggs rise out of the light.
let chestAnimating = false; // blocks taps while the opening sequence plays

async function openStarterChest() {
  const st = state.starter;
  if (!st || st.stage !== "chest" || chestAnimating) return;
  chestAnimating = true;
  const chestEl = document.querySelector(".chest-btn");
  const note = $("#starter-note");
  if (note) note.textContent = "Something's inside…";

  // 1) The locked chest rattles harder and harder (charge-up).
  if (chestEl) chestEl.classList.add("charging");
  playChestChargeSfx();
  await wait(950);

  // 2) Burst! Spinning rainbow light rays + flash + confetti centered on the
  //    chest, layered UNDER it so the chest pops on top of the light,
  //    with the opening fanfare. (Egg reveals keep the rays off — only the
  //    chest opening gets the full rainbow.)
  playChestOpenSfx();
  playGachaBurst(chestEl, { delay: 0.35, behind: true });
  if (chestEl) chestEl.classList.add("opened");
  // Burst length: 0.35s flash delay + ~1.15s flash + confetti particles.
  // Everything ends at the same instant — no dead time before the cut.
  await wait(1500);

  // 3) Hard cut: chest, rays and overlay all vanish at the SAME moment,
  //    then the eggs appear. (Removing .opened snaps the chest away —
  //    the pop animation never fades it.)
  const overlay = $("#gacha-overlay");
  if (chestEl) chestEl.classList.remove("opened");
  overlay.classList.add("hidden");
  chestAnimating = false;
  st.stage = "eggs";
  st.eggs = rollStarterEggs(); // one egg per type — no duplicates
  st.chosen = null;
  save();
  renderStarter();
  toast("🥚 Three eggs appeared — tap one to see what's inside!");
}

let starterBusy = false;   // blocks taps while the gacha effect plays

const GACHA_COLORS = ["#f4c95d", "#5ad1a0", "#b48af0", "#5aa8e0", "#e07a5a", "#ffffff"];

/* ---------------- Tiny WebAudio sound effects ----------------
   Synthesized on the fly — no audio files needed. Created lazily
   on first use so it starts inside a user gesture (tap). */
// Sound settings live outside save slots (persist across sessions).
const SETTINGS_KEY = "idle-monster-ranch-sound";
let sfxMuted = false;
let sfxVolume = 0.7;   // 0..1
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
  if (saved && typeof saved === "object") {
    if (typeof saved.muted === "boolean") sfxMuted = saved.muted;
    if (typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1) sfxVolume = saved.volume;
  }
} catch (e) {}
function saveSoundSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ muted: sfxMuted, volume: sfxVolume })); } catch (e) {}
}

let sfxCtx = null;
function sfx() {
  if (sfxMuted) return null;
  if (!sfxCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    sfxCtx = new AC();
  }
  if (sfxCtx.state === "suspended") sfxCtx.resume();
  return sfxCtx;
}

// Simple tone helper: a waveshape oscillator with an AD envelope.
function sfxTone(ctx, { freq = 440, type = "sine", start = 0, dur = 0.15, gain = 0.2, glideTo = null }) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  const peak = Math.max(0.0002, gain * sfxVolume);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// Damage impact (Tommy, 2026-12-23): an AIRY "fwip" played the moment HP
// is taken away — a fast, soft sine sweep DOWN (~900 → 250Hz, the blow
// cutting through the air) with a tiny quiet tick as it arrives. No bass,
// no crunch — light and breezy. (History: v1 heavy "BOOM-crack" — too
// harsh; v2 soft muffled thump — fine, but Tommy wanted to try this one.)
// Called from execMove right after the defender's HP drops, for both
// rolled attacks (on the hit) and fixed-damage moves (Tackle).
function playDamageHitSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the whoosh itself: a fast airy sweep down through the midrange
  sfxTone(ctx, { freq: 900, type: "sine", start: 0, dur: 0.15, gain: 0.22, glideTo: 250 });
  // the arrival: a small, quiet blip as the whoosh lands
  sfxTone(ctx, { freq: 300, type: "triangle", start: 0.12, dur: 0.07, gain: 0.12 });
}

// Attack MISS sting (Tommy, 2026-12-24): played on the Continue click
// when the attack MISSED — a playful deflating "wah-peep!": two short
// downward triangle notes (D6 → A5), like a little balloon losing air —
// a comic "nu-uh". Same warm/melodic rules as the rest of the combat
// sounds: no low tones, no noise — only sines/triangles in the bright
// register. (History: a low sawtooth BUMP and noise gusts were rejected
// earlier; the earlier melodic G5→D6 "boo-beep!" was the fallback
// standard.) A landed hit gets no sound here — the damage "fwip" in
// execMove carries the hit.
function playAttackMissSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the deflating chirp: D6 → A5, the second note a touch longer
  sfxTone(ctx, { freq: 1174.66, type: "triangle", start: 0, dur: 0.1, gain: 0.16 });      // D6
  sfxTone(ctx, { freq: 880.0, type: "triangle", start: 0.11, dur: 0.18, gain: 0.14 });     // A5, held
  // a tiny sine droop under the second note — the last little sigh
  sfxTone(ctx, { freq: 659.25, type: "sine", start: 0.11, dur: 0.22, gain: 0.06, glideTo: 587.33 }); // E5 → D5
}

// A single wooden "knock" while the locked chest is being tapped —
// duller and shorter than the full opening sequence.
function playChestKnockSfx() {
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 120, type: "sine", start: 0, dur: 0.1, gain: 0.2, glideTo: 60 });
  sfxTone(ctx, { freq: 240, type: "square", start: 0, dur: 0.04, gain: 0.05 });
}

// Charge-up rumble while the chest rattles before bursting: a rising
// wooden rattle (fast low knocks) under a growing shimmer — tension
// building into the opening fanfare.
function playChestChargeSfx() {
  const ctx = sfx();
  if (!ctx) return;
  for (let i = 0; i < 6; i++) {
    sfxTone(ctx, { freq: 90 + i * 12, type: "sine", start: i * 0.13, dur: 0.09, gain: 0.1 + i * 0.02, glideTo: 55 });
  }
  // rising shimmer underneath, like the light gathering inside
  sfxTone(ctx, { freq: 440, type: "sine", start: 0.3, dur: 0.65, gain: 0.05, glideTo: 880 });
}

// Quick "tick tick" while the egg shakes.
function playEggShakeSfx() {
  const ctx = sfx();
  if (!ctx) return;
  for (let i = 0; i < 3; i++) {
    sfxTone(ctx, { freq: 180 + i * 30, type: "square", start: i * 0.15, dur: 0.07, gain: 0.08 });
  }
}

// Chest opening: heavier and woodier than the egg — a low wooden creak
// plus a solid latch "thunk" before the lid springs open.
function playChestOpenSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // wooden creak: slow low glide down-up
  sfxTone(ctx, { freq: 140, type: "sawtooth", start: 0, dur: 0.28, gain: 0.06, glideTo: 90 });
  // latch thunk: short low thud
  sfxTone(ctx, { freq: 110, type: "sine", start: 0.3, dur: 0.14, gain: 0.22, glideTo: 55 });
  sfxTone(ctx, { freq: 220, type: "square", start: 0.3, dur: 0.06, gain: 0.06 });
  // lid springs open: bouncy two-note "ta-DAA!"
  sfxTone(ctx, { freq: 392, type: "triangle", start: 0.48, dur: 0.14, gain: 0.16 });
  sfxTone(ctx, { freq: 523.25, type: "triangle", start: 0.64, dur: 0.3, gain: 0.16 });
  sfxTone(ctx, { freq: 659.25, type: "triangle", start: 0.64, dur: 0.3, gain: 0.1 });
}

/* Friendly "welcome" fanfare for when the How to Play popup opens: a warm
   ascending major arpeggio (C–E–G–C) with a soft high shimmer, inviting the
   player to keep going. */
function playWelcomeSfx() {
  const ctx = sfx();
  if (!ctx) return;
  const notes = [261.63, 329.63, 392.0, 523.25]; // C4 E4 G4 C5
  notes.forEach((freq, i) => {
    sfxTone(ctx, { freq, type: "triangle", start: i * 0.11, dur: 0.16, gain: 0.18 });
  });
  // Sparkly tail on the top note.
  sfxTone(ctx, { freq: 1046.5, type: "sine", start: 0.33, dur: 0.3, gain: 0.07 });
  sfxTone(ctx, { freq: 1318.5, type: "sine", start: 0.41, dur: 0.34, gain: 0.06 });
}

// Lighter "hello" for the menu button and Professor's appearance: a quick
// two-note chirp (G4–C5), shorter and softer than the welcome fanfare so the
// full fanfare stays reserved for the tutorial opening.
function playProfAppearSfx() {
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 392.0, type: "triangle", start: 0, dur: 0.09, gain: 0.15 });  // G4
  sfxTone(ctx, { freq: 523.25, type: "triangle", start: 0.08, dur: 0.14, gain: 0.15 }); // C5
  sfxTone(ctx, { freq: 1046.5, type: "sine", start: 0.08, dur: 0.18, gain: 0.05 });  // C6 sparkle
}

// Loading a save: a bright two-note "let's go!" chirp (C5–G5) with a soft
// sparkle tail — played when the player taps "Continue" to load a game.
function playContinueSfx() {
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 523.25, type: "triangle", start: 0, dur: 0.1, gain: 0.18 });     // C5
  sfxTone(ctx, { freq: 783.99, type: "triangle", start: 0.09, dur: 0.18, gain: 0.18 });  // G5
  sfxTone(ctx, { freq: 1046.5, type: "sine", start: 0.09, dur: 0.22, gain: 0.07 });      // C6 sparkle
}

// Monster goes free: a gentle descending two-note "aww" with a soft tail —
// kinder than a fail sound, marking a friendly farewell.
function playReleasedSfx() {
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 493.88, type: "triangle", start: 0, dur: 0.16, gain: 0.16 });      // B4
  sfxTone(ctx, { freq: 329.63, type: "triangle", start: 0.14, dur: 0.22, gain: 0.14 });    // E4
  sfxTone(ctx, { freq: 261.63, type: "sine", start: 0.3, dur: 0.3, gain: 0.08 });          // C4 tail
}

// Monster joins the ranch: a happy ascending "ta-da!" bounce (C–G–E–C)
// with a soft sparkle tail — friendlier than the reveal fanfare, marking
// the new monster settling into a pen.
function playAddToRanchSfx() {
  const ctx = sfx();
  if (!ctx) return;
  const notes = [523.25, 783.99, 659.25, 1046.5]; // C5 G5 E5 C6
  notes.forEach((freq, i) => {
    sfxTone(ctx, { freq, type: "triangle", start: i * 0.09, dur: 0.15, gain: 0.18 });
  });
  // Sparkly tail on the top note.
  sfxTone(ctx, { freq: 1568.0, type: "sine", start: 0.27, dur: 0.28, gain: 0.06 });
  sfxTone(ctx, { freq: 2093.0, type: "sine", start: 0.34, dur: 0.3, gain: 0.05 });
}

// Tutorial checkmark: a bright two-note "ding-ding!" that signals a step done.
function playHowtoCheckSfx() {
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 659.25, type: "triangle", start: 0, dur: 0.1, gain: 0.2 });
  sfxTone(ctx, { freq: 987.77, type: "triangle", start: 0.09, dur: 0.18, gain: 0.2 });
  sfxTone(ctx, { freq: 1318.5, type: "sine", start: 0.09, dur: 0.22, gain: 0.08 });
}

// Dice on a table (Tommy): a pair of dice tumbling across wood. Each "tick"
// is a tiny pitched click (a short high square blip over a low woody knock)
// with its own random pitch and jittered timing — like two dice hitting the
// table — clustered into fast tumbles that slow down, ending in the final
// clack of the dice settling. Duration matches the dice-shake phase
// (INITIATIVE_ROLL_MS / HITROLL_ROLL_MS = 600 ms) so the sound stops right
// as the dice land on their faces.
function playDiceRollSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // one tumbling tick: a bright click + the woody knock underneath
  const tick = (t, f, g) => {
    sfxTone(ctx, { freq: f * 2.7, type: "square", start: t, dur: 0.035, gain: g * 0.35 });
    sfxTone(ctx, { freq: f, type: "triangle", start: t, dur: 0.06, gain: g, glideTo: f * 0.5 });
  };
  let t = 0;
  // fast tumbling that gradually slows as the dice lose energy
  for (let i = 0; i < 7; i++) {
    tick(t, 900 + Math.random() * 500, 0.09 + Math.random() * 0.03);
    t += 0.045 + i * 0.016 + Math.random() * 0.02;
  }
  // the settle: a slightly heavier double clack as the dice come to rest
  tick(t, 750 + Math.random() * 250, 0.13);
  tick(t + 0.06, 600 + Math.random() * 200, 0.1);
}

// Epic BATTLE-START fanfare (Tommy): played the moment the player clicks
// "Start battle" — the encounter officially begins. A heroic rising call
// (D–F#–A–D) over a low sawtooth swell that builds under it, landing on a
// triumphant D-major chord with sparkling high shimmer on top.
function playBattleStartSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the rising heroic call: D4 F#4 A4 D5, triangle like the other fanfares
  const call = [293.66, 369.99, 440.0, 587.33];
  call.forEach((f, i) => {
    sfxTone(ctx, { freq: f, type: "triangle", start: i * 0.12, dur: i === 3 ? 0.34 : 0.14, gain: 0.2 });
  });
  // low swell building underneath — the tension rising into the hit
  sfxTone(ctx, { freq: 73.42, type: "sawtooth", start: 0, dur: 0.5, gain: 0.1, glideTo: 146.83 });
  // the landing: a triumphant D-major chord (D5 F#5 A5) + octave sparkle
  const t = 0.36;
  sfxTone(ctx, { freq: 587.33, type: "triangle", start: t, dur: 0.5, gain: 0.16 });
  sfxTone(ctx, { freq: 739.99, type: "triangle", start: t, dur: 0.5, gain: 0.13 });
  sfxTone(ctx, { freq: 880.0, type: "triangle", start: t, dur: 0.5, gain: 0.11 });
  sfxTone(ctx, { freq: 1174.66, type: "sine", start: t, dur: 0.55, gain: 0.07 });
  sfxTone(ctx, { freq: 1760.0, type: "sine", start: t + 0.06, dur: 0.45, gain: 0.05 });
}

// Initiative WON (Tommy): played the moment the initiative result lands and
// the PLAYER's monster goes first — a short bright victory flourish, an
// ascending C-major "ta-DAA!" with a sparkle tail on top.
function playInitiativeWinSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the rising "ta-DAA!": G4 → C5, the top note held longer
  sfxTone(ctx, { freq: 392.0, type: "triangle", start: 0, dur: 0.14, gain: 0.2 });
  sfxTone(ctx, { freq: 523.25, type: "triangle", start: 0.12, dur: 0.32, gain: 0.2 });
  // a triumphant E5 under the held note so it lands as a chord
  sfxTone(ctx, { freq: 659.25, type: "triangle", start: 0.12, dur: 0.32, gain: 0.13 });
  // sparkle tail on top — the win shines
  sfxTone(ctx, { freq: 1046.5, type: "sine", start: 0.12, dur: 0.3, gain: 0.07 });
  sfxTone(ctx, { freq: 1318.5, type: "sine", start: 0.2, dur: 0.34, gain: 0.05 });
}

// Initiative LOST (Tommy): played the moment the initiative result lands and
// the ENEMY goes first — a gentle descending "wah-wah-waaah" in minor, the
// classic defeat sigh. Softer than a fail buzz: it marks losing the jump,
// not a game over.
function playInitiativeLoseSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the sigh: three descending steps down to a long low hold (D–Bb–F)
  sfxTone(ctx, { freq: 293.66, type: "triangle", start: 0, dur: 0.16, gain: 0.18 });      // D4
  sfxTone(ctx, { freq: 233.08, type: "triangle", start: 0.15, dur: 0.16, gain: 0.18 });    // Bb4
  sfxTone(ctx, { freq: 174.61, type: "triangle", start: 0.3, dur: 0.42, gain: 0.16 });     // F4, held
  // a low minor-third shadow underneath the last note — the weight of it
  sfxTone(ctx, { freq: 138.59, type: "sine", start: 0.3, dur: 0.42, gain: 0.09 });         // C#4
}

// Hit-roll outcome WON (Tommy): played the instant a hit-roll result lands
// and it is GOOD for the player — the player's attack HITS, or the enemy's
// attack MISSES. A quick, light two-note "pip-DING!" chirp (E5 → B5, a
// perfect fifth up) — short and bright like a referee's signal, clearly NOT
// the initiative flourish (which is a longer rising ta-DAA!) and clearly not
// the attack sounds on the Continue click.
function playHitRollWinSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the chirp itself: two short triangle notes a fifth apart
  sfxTone(ctx, { freq: 659.25, type: "triangle", start: 0, dur: 0.09, gain: 0.18 });      // E5
  sfxTone(ctx, { freq: 987.77, type: "triangle", start: 0.09, dur: 0.16, gain: 0.18 });    // B5, held a touch
  // a tiny sine sparkle on top so it cuts through on phone speakers
  sfxTone(ctx, { freq: 1975.5, type: "sine", start: 0.09, dur: 0.14, gain: 0.05 });        // B6
}

// Hit-roll outcome LOST (Tommy): played the instant a hit-roll result lands
// and it is BAD for the player — the player's attack MISSES, or the enemy's
// attack HITS. A short flat "bwop": two blunt descending square notes
// (A4 → F4) that fall dead after the second — a muted little "aw nuts",
// deliberately unlike the initiative sigh (which is longer, gentler and in
// minor) and unlike the miss swoosh on the Continue click.
function playHitRollLoseSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the two blunt steps down
  sfxTone(ctx, { freq: 440.0, type: "square", start: 0, dur: 0.1, gain: 0.1 });            // A4
  sfxTone(ctx, { freq: 349.23, type: "square", start: 0.11, dur: 0.18, gain: 0.1 });       // F4
  // a low dull thud underneath the fall — the flatness of it
  sfxTone(ctx, { freq: 174.61, type: "sine", start: 0.11, dur: 0.2, gain: 0.08, glideTo: 130.81 }); // F3 → C3
}

// Epic DUNGEON-START fanfare (Tommy): played the moment the player clicks
// "⚔️ Start …" in the quest lobby — something grand is beginning. A bigger,
// slower call than the battle-start fanfare: a rising G–B–D–G flourish over a
// deep rumbling swell, landing on a full G-major chord with timpani-style
// thump underneath and high shimmer on top.
function playDungeonStartSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the rising call: G4 B4 D5 G5, each note a little longer than the last
  const call = [392.0, 493.88, 587.33, 783.99];
  call.forEach((f, i) => {
    sfxTone(ctx, { freq: f, type: "triangle", start: i * 0.16, dur: i === 3 ? 0.5 : 0.18, gain: 0.2 });
  });
  // deep rumbling swell building underneath — the ground opening up
  sfxTone(ctx, { freq: 49.0, type: "sawtooth", start: 0, dur: 0.7, gain: 0.12, glideTo: 98.0 });
  // timpani-style thump as the chord lands (deep sine drop)
  sfxTone(ctx, { freq: 98.0, type: "sine", start: 0.48, dur: 0.35, gain: 0.3, glideTo: 49.0 });
  // the landing: a full G-major chord (G5 B5 D6) holding long and proud
  const t = 0.48;
  sfxTone(ctx, { freq: 783.99, type: "triangle", start: t, dur: 0.7, gain: 0.16 });
  sfxTone(ctx, { freq: 987.77, type: "triangle", start: t, dur: 0.7, gain: 0.13 });
  sfxTone(ctx, { freq: 1174.66, type: "triangle", start: t, dur: 0.7, gain: 0.11 });
  // high shimmer on top so it feels vast and sparkling
  sfxTone(ctx, { freq: 1567.98, type: "sine", start: t, dur: 0.6, gain: 0.06 });
  sfxTone(ctx, { freq: 2349.32, type: "sine", start: t + 0.08, dur: 0.5, gain: 0.045 });
}

// Short "blip" preview used while dragging the volume slider, so you can
// hear the level as you change it. Throttled so a fast drag doesn't stack
// into noise; skipped entirely while muted.
let lastVolPreview = 0;
function playVolumePreviewSfx() {
  const now = Date.now();
  if (now - lastVolPreview < 90) return;
  lastVolPreview = now;
  const ctx = sfx();
  if (!ctx) return;
  sfxTone(ctx, { freq: 660, type: "triangle", start: 0, dur: 0.09, gain: 0.18 });
}

// Gacha loot-box reveal: a rising sparkle arpeggio + shimmer chord + pop.
function playEggRevealSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // pop as the shell bursts
  sfxTone(ctx, { freq: 300, type: "sine", start: 0, dur: 0.12, gain: 0.25, glideTo: 900 });
  // rising sparkle arpeggio (C E G C)
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    sfxTone(ctx, { freq: f, type: "triangle", start: 0.08 + i * 0.09, dur: 0.18, gain: 0.16 });
  });
  // final shimmer chord
  [1046.5, 1318.5, 1568.0].forEach((f) => {
    sfxTone(ctx, { freq: f, type: "sine", start: 0.45, dur: 0.5, gain: 0.07 });
  });
}

// Enemy reveal sting (Tommy): a short "pop & sparkle" that lands the moment
// the hidden enemy pops up in the stage intro (the .pop bounce-in) — a pop
// blip that glides up, a rising two-note chirp (C5→G5) and a quick high sine
// sparkle on top. Same synth family as the other stings; sfx() honours the
// mute/volume settings like every other sting.
function playEnemyRevealSfx() {
  const ctx = sfx();
  if (!ctx) return;
  // the pop as the enemy bounces in
  sfxTone(ctx, { freq: 300, type: "sine", start: 0, dur: 0.12, gain: 0.22, glideTo: 900 });
  // rising two-note "ta-dah"
  sfxTone(ctx, { freq: 523.25, type: "triangle", start: 0.06, dur: 0.12, gain: 0.18 });  // C5
  sfxTone(ctx, { freq: 783.99, type: "triangle", start: 0.16, dur: 0.16, gain: 0.18 });  // G5
  // quick sparkle tail
  sfxTone(ctx, { freq: 1046.5, type: "sine", start: 0.16, dur: 0.2, gain: 0.06 });       // C6
}

// opts.delay shifts the flash and particles (the chest sequence wants the
// burst a beat after the charge-up; eggs burst immediately).
// opts.noRays hides the spinning light rays (used for the starter eggs).
// opts.behind renders the effect under the opener instead of on top of it
// (used for the starter chest, so the chest pops on top of the light).
function playGachaBurst(eggEl, opts = {}) {
  const burstDelay = opts.delay || 0;
  // opts.fast shortens the flash/particle timings (used by the starter eggs,
  // where the reveal should land almost instantly after the tap).
  const speed = opts.fast ? 0.4 : 1;
  // Show the overlay, spawn confetti, then hide everything after the burst.
  const overlay = $("#gacha-overlay");
  const particles = $("#gacha-particles");
  particles.innerHTML = "";
  // Show first so the rects below are measured while the overlay is rendered.
  overlay.classList.toggle("behind", !!opts.behind);
  overlay.classList.toggle("no-rays", !!opts.noRays);
  overlay.classList.remove("hidden");
  // Center the effect on the egg/chest being opened (fall back to screen center).
  const oRect = overlay.getBoundingClientRect();
  let gx = "50%", gy = "45%";
  if (eggEl) {
    const eRect = eggEl.getBoundingClientRect();
    gx = `${eRect.left + eRect.width / 2 - oRect.left}px`;
    gy = `${eRect.top + eRect.height / 2 - oRect.top}px`;
  }
  overlay.style.setProperty("--gx", gx);
  overlay.style.setProperty("--gy", gy);
  // restart CSS animations
  const flash = $("#gacha-flash");
  overlay.classList.toggle("fast", !!opts.fast);
  flash.style.animation = "none";
  void flash.offsetWidth;
  if (burstDelay > 0) flash.style.animationDelay = `${burstDelay}s`;
  flash.style.animation = "";
  for (let i = 0; i < 26; i++) {
    const p = document.createElement("span");
    p.className = "gacha-particle";
    p.textContent = pick(["✨", "⭐", "🎉", "💫", "✦"]);
    const angle = rand(0, Math.PI * 2);
    const dist = rand(90, 320);
    p.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    p.style.setProperty("--rot", `${randInt(-180, 180)}deg`);
    p.style.color = pick(GACHA_COLORS);
    p.style.animationDelay = `${burstDelay + rand(0.5, 0.65) * speed}s`;
    p.style.fontSize = `${randInt(14, 26)}px`;
    particles.appendChild(p);
  }
}

async function openStarterEgg(idx) {
  const st = state.starter;
  if (!st || st.stage !== "eggs" || starterBusy) return;
  const egg = st.eggs[idx];
  if (!egg || egg.result) return;
  starterBusy = true;

  // 1) the egg shakes on screen… (kept short: the reveal should feel instant)
  const eggEl = document.querySelectorAll(".starter-egg")[idx];
  if (eggEl) {
    eggEl.classList.add("opening");
    eggEl.querySelector(".egg-emoji").textContent = "🥚";
  }
  playEggShakeSfx();
  await wait(220);

  // 2) …then the gacha burst covers it and flashes (no spinning rays).
  // Fast timings so the monster appears with almost no delay after the tap.
  playEggRevealSfx();
  playGachaBurst(eggEl, { noRays: true, fast: true });
  await wait(450);
  $("#gacha-overlay").classList.add("hidden");
  starterBusy = false;

  // 3) reveal the monster on screen, then show its stats in the bottom
  // panel (marked resolved so a reload can't lose the roll)
  egg.result = "revealed";
  save();
  selectStarter(idx);
}

// The player committed: this egg's monster becomes the starter and the
// other two return to the wild. The starter choice has no release option —
// committing means picking exactly one, and the others simply go home.
function chooseStarter(idx) {
  const st = state.starter;
  if (!st) return;
  const egg = st.eggs[idx];
  if (!egg || !egg.result) return; // only a revealed monster can be kept
  const monster = createMonster(egg.speciesId, { variance: egg.variance, fertility: egg.fertility });
  st.eggs[idx].result = "kept";
  state.monsters.push(monster);
  state.starter = null;
  hideStarterPanels();
  save();
  renderTopbar();
  playAddToRanchSfx();
  renderStarter();
  updateTabVisibility(); // the bottom tab bar returns once the starter is chosen
  showScreen("expedition");
  const species = specById(monster.speciesId);
  // Dev Loot (Tommy): the dev hook takes over right after the pick — skip
  // the celebration and open the looting roll screen (Training Slime for
  // Loot, Training Piñata for Loot 2).
  if (state.devLoot) {
    devEnterLoot();
    return;
  }
  // Dev Mutation Shop (Tommy): the dev hook takes over right after the pick —
  // skip the celebration, grant the 100 DNA and open the first Mutation Lab.
  if (state.devMutationShop) {
    devEnterMutationShop();
    return;
  }
  toast(`🏡 ${species.name} is your starter! The others returned to the wild.`);
  // The special moment (Tommy): the icon zooms in centre-screen and wiggles
  // with a golden glow for ~1s — the spotlight then hands over to the
  // celebration itself (showStarterCelebration), so the dark backdrop never
  // lifts and the Quest screen never peeks through between the beats.
  playStarterSpotlight(species);
  // Permadeath safety net: a permanent death can empty the roster (e.g. an
  // old save that kept a 0-HP monster). An empty roster with no starter
  // choice in progress would be a dead end — that's GAME OVER now; the
  // starter-choice branch re-rolls the chest instead.
  if (!state.monsters.length && !battle) {
    if (state.starter) startNewStarterChoice();
    else showGameOver();
  }
}

// (Re)start the starter choice: the chest is the only path out of an empty
// roster mid-choice, so the professor returns and a fresh set of eggs is
// rolled. (Only used while state.starter is still running — once the starter
// is kept, an empty roster is GAME OVER, see showGameOver().)
function startNewStarterChoice() {
  state.starter = { stage: "chest", eggs: [], chosen: null, taps: 0 };
  save();
  hideProfessor();
  showStarter();
  updateTabVisibility();
}


/* ---------------- Init ---------------- */

// Main-menu MUTATIONS rainbow (Tommy): the word is split into per-letter
// spans so each can bounce, but the rainbow must be ONE continuous gradient
// across the whole word. Each letter's background is sized to the full word
// width and shifted left by its own x-offset (CSS var --mt-x), so the
// gradient flows seamlessly M → S. Re-measured on resize and whenever the
// menu is shown (font-load can change widths).
function layoutMtRainbow() {
  const word = document.querySelector(".mt-rainbow");
  if (!word) return;
  const letters = word.querySelectorAll(".mt-ch");
  if (!letters.length) return;
  const wordLeft = word.getBoundingClientRect().left;
  const wordWidth = word.getBoundingClientRect().width;
  if (!wordWidth) return;
  word.style.setProperty("--mt-word-w", wordWidth + "px");
  for (const ch of letters) {
    const x = ch.getBoundingClientRect().left - wordLeft;
    ch.style.setProperty("--mt-x", x + "px");
  }
}

function init() {
  // Debug helper: open with ?fresh to clear all save slots
  if (new URLSearchParams(location.search).has("fresh")) {
    try { for (let i = 1; i <= SLOT_COUNT; i++) localStorage.removeItem(slotKey(i)); } catch (e) {}
  }

  // Main-menu rainbow gradient alignment (Tommy)
  layoutMtRainbow();
  window.addEventListener("resize", layoutMtRainbow);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutMtRainbow);

  // tabs
  for (const t of document.querySelectorAll(".tab")) {
    t.addEventListener("click", () => {
      // during the starter choice only Quest exists — ignore stale taps
      if (state.starter && t.dataset.screen !== "expedition") return;
      showScreen(t.dataset.screen);
    });
  }
  $("#btn-breed").addEventListener("click", doBreed);
  $("#btn-start-expedition").addEventListener("click", startExpedition);
  $("#btn-menu").addEventListener("click", () => { save(); showMenu(); });
  // Top-bar compendium button: opens the library popup without leaving the game
  $("#btn-compendium-in-game").addEventListener("click", openCompendiumPopup);
  $("#btn-compendium-modal-close").addEventListener("click", closeCompendiumPopup);
  $("#compendium-overlay").addEventListener("click", (e) => {
    if (e.target.id === "compendium-overlay") closeCompendiumPopup();
  });
  $("#btn-new-game").addEventListener("click", () => { playProfAppearSfx(); showMenuView("slots"); });
  // Dev mode (Tommy): submenu under the save slots; Quick Start jumps into
  // the starter choice with the three eggs already revealed.
  $("#btn-dev-mode").addEventListener("click", () => showMenuView("dev"));
  $("#btn-dev-back").addEventListener("click", () => showMenuView("slots"));
  $("#btn-dev-quick-start").addEventListener("click", devQuickStart);
  // Dev Mutation Shop (Tommy): three random starters, then straight into the
  // first Mutation Lab (after the Training Slime) with 100 DNA.
  $("#btn-dev-mutation-shop").addEventListener("click", devMutationShop);
  $("#btn-dev-loot").addEventListener("click", devLoot);
  // Dev Loot 2 (Tommy): three random starters, then straight into the
  // Training Piñata's looting roll screen (stage 2 of the tutorial dungeon).
  $("#btn-dev-loot-2").addEventListener("click", devLoot2);
  // Dev Training Dummy (Tommy): compendium-style species picker; clicking a
  // monster fights the Training Slime. Back returns to the dev menu.
  $("#btn-dev-training-dummy").addEventListener("click", devTrainingDummy);
  $("#btn-dev-training-back").addEventListener("click", () => {
    $("#screen-dev-training").classList.add("hidden");
    $("#screen-menu").classList.remove("hidden");
    showMenuView("dev");
  });
  $("#btn-compendium").addEventListener("click", () => showMenuView("compendium"));
  // Settings screen: volume slider + mute switch (persisted across sessions)
  $("#btn-settings").addEventListener("click", () => showMenuView("settings"));
  $("#btn-settings-back").addEventListener("click", () => showMenuView("main"));
  const volumeSlider = $("#volume-slider");
  volumeSlider.addEventListener("input", () => {
    sfxVolume = volumeSlider.value / 100;
    saveSoundSettings();
    syncSoundSettingsUi();
    // Audition the new level as you drag (no-op when muted).
    playVolumePreviewSfx();
  });
  $("#btn-mute").addEventListener("click", () => {
    sfxMuted = !sfxMuted;
    saveSoundSettings();
    syncSoundSettingsUi();
  });
  // Red X close button on the menu compendium
  $("#btn-compendium-close").addEventListener("click", () => showMenuView("main"));
  $("#btn-menu-back").addEventListener("click", () => showMenuView("main"));
  // Stage intro popup (Tommy): tapping either monster in the match-up
  // opens the battle stat popup (the shared #modal-overlay) — the same
  // affordance as the combat arena's combatants, keyboard activation
  // included. The ENEMY side is guarded until the reveal (.revealed is
  // added by showStageIntro when the enemy pops up — CSS also blocks its
  // pointer before then): tapping it mid-flash would spoil who is behind
  // it. The green "Start the Encounter!" button closes the intro and
  // opens the initiative popup.
  const introSide = (sel, who) => {
    const el = $(sel);
    const open = () => {
      if (who === "enemy" && !el.classList.contains("revealed")) return;
      showCombatantModal(who);
    };
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      open();
    });
  };
  introSide("#stage-intro-player", "player");
  introSide("#stage-intro-enemy", "enemy");
  $("#btn-stage-intro-go").addEventListener("click", onStartStageIntro);
  // Initiative popup (Tommy): the green "Roll for Initiative" button rolls
  // both monsters' 2d6; the result stays on screen until the green
  // "Start battle" button is clicked — only then does the battle begin.
  $("#btn-roll-initiative").addEventListener("click", onRollInitiative);
  $("#btn-start-battle").addEventListener("click", onStartBattle);
  // Victory popup (Tommy): the green "Begin Looting" button clears the
  // celebration popup and opens the looting phase (or continues when the
  // stage has no loot data).
  wireVictoryPopup();
  // Looting popup (Tommy): "Roll for Loot" rolls the 2d6 + Looting check;
  // the result stays on screen until the green "Continue" closes it and the
  // run proceeds to the next stage.
  $("#btn-roll-loot").addEventListener("click", onRollLoot);
  $("#btn-continue-loot").addEventListener("click", onContinueLoot);
  // Mutation Lab (Tommy): the DNA shop phase between battles. The continue
  // button ("Next Stage: <StageName> ▶") closes the lab and continues on a
  // single tap (Tommy — the old hold-to-confirm is gone); the Buy buttons
  // are wired per render in renderMutationShop(). The champion's icon above
  // the headline is tappable — it opens the same monster detail popup as the battle
  // stat popups (current stats, mutations included).
  const skipBtn = $("#btn-mutation-skip");
  if (skipBtn) skipBtn.addEventListener("click", onSkipMutations);
  $("#mutation-hero-emoji").addEventListener("click", () => showCombatantModal("player"));
  // Mutation tag reminder (Tommy): hovering or tapping/clicking a .mut-tag
  // pill in ANY popup shows what that mutation gave the monster. Delegated
  // once here — the popups rebuild their markup on every open.
  wireMutationTags();
  // Tapping outside the modal closes it.
  $("#modal-overlay").addEventListener("click", (e) => {
    if (e.target.id !== "modal-overlay") return;
    closeModal();
  });
  // Tapping outside the attack popup cancels the attack (Tommy) — the same
  // free bail-out as the red ✕. tryCancel() is wired per attack in
  // performHitRoll and guards itself: it refuses once the dice have been
  // committed (the ✕ is hidden then) and never cancels the ENEMY's attack,
  // so an outside tap can only back out of the player's own, still-unrolled
  // move. After "Roll for Attack" the ONLY way out is "Continue" (Tommy):
  // the dice are committed, the attack is happening, and no click — inside
  // or outside the window — can take it back.
  $("#hitroll-overlay").addEventListener("click", (e) => {
    if (e.target.id !== "hitroll-overlay") return;
    const hook = globalThis.__hitRollClick;
    if (hook && hook.cancel) hook.cancel();
  });
  // In battle, tapping either combatant (own monster or the enemy) shows its
  // stats. Both the tap and the keyboard activation are wired here once; the
  // arena markup is static so the listeners survive every re-render.
  for (const [sel, who] of [["#player-combatant", "player"], ["#enemy-combatant", "enemy"]]) {
    const el = $(sel);
    el.addEventListener("click", (e) => {
      // Tapping an interactive status badge (the poison ☠️ or web 🕸️ tag —
      // Tommy) must NOT also open the stat popup: wireMutationTags' delegated
      // document handler runs first (bubble phase) and stops propagation for
      // the badge, so this guard is a belt-and-braces duplicate.
      if (e.target.closest && e.target.closest(".poison-badge, .web-badge")) return;
      showCombatantModal(who);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      showCombatantModal(who);
    });
  }
  // HOW TO PLAY checkboxes (event delegation — steps are static markup)
  $("#howto-overlay").addEventListener("click", (e) => {
    const btn = e.target.closest(".howto-check");
    if (btn) onHowToCheck(btn);
  });
  // Ability rules popup (Tommy): clicking a move box opens its rules window
  // (event delegation — the boxes are rebuilt on every popup open). Covers
  // the battle stat popup's .pop-move-box boxes and the compendium/starter
  // detail card's .m-move-box Starting Ability box. Clicking anywhere
  // outside the rules box closes it.
  $("#modal").addEventListener("click", (e) => {
    // Pressing the Poison/Tangle rider word in a move box's meta line shows its
    // tip instead (Tommy) — the delegated tip handler runs first and stops
    // propagation; this guard is belt-and-braces.
    if (e.target.closest && e.target.closest(".mv-rider")) return;
    const box = e.target.closest("[data-move-id]");
    if (box) showMoveRulesPopup(box.dataset.moveId);
  });
  $("#move-rules-overlay").addEventListener("click", (e) => {
    if (e.target.id !== "move-rules-overlay") return; // inside the box: keep it open
    closeMoveRulesPopup();
  });
  // Professor's greeting: the green OK button dismisses her. On the opening
  // greeting it opens the How to Play tutorial; on the reward message (after
  // the last tutorial step) it reveals the Choose Your Starter screen.
  $("#btn-prof-intro-ok").addEventListener("click", () => {
    if (profIntroIsReward()) {
      hideProfessorIntro();
      showStarter();
      toast(`🎁 Choose your starter for Save ${currentSlot}`);
      return;
    }
    hideProfessorIntro();
    showHowToPlay();
  });
  // Starter celebration: the green Continue button simply closes the popup
  // and leaves the player on the Quest screen with their new starter.
  // The celebration's Continue closes the popup; the tutorial lobby glow
  // (Tommy) stays armed so the lobby pulses when the player arrives.
  $("#btn-starter-celebrate-continue").addEventListener("click", hideStarterCelebration);
  // Energy tutorial (dummy fight): the Continue button hides the popup — the
  // waiting turn sequence resumes inside showEnergyTutorial's own listener.
  $("#btn-energy-tutorial-continue").addEventListener("click", () => {
    const overlay = $("#energy-tutorial-overlay");
    if (overlay) overlay.classList.add("hidden");
  });

  showMenu();

  // game loop (paused while on the main menu)
  setInterval(() => {
    if (!gameActive) return;
    tick();
    renderTopbar();
    const current = document.querySelector(".tab.active")?.dataset.screen;
    if (current === "breed") renderBreed();
  }, 1000);
  renderTopbar();
}

document.addEventListener("DOMContentLoaded", init);