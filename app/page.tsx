"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AnimalRecord,
  Player,
  calculateXp,
  getCurrentPlayerId,
  getTier,
  logoutPlayer,
} from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

type ServerMessage = {
  id: string;
  message: string;
  created_at: string;
};

export default function Home() {
  const [records, setRecords] = useState<AnimalRecord[]>([]);
  const [player, setPlayer] = useState<Player | null>(null);
  const [latestMessage, setLatestMessage] = useState<ServerMessage | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadLatestMessage();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  async function loadData() {
    const playerId = getCurrentPlayerId();

    if (playerId) {
      const { data: playerData } = await supabase
        .from("players")
        .select("*")
        .eq("id", playerId)
        .maybeSingle();

      if (playerData) {
        setPlayer(playerData as Player);

        const { data: animals } = await supabase
          .from("animals")
          .select("*")
          .eq("player_id", playerId)
          .order("created_at", { ascending: false });

        setRecords((animals ?? []) as AnimalRecord[]);
      } else {
        logoutPlayer();
      }
    }

    await loadLatestMessage();
    setIsLoading(false);
  }

  async function loadLatestMessage() {
    const { data: messages } = await supabase
      .from("server_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1);

    const latest = (messages?.[0] ?? null) as ServerMessage | null;

    setLatestMessage((current) => {
      if (!latest) return current;
      if (!current) return latest;
      if (current.id !== latest.id) return latest;
      return current;
    });
  }

  function handleLogout() {
    logoutPlayer();
    location.href = "/";
  }

  const xp = calculateXp(records);
  const tier = getTier(xp);
  const speciesCount = new Set(records.map((record) => record.name)).size;

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <section className="mx-auto max-w-md pt-10">
        <p className="text-sm text-slate-400">AnimalDex</p>
        <h1 className="mt-2 text-4xl font-bold">현실 동물 도감</h1>

        <div className="mt-8 rounded-2xl bg-slate-900 p-5">
          <p className="text-slate-400">프로필</p>

          {isLoading && <p className="mt-2 text-slate-400">불러오는 중...</p>}

          {!isLoading && !player && (
            <div>
              <h2 className="mt-1 text-2xl font-bold">게스트</h2>
              <p className="mt-1 text-slate-400">로그인이 필요해.</p>

              <Link
                href="/auth"
                className="mt-4 block rounded-2xl bg-emerald-500 p-4 text-center font-bold text-slate-950"
              >
                로그인 / 회원가입
              </Link>
            </div>
          )}

          {!isLoading && player && (
            <div>
              <h2 className="mt-1 text-2xl font-bold">🏅 {player.user_name}</h2>
              <p className="mt-1 text-yellow-400">
                {tier} · {xp} XP
              </p>
              <p className="mt-1 text-sm text-slate-400">
                발견한 종 {speciesCount}종
              </p>

              <button
                onClick={handleLogout}
                className="mt-4 w-full rounded-2xl bg-slate-800 p-3 text-sm text-slate-300"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>

        {latestMessage && (
          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-sm text-yellow-400">📢 서버 소식</p>
            <p className="mt-1 text-sm text-slate-200">
              {latestMessage.message}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {new Date(latestMessage.created_at).toLocaleString()}
            </p>
          </div>
        )}

        <div className="mt-8 grid gap-4">
          <Link
            href="/capture"
            className="rounded-2xl bg-emerald-500 p-5 text-center text-lg font-bold text-slate-950"
          >
            촬영하기
          </Link>

          <Link
            href="/dex"
            className="rounded-2xl bg-slate-800 p-5 text-center text-lg font-bold"
          >
            도감 보기
          </Link>

          <Link
            href="/ranking"
            className="rounded-2xl bg-slate-800 p-5 text-center text-lg font-bold"
          >
            랭킹
          </Link>
        </div>
      </section>
    </main>
  );
}