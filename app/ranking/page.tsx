"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimalRecord, Player, calculateXp, getTier } from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

type RankingPlayer = {
  player: Player;
  xp: number;
  tier: string;
  speciesCount: number;
};

export default function RankingPage() {
  const [ranking, setRanking] = useState<RankingPlayer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRanking();
  }, []);

  async function loadRanking() {
    const { data: players } = await supabase
      .from("players")
      .select("*")
      .order("created_at", { ascending: true });

    const { data: animals } = await supabase
      .from("animals")
      .select("*");

    const playerList = (players ?? []) as Player[];
    const animalList = (animals ?? []) as AnimalRecord[];

    const result = playerList
      .map((player) => {
        const playerAnimals = animalList.filter(
          (animal) => animal.player_id === player.id
        );

        const xp = calculateXp(playerAnimals);
        const tier = getTier(xp);
        const speciesCount = new Set(
          playerAnimals.map((animal) => animal.name)
        ).size;

        return {
          player,
          xp,
          tier,
          speciesCount,
        };
      })
      .sort((a, b) => b.xp - a.xp);

    setRanking(result);
    setIsLoading(false);
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-sm text-slate-400">
          ← 메인으로
        </Link>

        <h1 className="mb-6 mt-4 text-3xl font-bold">랭킹</h1>

        {isLoading && <p className="text-slate-400">불러오는 중...</p>}

        {!isLoading && ranking.length === 0 && (
          <p className="text-slate-400">아직 플레이어가 없어.</p>
        )}

        <div className="grid gap-3">
          {ranking.map((item, index) => (
            <Link
              key={item.player.id}
              href={`/profile/${item.player.id}`}
              className="rounded-2xl bg-slate-900 p-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">{index + 1}위</p>
                  <h2 className="text-xl font-bold">{item.player.user_name}</h2>
                  <p className="text-sm text-slate-400">
                    발견한 종 {item.speciesCount}종
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-bold text-yellow-400">{item.tier}</p>
                  <p className="text-sm text-slate-300">{item.xp} XP</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}