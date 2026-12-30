import {
  Army,
  Attributes,
  BuildingType,
  Character,
  CoatOfArmsData,
  CouncilAssignment,
  CouncilSeat,
  County,
  Dynasty,
  Gender,
  LifestyleBranch,
  PortraitAppearance,
  Rank,
  TraitId,
} from '../types/game';
import { GEO_PROVINCES } from './geography';

export interface CharacterSeedInput {
  id: string;
  firstName: string;
  titlePrefix: string;
  dynastyId: string;
  gender: Gender;
  age: number;
  health?: number;
  rank: Rank;
  primaryTitle: string;
  liegeId: string | null;
  capitalCountyId: string | null;
  culture: string;
  faith: string;
  isHeadOfFaith?: boolean;
  traits: TraitId[];
  baseStats: Attributes;
  gold?: number;
  prestige?: number;
  piety?: number;
  dread?: number;
  stress?: number;
  spouseId?: string | null;
  fatherId?: string | null;
  motherId?: string | null;
  childIds?: string[];
  rivalIds?: string[];
  friendIds?: string[];
  opinionOverrides?: Record<string, number>;
  appearance: PortraitAppearance;
  isPregnant?: boolean;
  pregnantFatherId?: string | null;
  pregnancyMonths?: number;
  claims?: string[];
  lifestyleFocus?: LifestyleBranch;
  unlockedPerks?: string[];
}

export function makeChar(inp: CharacterSeedInput): Character {
  return {
    id: inp.id,
    firstName: inp.firstName,
    titlePrefix: inp.titlePrefix,
    dynastyId: inp.dynastyId,
    gender: inp.gender,
    age: inp.age,
    health: inp.health ?? 86,
    isAlive: true,
    rank: inp.rank,
    primaryTitle: inp.primaryTitle,
    liegeId: inp.liegeId,
    capitalCountyId: inp.capitalCountyId,
    culture: inp.culture,
    faith: inp.faith,
    ...(inp.isHeadOfFaith !== undefined ? { isHeadOfFaith: inp.isHeadOfFaith } : {}),
    traits: inp.traits,
    baseStats: inp.baseStats,
    gold: inp.gold ?? (inp.rank === 'Emperor' ? 450 : inp.rank === 'King' ? 280 : inp.rank === 'Duke' ? 160 : 85),
    prestige: inp.prestige ?? (inp.rank === 'Emperor' ? 480 : inp.rank === 'King' ? 320 : inp.rank === 'Duke' ? 185 : 95),
    piety: inp.piety ?? (inp.rank === 'Emperor' ? 220 : inp.rank === 'King' ? 150 : 90),
    dread: inp.dread ?? 12,
    stress: inp.stress ?? 10,
    spouseId: inp.spouseId ?? null,
    fatherId: inp.fatherId ?? null,
    motherId: inp.motherId ?? null,
    childIds: inp.childIds ?? [],
    rivalIds: inp.rivalIds ?? [],
    friendIds: inp.friendIds ?? [],
    opinionOverrides: inp.opinionOverrides ?? {},
    appearance: inp.appearance,
    isPregnant: inp.isPregnant,
    pregnantFatherId: inp.pregnantFatherId,
    pregnancyMonths: inp.pregnancyMonths,
    imprisonedById: null,
    claims: inp.claims ?? [],
    lifestyleFocus: inp.lifestyleFocus ?? 'martial',
    lifestyleXp: { diplomacy: 20, martial: 20, stewardship: 20, intrigue: 10, learning: 10 },
    unlockedPerks: inp.unlockedPerks ?? [],
    feastCooldown: 0,
    huntCooldown: 0,
    pilgrimageCooldown: 0,
  };
}

export function makeDynasty(
  id: string,
  name: string,
  motto: string,
  color: string,
  coatOfArms: CoatOfArmsData,
  splendor = 280,
  renown = 130,
  unlockedLegacies: Dynasty['unlockedLegacies'] = []
): Dynasty {
  return { id, name, motto, splendor, renown, color, coatOfArms, unlockedLegacies };
}

