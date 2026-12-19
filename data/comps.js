// 메타 덱 목록 — 세트 18 / 패치 18.7 기준
// 출처: mid.gg/tft/comps (2026-12-03 업데이트, 약 28만 게임 평균 등수 기준)
// detail=true  : 덱 상세 페이지에서 확인한 유닛/아이템/레벨 데이터
// detail=false : 목록에 보이는 핵심 유닛만 확인됨. 아이템은 캐리 유형에 따른 일반 추천(통계 아님)
// style: 'fast9' | 'fast8' | 'reroll'   rerollLevel: 리롤 덱이 머무는 레벨
// 패치가 바뀌면 이 파일의 tier/avg/유닛만 고치면 된다.
window.TFT_META = {
  patch: "18.7",
  source: "mid.gg (2026-12-03)",
  comps: [
    {
      id: "jugg-maokai-draven", name: "전쟁기계 마오카이 & 드레이븐", tier: "S", avg: 3.66, top4: 62,
      style: "fast9", detail: true,
      core: ["DA_Amumu18", "DA_18_Maokai", "DA_Draven18", "DA_18_Kennen", "DA_18_Ivern", "DA_Taric18", "DA_18_Ezreal"],
      flex: ["DA_18_Alistar", "DA_Sentinel18", "DA_18_ElderDragon", "DA_18_Hecarim"],
      carries: [
        { unit: "DA_Draven18", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_KrakensFury", "DA_Deathblade"] },
        { unit: "DA_18_Ezreal", role: "보조 캐리", items: ["DA_SpearOfShojin", "DA_LastWhisper", "DA_Deathblade"] },
        { unit: "DA_18_Maokai", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "4-2에 8레벨 롤다운으로 보드 안정화 → 5스테이지에 9레벨, 마오카이·드레이븐 확보. 아이템 의존도가 높음.",
    },
    {
      id: "vanguard-alune", name: "선봉대 알룬", tier: "S", avg: 3.91, top4: 60,
      style: "fast9", detail: true,
      core: ["DA_18_Diana", "DA_Sentinel18", "DA_18_Alune", "DA_18_Morgana", "DA_Taric18", "DA_Fiddlesticks18", "DA_18_Lillia"],
      flex: ["DA_18_Rakan", "DA_18_Ivern", "DA_18_Hecarim", "DA_Lux18_Base", "DA_18_Elise"],
      carries: [
        { unit: "DA_18_Alune", role: "AP 캐리", items: ["DA_JeweledGauntlet", "DA_SpearOfShojin", "DA_BlueBuff"] },
        { unit: "DA_18_Morgana", role: "임시 AP 캐리", items: ["DA_VoidStaff", "DA_Morellonomicon", "DA_HextechGunblade"] },
        { unit: "DA_Sentinel18", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_ProtectorsVow"] },
      ],
      tip: "모르가나에게 AP 아이템을 먼저 몰아주고 8레벨 운영, 9레벨에서 알룬으로 캐리 교체.",
    },
    {
      id: "elderwood-aphelios", name: "나무정령 아펠리오스", tier: "S", avg: 4.09, top4: 59,
      style: "reroll", rerollLevel: 7, detail: true,
      core: ["DA_18_Hecarim", "DA_18_Xayah", "DA_CrimsonRaptor18", "DA_Krug18", "DA_18_Alistar", "DA_Sentinel18", "DA_18_Zyra", "DA_18_Aphelios"],
      flex: ["DA_18_Azir"],
      carries: [
        { unit: "DA_18_Aphelios", role: "AD 캐리", items: ["DA_InfinityEdge", "DA_GuinsoosRageblade", "DA_LastWhisper"] },
        { unit: "DA_CrimsonRaptor18", role: "보조 캐리", items: ["DA_GuinsoosRageblade", "DA_HextechGunblade", "DA_TitansResolve"] },
        { unit: "DA_18_Hecarim", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_ProtectorsVow"] },
      ],
      tip: "7레벨에서 어미 부리·헤카림 3성을 노리고 슬로우 롤, 완성 후 8레벨에서 아펠리오스 2성.",
    },
    {
      id: "exec-zyra", name: "처형자 자이라", tier: "A", avg: 4.14, top4: 57,
      style: "reroll", rerollLevel: 6, detail: true,
      core: ["DA_18_Azir", "DA_Fiddlesticks18", "DA_18_Soraka", "DA_18_Rammus", "DA_18_Veigar", "DA_18_Zyra", "DA_18_Teemo"],
      flex: ["DA_18_Ezreal", "DA_18_Kennen"],
      carries: [
        { unit: "DA_18_Zyra", role: "AP 캐리", items: ["DA_SpearOfShojin", "DA_VoidStaff", "DA_Morellonomicon"] },
        { unit: "DA_18_Azir", role: "보조 캐리", items: ["DA_GuinsoosRageblade", "DA_HextechGunblade", "DA_RabadonsDeathcap"] },
        { unit: "DA_18_Rammus", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_Crownguard"] },
      ],
      tip: "아지르·티모·베이가 중심 리롤. 2성 완성 후 8레벨 올려 자이라·소라카 추가.",
    },
    {
      id: "riftbeast-brambleback", name: "협곡야수 덩굴정령", tier: "A", avg: 4.22, top4: 56,
      style: "reroll", rerollLevel: 7, detail: true,
      core: ["DA_Krug18", "DA_18_Sentry", "DA_Murkwolf18", "DA_Sentinel18", "DA_Brambleback18", "DA_Scuttlecrab18", "DA_CrimsonRaptor18", "DA_Cinderling18"],
      flex: ["DA_Gromp18_AP", "DA_18_ElderDragon"],
      carries: [
        { unit: "DA_Brambleback18", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_EdgeOfNight", "DA_Bloodthirster"] },
        { unit: "DA_18_Sentry", role: "보조 캐리", items: ["DA_BlueBuff", "DA_JeweledGauntlet", "DA_ArchangelsStaff"] },
        { unit: "DA_Krug18", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "가장 많이 쓰이는 덱(픽률 1위). 협곡야수 8 목표, 돌거북·어미 부리 3성 노리는 리롤.",
    },
    {
      id: "sprykin-morgana", name: "날렵이 모르가나", tier: "A", avg: 4.25, top4: 56,
      style: "reroll", rerollLevel: 6, detail: false,
      core: ["DA_18_Teemo", "DA_18_Veigar", "DA_18_Kobuko", "DA_18_Alistar", "DA_18_LeBlanc", "DA_18_Hecarim", "DA_18_Morgana", "DA_Sentinel18"],
      flex: [],
      carries: [
        { unit: "DA_18_Morgana", role: "AP 캐리", items: ["DA_VoidStaff", "DA_Morellonomicon", "DA_HextechGunblade"] },
        { unit: "DA_18_Teemo", role: "보조 캐리", items: ["DA_JeweledGauntlet", "DA_SpearOfShojin", "DA_BlueBuff"] },
        { unit: "DA_18_Kobuko", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "티모·베이가·코부코 저코스트 리롤 후 모르가나로 마무리.",
    },
    {
      id: "rapidfire-aphelios", name: "속사포 아펠리오스", tier: "A", avg: 4.29, top4: 55,
      style: "fast8", detail: false,
      core: ["DA_18_Aphelios", "DA_18_Diana", "DA_18_Varus", "DA_Amumu18", "DA_Sentinel18"],
      flex: [],
      carries: [
        { unit: "DA_18_Aphelios", role: "AD 캐리", items: ["DA_InfinityEdge", "DA_GuinsoosRageblade", "DA_LastWhisper"] },
        { unit: "DA_Amumu18", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SunfireCape"] },
      ],
      tip: "4-2 8레벨 롤다운으로 아펠리오스 2성.",
    },
    {
      id: "blossom-nidalee", name: "개화 니달리", tier: "B", avg: 4.31, top4: 54,
      style: "reroll", rerollLevel: 6, detail: false,
      core: ["DA_18_MasterYi_AD", "DA_18_Yorick", "DA_Vi18", "DA_Nidalee18_AP", "DA_Krug18", "DA_18_Sett", "DA_KogMaw18_AD"],
      flex: [],
      carries: [
        { unit: "DA_Nidalee18_AP", role: "AP 캐리", items: ["DA_JeweledGauntlet", "DA_HextechGunblade", "DA_Morellonomicon"] },
        { unit: "DA_18_MasterYi_AD", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_InfinityEdge", "DA_Bloodthirster"] },
        { unit: "DA_18_Sett", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "요릭·마스터 이 리롤 후 개화 시너지 확장.",
    },
    {
      id: "solar-kayle", name: "햇빛 케일", tier: "B", avg: 4.45, top4: 51,
      style: "reroll", rerollLevel: 6, detail: false,
      core: ["DA_18_Leona", "DA_18_Kayle", "DA_18_Sejuani", "DA_18_Diana"],
      flex: [],
      carries: [
        { unit: "DA_18_Kayle", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_KrakensFury", "DA_LastWhisper"] },
        { unit: "DA_18_Sejuani", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "6레벨에서 케일 3성 리롤.",
    },
    {
      id: "blossom-ahri-yorick", name: "개화 아리 & 요릭", tier: "B", avg: 4.45, top4: 51,
      style: "fast9", detail: false,
      core: ["DA_18_Yorick", "DA_18_Sett", "DA_18_Ahri", "DA_Karma18", "DA_18_MasterYi_AD", "DA_18_Yunara"],
      flex: [],
      carries: [
        { unit: "DA_18_Ahri", role: "AP 캐리", items: ["DA_JeweledGauntlet", "DA_SpearOfShojin", "DA_BlueBuff"] },
        { unit: "DA_18_Yorick", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "개화 시너지 유지하며 레벨업, 9레벨에서 5코스트 추가.",
    },
    {
      id: "jugg-sivir-caitlyn", name: "전쟁기계 시비르 & 케이틀린", tier: "B", avg: 4.47, top4: 51,
      style: "reroll", rerollLevel: 6, detail: false,
      core: ["DA_18_Caitlyn", "DA_Vi18", "DA_18_Sivir", "DA_Scuttlecrab18", "DA_18_Tristana", "DA_18_Sejuani", "DA_18_Rakan"],
      flex: [],
      carries: [
        { unit: "DA_18_Caitlyn", role: "AD 캐리", items: ["DA_InfinityEdge", "DA_GiantSlayer", "DA_LastWhisper"] },
        { unit: "DA_18_Sivir", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_InfinityEdge", "DA_LastWhisper"] },
        { unit: "DA_Vi18", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SteadfastHeart"] },
      ],
      tip: "케이틀린 3성 리롤 후 시비르로 마무리.",
    },
    {
      id: "jugg-sivir-rakan", name: "전쟁기계 시비르 & 라칸", tier: "B", avg: 4.49, top4: 50,
      style: "fast9", detail: false,
      core: ["DA_18_Rakan", "DA_Vi18", "DA_18_Sivir"],
      flex: [],
      carries: [
        { unit: "DA_18_Sivir", role: "AD 캐리", items: ["DA_GuinsoosRageblade", "DA_InfinityEdge", "DA_LastWhisper"] },
        { unit: "DA_18_Rakan", role: "탱커", items: ["DA_GargoyleStoneplate", "DA_WarmogsArmor", "DA_SpiritVisage"] },
      ],
      tip: "전쟁기계 프론트로 버티며 9레벨.",
    },
  ],
};
