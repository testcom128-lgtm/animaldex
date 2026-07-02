"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { AnimalRecord, Player, calculateXp, getTier } from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

export default function PlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = use(params);

  const [player, setPlayer] = useState<Player | null>(null);
  const [records, setRecords] = useState<AnimalRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [playerId]);

  async function loadProfile() {
    const { data: playerData } = await supabase
      .from("players")
      .select("*")
      .eq("id", playerId)
      .maybeSingle();

    const { data: animals } = await supabase
      .from("animals")
      .select("*")
      .eq("player_id", playerId)
      .order("created_at", { ascending: false });

    setPlayer(playerData as Player | null);
    setRecords((animals ?? []) as AnimalRecord[]);
    setIsLoading(false);
  }

  const xp = calculateXp(records);
  const tier = getTier(xp);

  const speciesCount = new Set(records.map((record) => record.name)).size;

  const legendaryCount = new Set(
    records
      .filter((record) => record.rarity === "전설")
      .map((record) => record.name)
  ).size;

  const shinyCount = new Set(
    records.filter((record) => record.is_shiny).map((record) => record.name)
  ).size;

  const representative = records.find((record) => record.is_representative);

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-md">
        <Link href="/ranking" className="text-sm text-slate-400">
          ← 랭킹으로
        </Link>

        {isLoading && <p className="mt-6 text-slate-400">불러오는 중...</p>}

        {!isLoading && !player && (
          <p className="mt-6 text-slate-400">플레이어를 찾을 수 없어.</p>
        )}

        {!isLoading && player && (
          <>
            <section className="mt-6 rounded-3xl bg-slate-900 p-5">
              <p className="text-sm text-slate-400">플레이어 프로필</p>
              <h1 className="mt-1 text-3xl font-bold">{player.user_name}</h1>
              <p className="mt-2 text-yellow-400">
                {tier} · {xp} XP
              </p>
            </section>

            <section className="mt-5 rounded-3xl bg-slate-900 p-5">
              <h2 className="text-xl font-bold">대표 동물</h2>

              {!representative && (
                <p className="mt-3 text-slate-400">
                  아직 대표 동물을 설정하지 않았어.
                </p>
              )}

              {representative && (
                <div className="mt-4">
                  <img
                    src={representative.image_url}
                    alt={representative.name}
                    className="w-full rounded-2xl"
                  />

                  <h3 className="mt-4 text-2xl font-bold">
                    {representative.is_shiny && "✨ "}
                    {representative.nickname}
                  </h3>

                  <p className="text-slate-400">종: {representative.name}</p>
                  <p className="text-yellow-400">
                    {representative.rarity} · {representative.grade}등급
                  </p>

                  <div className="mt-4 rounded-2xl bg-slate-800 p-4 text-sm">
                    <p>개체값: {representative.total_iv}</p>
                    <p>획득 XP: {representative.xp_value}</p>
                    <p>선명도: {representative.sharpness}</p>
                    <p>밝기: {representative.brightness}</p>
                    <p>구도: {representative.composition}</p>
                  </div>
                </div>
              )}
            </section>

            <section className="mt-5 rounded-3xl bg-slate-900 p-5">
              <h2 className="text-xl font-bold">기록</h2>

              <div className="mt-4 grid gap-2 text-slate-300">
                <p>발견한 종: {speciesCount}</p>
                <p>전설 보유: {legendaryCount}</p>
                <p>반짝이 보유: {shinyCount}</p>
                <p>총 촬영 기록: {records.length}</p>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}