export interface CountyOverride {
  name?: string;
  holderId: string;
  culture: string;
  faith: string;
  development: number;
  control?: number;
  baseTax?: number;
  baseLevies?: number;
  fortLevel?: number;
  buildings?: { type: BuildingType; level: number }[];
}

function isMuslimSeedFaith(faith: string): boolean {
  return faith === 'Sunni Islam' || faith === 'Ismaili Shia';
}

function seedRankPrefix(rank: Rank, faith: string): string {
  if (isMuslimSeedFaith(faith)) {
    if (rank === 'Count') return 'Sheikh';
    if (rank === 'Duke') return 'Emir';
  }
  return rank;
}

function seedTierLabel(rank: Rank, faith: string): string {
  if (isMuslimSeedFaith(faith)) {
    if (rank === 'Count') return 'Sheikhdom';
    if (rank === 'Duke') return 'Emirate';
  }
  return rank === 'Duke' ? 'Duchy' : 'County';
}

const CULTURE_LORD_NAMES: Record<string, string[]> = {
  Irish: ['Cormac', 'Muirchertach', 'Domnall', 'Ruaidrí', 'Tadg', 'Brian', 'Cathal', 'Niall'],
  Gaelic: ['Dúnlang', 'Eógan', 'Fíachu', 'Cormac', 'Ailill', 'Brían', 'Conall', 'Fergus'],
  Scottish: ['Máel Coluim', 'Donnchad', 'Findláech', 'Giric', 'Dubh', 'Causantín', 'Gille Críst'],
  Pictish: ['Bridei', 'Nechtan', 'Gartnait', 'Drest', 'Ciniod', 'Alpin'],
  'Anglo-Saxon': ['Æthelred', 'Eadric', 'Godwin', 'Leofric', 'Wulfstan', 'Siward', 'Tostig', 'Osric'],
  Norman: ['Robert', 'Hugh', 'Roger', 'Richard', 'Geoffrey', 'Gilbert', 'Ralph', 'Odo'],
  French: ['Odo', 'Geoffrey', 'Raymond', 'Thibaut', 'Baldwin', 'Bernard', 'Louis', 'Simon'],
  Frankish: ['Clodio', 'Chilperic', 'Ragnachar', 'Chararic', 'Sigebert', 'Gundobad', 'Theuderic'],
  Occitan: ['Raymond', 'Guillem', 'Bertrand', 'Bernard', 'Pons', 'Arnaut'],
  German: ['Otto', 'Konrad', 'Friedrich', 'Werner', 'Dietrich', 'Burchard', 'Gerhard', 'Heinrich'],
  Czech: ['Boleslav', 'Jaromír', 'Spytihněv', 'Oldřich', 'Břetislav', 'Soběslav'],
  Polish: ['Mieszko', 'Kazimierz', 'Zbigniew', 'Władysław', 'Leszek', 'Sieciech'],
  Hungarian: ['Géza', 'Béla', 'László', 'István', 'Kálmán', 'Árpád'],
  Danish: ['Harald', 'Knut', 'Gorm', 'Torkil', 'Estrid', 'Ulf', 'Asbjørn'],
  Norwegian: ['Håkon', 'Magnus', 'Sigurd', 'Eirik', 'Torstein', 'Øystein'],
  Swedish: ['Inge', 'Anund', 'Halsten', 'Emund', 'Sverker', 'Stenkil'],
  'Norse-Geat': ['Hrothgar', 'Beorn', 'Starkad', 'Egil', 'Halfdan', 'Hygelac'],
  Russian: ['Sviatoslav', 'Vsevolod', 'Yaroslav', 'Rostislav', 'Mstislav', 'Oleg', 'Igor'],
  'Gothic-Slavic': ['Boz', 'Radagaisus', 'Ardagast', 'Dauritas', 'Idariz', 'Musokios'],
  Cuman: ['Tugorkan', 'Boniak', 'Kobyak', 'Konchak', 'Sokal', 'Aepa'],
  Hunnic: ['Bleda', 'Oktar', 'Ruga', 'Mundzuk', 'Oebarsius', 'Onegesius'],
  Greek: ['Alexios', 'Nikephoros', 'Ioannes', 'Michael', 'Theodoros', 'Manuel', 'Andronikos'],
  'Roman-Greek': ['Flavianus', 'Marcellus', 'Anthemius', 'Procopius', 'Theodosius', 'Eutropius'],
  Roman: ['Aurelius', 'Cassius', 'Maximus', 'Severus', 'Sextus', 'Lucius', 'Fabius'],
  'Romano-British': ['Ambrosius', 'Cerdic', 'Caradoc', 'Gereint', 'Owain', 'Urien'],
  'Romano-African': ['Pudentius', 'Gildo', 'Mascezel', 'Firmus', 'Victor', 'Donatus'],
  'Romano-Berber': ['Masuna', 'Masties', 'Garmul', 'Koceila', 'Kusayla'],
  Italian: ['Guglielmo', 'Matteo', 'Federico', 'Ugo', 'Ranieri', 'Guido', 'Bonifacio', 'Alberico'],
  Castilian: ['Rodrigo', 'Fernando', 'Alfonso', 'García', 'Sancho', 'Álvar', 'Ordoño'],
  Catalan: ['Ramon', 'Guifré', 'Berenguer', 'Arnau', 'Ermengol', 'Ponç'],
  Visigothic: ['Eurich', 'Alaric', 'Leovigild', 'Sigeric', 'Athaulf', 'Theodemir'],
  Ostrogothic: ['Walamir', 'Theodemir', 'Widimir', 'Tufa', 'Odoacer', 'Teia'],
  Vandalic: ['Godigisel', 'Gunderic', 'Thrasamund', 'Hilderic', 'Gelimer'],
  Suebic: ['Hermeric', 'Rechila', 'Maldras', 'Remismund', 'Framta'],
  Burgundian: ['Gundahar', 'Chilperic', 'Godomar', 'Godegisel', 'Sigismund'],
  Berber: ['Ziri', 'Bologhine', 'Al-Muizz', 'Yusuf', 'Abu Bakr', 'Tariq'],
  'Berber-Arab': ['Yahya', 'Hammama', 'Hammad', 'Mansur', 'Badis'],
  Arab: ['Salih', 'Tariq', 'Nasir', 'Hamid', 'Qasim', 'Zayd', 'Malik', 'Mansur', 'Jafar', 'Harith'],
  'Egyptian-Arab': ['Nasr', 'Jawhar', 'Badr', 'Salih', 'Tariq', 'Yaqub'],
  Persian: ['Ardashir', 'Bahram', 'Farrukh', 'Shahpur', 'Khosrow', 'Shahrbaraz', 'Rostam', 'Mardavij'],
  Armenian: ['Ashot', 'Smbat', 'Gagik', 'Bagrat', 'Vardan', 'Sahak'],
  Georgian: ['Davit', 'Giorgi', 'Archil', 'Vakhtang', 'Mirian', 'Stepanoz'],
};

