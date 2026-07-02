export type Rarity = "커먼" | "레어" | "에픽" | "전설" | "미등록";

export type Player = {
  id: string;
  login_id: string;
  password: string;
  user_name: string;
  created_at: string;
};

export type AnimalRecord = {
  id: string;
  player_id: string | null;
  user_id: string | null;
  user_name: string;
  name: string;
  nickname: string;
  rarity: Rarity;
  image_url: string;
  is_shiny: boolean;
  created_at: string;
  sharpness: number;
  brightness: number;
  composition: number;
  subject_size: number;
  stability: number;
  total_iv: number;
  grade: string;
  xp_value: number;
  is_representative: boolean;
};

export const animalRarity: Record<string, Rarity> = {
  참새: "커먼",
  비둘기: "커먼",
  고양이: "커먼",
  까마귀: "레어",
  왜가리: "레어",
  직박구리: "레어",
  황조롱이: "에픽",
  올빼미: "에픽",
  물총새: "전설",
  후투티: "전설",
  유리딱새: "전설",
  수리부엉이: "전설",
};

export const rarityXp: Record<Rarity, number> = {
  커먼: 10,
  레어: 30,
  에픽: 100,
  전설: 500,
  미등록: 0,
};

export function calculateCaptureXp(
  rarity: Rarity,
  sharpness: number,
  isShiny: boolean
) {
  return rarityXp[rarity] + sharpness + (isShiny ? 100 : 0);
}

export function calculateXp(records: AnimalRecord[]) {
  const species = new Set<string>();
  const shinySpecies = new Set<string>();
  let xp = 0;

  for (const record of records) {
    if (!species.has(record.name)) {
      species.add(record.name);
      xp += rarityXp[record.rarity];
    }

    if (record.is_shiny && !shinySpecies.has(record.name)) {
      shinySpecies.add(record.name);
      xp += 100;
    }

    xp += Math.round(record.sharpness / 5);
  }

  return xp;
}

export function getTier(xp: number) {
  if (xp >= 3500) return "프로";
  if (xp >= 2000) return "마스터";
  if (xp >= 1200) return "플래티넘";
  if (xp >= 700) return "골드";
  if (xp >= 300) return "실버";
  if (xp >= 100) return "아이언";
  return "입문자";
}

export function getCurrentPlayerId() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("animaldex-player-id");
}

export function setCurrentPlayerId(playerId: string) {
  localStorage.setItem("animaldex-player-id", playerId);
}

export function logoutPlayer() {
  localStorage.removeItem("animaldex-player-id");
}