function pickLordName(culture: string, seed: string): string {
  const pool = CULTURE_LORD_NAMES[culture] || CULTURE_LORD_NAMES.Roman;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return pool[(h >>> 0) % pool.length];
}

function makeSubVassal(
  id: string,
  county: County,
  rank: 'Duke' | 'Count',
  liege: Character
): Character {
  const faith = county.faith || liege.faith;
  const culture = county.culture || liege.culture;
  const prefix = seedRankPrefix(rank, faith);
  const tierLabel = seedTierLabel(rank, faith);
  const cleanDuchy = county.duchyName.replace(/^(Duchy|Emirate|Satrapy) of\s+/i, '');
  const primaryTitle =
    rank === 'Duke'
      ? `${tierLabel} of ${cleanDuchy}`
      : `${tierLabel} of ${county.name.split(' (')[0]}`;
  const given = pickLordName(culture, `${id}_${county.id}`);

  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const age = 24 + (h % 28);
  const baseStat = rank === 'Duke' ? 10 : 8;

  return makeChar({
    id,
    firstName: `${given} of ${county.name.split(' (')[0]}`,
    titlePrefix: prefix,
    dynastyId: liege.dynastyId,
    gender: 'male',
    age,
    rank,
    primaryTitle,
    liegeId: liege.id,
    capitalCountyId: county.id,
    culture,
    faith,
    traits: rank === 'Duke' ? ['brave', 'diligent'] : ['content', 'just'],
    baseStats: {
      diplomacy: baseStat + (h % 4),
      martial: baseStat + ((h >> 2) % 5),
      stewardship: baseStat + ((h >> 4) % 4),
      intrigue: baseStat - 1 + ((h >> 6) % 4),
      learning: baseStat - 1 + ((h >> 8) % 4),
      prowess: baseStat + 1 + ((h >> 10) % 4),
    },
    appearance: {
      ...liege.appearance,
      hairStyle: h % 2 === 0 ? 'short' : 'long',
      beardStyle: h % 3 === 0 ? 'full' : 'trimmed',
    },
  });
}

function enforceFeudalHierarchy(
  counties: Record<string, County>,
  characters: Record<string, Character>
): void {
  // Strip any accidental redundant title words from firstName (e.g., "King Gaiseric" -> "Gaiseric")
  for (const ch of Object.values(characters)) {
    const cleaned = ch.firstName.replace(/^(High King|King|Queen|Emperor|Empress|Duke|Duchess)\s+/i, '').trim();
    if (cleaned) ch.firstName = cleaned;
  }

  // Group counties by duchy
  const byDuchy: Record<string, County[]> = {};
  for (const c of Object.values(counties)) {
    (byDuchy[c.duchyId] ||= []).push(c);
  }

  // Collect every existing ruler's capital county so we never reassign a sovereign's seat
  const capitalOf = new Map<string, string>();
  for (const ch of Object.values(characters)) {
    if (ch.capitalCountyId && counties[ch.capitalCountyId]) {
      capitalOf.set(ch.id, ch.capitalCountyId);
    }
  }

  for (const [duchyId, dCounties] of Object.entries(byDuchy)) {
    if (dCounties.length < 2) continue;

    // Identify any existing Duke holding a county directly in this duchy
    let duchyDuke: Character | null =
      dCounties
        .map((c) => characters[c.holderId])
        .find((ch) => ch && ch.rank === 'Duke') || null;

    // Identify whether a King or Emperor's personal capital sits inside this duchy
    const capitalSovereign: Character | null =
      dCounties
        .map((c) => characters[c.holderId])
        .find(
          (ch) =>
            ch &&
            (ch.rank === 'King' || ch.rank === 'Emperor') &&
            capitalOf.get(ch.id) &&
            dCounties.some((dc) => dc.id === capitalOf.get(ch.id))
        ) || null;

    // Delegate non-capital counties held directly by Kings or Emperors OUTSIDE their own capital duchy
    for (const c of dCounties) {
      const holder = characters[c.holderId];
      if (!holder) continue;
      if (holder.rank !== 'King' && holder.rank !== 'Emperor') continue;
      if (capitalOf.get(holder.id) === c.id) continue;
      // Keep the sovereign's own capital duchy united under them (unless a Duke already exists there)
      if (capitalSovereign && capitalSovereign.id === holder.id && !duchyDuke) continue;

      // Only delegate when the sovereign already holds another seat
      const holderDirectCount = Object.values(counties).filter((x) => x.holderId === holder.id).length;
      if (holderDirectCount <= 1) continue;

      if (!duchyDuke) {
        const newDukeId = `char_vas_duke_${c.id}`;
        const newDuke = makeSubVassal(newDukeId, c, 'Duke', holder);
        characters[newDukeId] = newDuke;
        c.holderId = newDukeId;
        duchyDuke = newDuke;
      } else {
        const newCountId = `char_vas_cnt_${c.id}`;
        const newCount = makeSubVassal(newCountId, c, 'Count', duchyDuke);
        characters[newCountId] = newCount;
        c.holderId = newCountId;
      }
    }

    // If a Duke still directly holds >= 3 counties in this duchy with zero Counts, delegate excess to Counts
    if (duchyDuke) {
      const dukeDirectInDuchy = dCounties.filter((c) => c.holderId === duchyDuke!.id);
      if (dukeDirectInDuchy.length >= 3) {
        const dukeCap = capitalOf.get(duchyDuke.id);
        let kept = 0;
        for (const c of dukeDirectInDuchy) {
          if (c.id === dukeCap) {
            kept++;
            continue;
          }
          if (kept < 1) {
            kept++;
            continue;
          }
          const newCountId = `char_vas_cnt_${c.id}`;
          const newCount = makeSubVassal(newCountId, c, 'Count', duchyDuke);
          characters[newCountId] = newCount;
          c.holderId = newCountId;
        }
      }
    }

    // Ensure no Count holds more counties in this duchy than the duchy's Duke holder
    if (duchyDuke) {
      const dukeDirectCount = dCounties.filter((c) => c.holderId === duchyDuke!.id).length;
      const byCountHolder: Record<string, County[]> = {};
      for (const c of dCounties) {
        const h = characters[c.holderId];
        if (h && h.rank === 'Count') {
          (byCountHolder[h.id] ||= []).push(c);
        }
      }
      for (const [cid, heldList] of Object.entries(byCountHolder)) {
        if (heldList.length <= dukeDirectCount) continue;
        const cCap = capitalOf.get(cid);
        let kept = 0;
        for (const c of heldList) {
          if (c.id === cCap && kept < dukeDirectCount) {
            kept++;
            continue;
          }
          if (kept < dukeDirectCount) {
            kept++;
            continue;
          }
          const newCountId = `char_vas_cnt_${c.id}`;
          const newCount = makeSubVassal(newCountId, c, 'Count', duchyDuke);
          characters[newCountId] = newCount;
          c.holderId = newCountId;
        }
      }
    }

    // Safety guarantee: if somehow a duchy ended up with > 0 Counts and no Duke, promote one County holder or keep liege Duke
    const hasCount = dCounties.some((c) => characters[c.holderId]?.rank === 'Count');
    if (hasCount && !duchyDuke) {
      const firstCountCounty = dCounties.find((c) => characters[c.holderId]?.rank === 'Count');
      if (firstCountCounty) {
        const ch = characters[firstCountCounty.holderId];
        if (ch?.liegeId && characters[ch.liegeId]?.rank === 'Duke') {
          duchyDuke = characters[ch.liegeId];
        } else {
          ch.rank = 'Duke';
          ch.titlePrefix = seedRankPrefix('Duke', ch.faith);
          ch.primaryTitle = `${seedTierLabel('Duke', ch.faith)} of ${firstCountCounty.duchyName.replace(/^(Duchy|Emirate|Satrapy) of\s+/i, '')}`;
          duchyDuke = ch;
        }
      }
    }
    void duchyId;
  }
}

export function buildCountiesFromOverrides(
  overrides: Record<string, CountyOverride>,
  characters: Record<string, Character>
): Record<string, County> {
  const result: Record<string, County> = {};
  for (const geo of GEO_PROVINCES) {
    const directOv = overrides[geo.id];
    const parentOv = geo.parentSeedId ? overrides[geo.parentSeedId] : undefined;
    const ov = directOv || parentOv;
    const fallbackHolder = Object.keys(characters)[0];
    const holderId = ov?.holderId || fallbackHolder;
    const dev = directOv?.development ?? (parentOv ? Math.max(8, parentOv.development - 3) : 12);
    result[geo.id] = {
      id: geo.id,
      name: directOv?.name || geo.defaultName,
      duchyId: geo.duchyId,
      duchyName: geo.duchyName,
      deJureKingdomId: geo.deJureKingdomId,
      deJureKingdom: geo.deJureKingdom,
      deJureEmpireId: geo.deJureEmpireId,
      deJureEmpireName: geo.deJureEmpireName,
      holderId,
      terrain: geo.terrain,
      culture: ov?.culture || characters[holderId]?.culture || 'Roman',
      faith: ov?.faith || characters[holderId]?.faith || 'Nicene Christianity',
      development: dev,
      control: directOv?.control ?? ov?.control ?? 92,
      popularOpinion: 10,
      baseTax: directOv?.baseTax ?? Number((1.4 + dev * 0.14).toFixed(1)),
      baseLevies: directOv?.baseLevies ?? Math.round(440 + dev * 17),
      fortLevel: directOv?.fortLevel ?? (dev >= 24 ? 5 : dev >= 15 ? 4 : 3),
      buildings: directOv?.buildings ?? [{ type: 'castle_keep', level: dev >= 20 ? 2 : 1 }, { type: 'barracks', level: 1 }],
      constructing: null,
      lonLatPolygon: geo.lonLatPolygon,
      capitalLonLat: geo.capitalLonLat,
      neighbors: geo.neighbors,
      isCoastal: geo.isCoastal,
      occupiedByWarId: null,
      occupiedByRulerId: null,
    };
  }
  enforceFeudalHierarchy(result, characters);
  return result;
}

export function buildDynamicCouncilForPlayer(
  playerId: string,
  characters: Record<string, Character>,
  counties: Record<string, County>
): Record<CouncilSeat, CouncilAssignment> {
  const courtiers = Object.values(characters).filter(
    (c) => c.isAlive && c.id !== playerId && c.liegeId === playerId && c.age >= 16
  );
  const used = new Set<string>();
  const pickBest = (stat: keyof Attributes): string => {
    const sorted = courtiers
      .filter((c) => !used.has(c.id))
      .sort((a, b) => b.baseStats[stat] - a.baseStats[stat]);
    const chosen = sorted[0] || courtiers[0];
    if (chosen) {
      used.add(chosen.id);
      return chosen.id;
    }
    return playerId;
  };
  const foreignCounty = Object.values(counties).find((c) => c.holderId !== playerId);

  return {
    chancellor: { seat: 'chancellor', councilorId: pickBest('diplomacy'), taskId: 'domestic_affairs', progress: 0 },
    marshal: { seat: 'marshal', councilorId: pickBest('martial'), taskId: 'organize_army', progress: 0 },
    steward: { seat: 'steward', councilorId: pickBest('stewardship'), taskId: 'collect_taxes', progress: 0 },
    spymaster: { seat: 'spymaster', councilorId: pickBest('intrigue'), taskId: 'disrupt_schemes', progress: 0 },
    chaplain: {
      seat: 'chaplain',
      councilorId: pickBest('learning'),
      taskId: foreignCounty ? 'fabricate_claim' : 'religious_relations',
      targetCountyId: foreignCounty?.id,
      progress: 15,
    },
  };
}

export function buildPlayerArmyForRuler(
  player: Character,
  counties: Record<string, County>,
  commanderOverride?: string
): Record<string, Army> {
  const rankLevies =
    player.rank === 'Emperor' ? 2300 : player.rank === 'King' ? 1750 : player.rank === 'Duke' ? 1150 : 680;
  const maaFoot = player.rank === 'Emperor' ? 350 : player.rank === 'King' ? 280 : player.rank === 'Duke' ? 180 : 100;
  const maaCav = player.rank === 'Emperor' ? 250 : player.rank === 'King' ? 180 : player.rank === 'Duke' ? 120 : 60;
  const capId =
    player.capitalCountyId ||
    Object.values(counties).find((c) => c.holderId === player.id)?.id ||
    Object.keys(counties)[0];

  return {
    army_player: {
      id: 'army_player',
      ownerId: player.id,
      name: `${player.firstName}'s ${player.rank === 'Emperor' ? 'Imperial' : player.rank === 'King' ? 'Royal' : 'Banner'} Host`,
      countyId: capId,
      targetCountyId: null,
      marchProgress: 0,
      levies: rankLevies,
      maxLevies: rankLevies,
      menAtArms: [
        { id: 'maa_1', type: 'armored_footmen', name: 'Heavy Men-at-Arms', size: maaFoot, maxSize: maaFoot + 150, damage: 35, toughness: 31, siegePower: 1, monthlyUpkeep: 1.8 },
        { id: 'maa_2', type: 'light_horsemen', name: 'Household Cavalry', size: maaCav, maxSize: maaCav + 120, damage: 43, toughness: 25, siegePower: 0, monthlyUpkeep: 2.3 },
      ],
      commanderId: commanderOverride || player.id,
      supplies: 100,
      isRaised: false,
      siegeProgress: 0,
      siegingCountyId: null,
    },
  };
}
