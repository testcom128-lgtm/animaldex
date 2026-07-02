"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AnimalRecord,
  getCurrentPlayerId,
  rarityXp,
} from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

function SharpnessBar({ value }: { value: number }) {
  return (
    <div className="mt-4 rounded-2xl bg-slate-900 p-4">
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-slate-300">선명도</span>
        <span className="text-yellow-400">{value}</span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-500"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function getCardClass(rarity: string, isShiny: boolean) {
  if (rarity === "전설") {
    return "overflow-hidden rounded-2xl border-2 border-yellow-400 bg-slate-900 text-left shadow-[0_0_20px_rgba(250,204,21,0.35)]";
  }

  if (isShiny) {
    return "overflow-hidden rounded-2xl border-2 border-fuchsia-400 bg-slate-900 text-left shadow-[0_0_18px_rgba(217,70,239,0.3)]";
  }

  return "overflow-hidden rounded-2xl bg-slate-900 text-left";
}

export default function DexPage() {
  const [records, setRecords] = useState<AnimalRecord[]>([]);
  const [selected, setSelected] = useState<AnimalRecord | null>(null);
  const [editNickname, setEditNickname] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return records;

    return records.filter((record) => {
      return (
        record.name.toLowerCase().includes(keyword) ||
        record.nickname.toLowerCase().includes(keyword) ||
        record.rarity.toLowerCase().includes(keyword)
      );
    });
  }, [records, search]);

  async function loadRecords() {
    const playerId = getCurrentPlayerId();

    if (!playerId) {
      setRecords([]);
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("animals")
      .select("*")
      .eq("player_id", playerId)
      .order("created_at", { ascending: false });

    if (!error) {
      setRecords((data ?? []) as AnimalRecord[]);
    }

    setIsLoading(false);
  }

  function openDetail(record: AnimalRecord) {
    setSelected(record);
    setEditNickname(record.nickname);
    setMessage("");
  }

  async function saveNickname() {
    if (!selected) return;

    const newNickname = editNickname.trim() || selected.name;

    const { error } = await supabase
      .from("animals")
      .update({ nickname: newNickname })
      .eq("id", selected.id);

    if (error) {
      setMessage(`수정 실패: ${error.message}`);
      return;
    }

    setMessage("별명 수정 완료!");
    await loadRecords();
    setSelected({ ...selected, nickname: newNickname });
  }

  async function setRepresentative() {
    if (!selected || !selected.player_id) return;

    await supabase
      .from("animals")
      .update({ is_representative: false })
      .eq("player_id", selected.player_id);

    const { error } = await supabase
      .from("animals")
      .update({ is_representative: true })
      .eq("id", selected.id);

    if (error) {
      setMessage(`대표 설정 실패: ${error.message}`);
      return;
    }

    setMessage("대표 동물로 설정했어!");
    await loadRecords();
    setSelected({ ...selected, is_representative: true });
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-sm text-slate-400">
          ← 메인으로
        </Link>

        <h1 className="mb-4 mt-4 text-3xl font-bold">도감</h1>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="동물명, 별명, 등급 검색"
          className="mb-4 w-full rounded-2xl bg-slate-800 p-4 outline-none"
        />

        {isLoading && <p className="text-slate-400">불러오는 중...</p>}

        {!isLoading && records.length === 0 && (
          <p className="text-slate-400">
            아직 등록된 동물이 없거나 로그인이 필요해.
          </p>
        )}

        {!isLoading && records.length > 0 && filteredRecords.length === 0 && (
          <p className="text-slate-400">검색 결과가 없어.</p>
        )}

        <div className="grid grid-cols-3 gap-3">
          {filteredRecords.map((record) => (
            <button
              key={record.id}
              onClick={() => openDetail(record)}
              className={getCardClass(record.rarity, record.is_shiny)}
            >
              <div className="relative aspect-square overflow-hidden">
                {record.rarity === "전설" && (
                  <div className="absolute right-2 top-2 z-10 rounded-full bg-yellow-400 px-2 py-1 text-xs font-bold text-black">
                    👑
                  </div>
                )}

                {record.is_shiny && record.rarity !== "전설" && (
                  <div className="absolute right-2 top-2 z-10 rounded-full bg-fuchsia-400 px-2 py-1 text-xs font-bold text-black">
                    ✨
                  </div>
                )}

                <img
                  src={record.image_url}
                  alt={record.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-2">
                <p className="truncate text-sm font-bold">
                  {record.is_shiny && "✨ "}
                  {record.nickname}
                </p>
                <p className="text-xs text-yellow-400">
                  {record.rarity === "전설" ? "👑 전설" : record.rarity}
                </p>
                <p className="text-xs text-slate-400">
                  선명도 {record.sharpness}
                </p>
              </div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-6">
            <div
              className={
                selected.rarity === "전설"
                  ? "mx-auto max-w-md rounded-3xl border-2 border-yellow-400 bg-slate-950 p-5 shadow-[0_0_30px_rgba(250,204,21,0.45)]"
                  : "mx-auto max-w-md rounded-3xl bg-slate-950 p-5"
              }
            >
              <button
                onClick={() => setSelected(null)}
                className="mb-4 text-sm text-slate-400"
              >
                닫기
              </button>

              <img
                src={selected.image_url}
                alt={selected.name}
                className="w-full rounded-2xl"
              />

              <h2 className="mt-4 text-3xl font-bold">
                {selected.rarity === "전설" && "👑 "}
                {selected.is_shiny && "✨ "}
                {selected.nickname}
              </h2>

              <p className="mt-1 text-slate-400">종: {selected.name}</p>

              <p
                className={
                  selected.rarity === "전설"
                    ? "font-bold text-yellow-400"
                    : "text-yellow-400"
                }
              >
                {selected.rarity === "전설" ? "👑 전설" : selected.rarity}
              </p>

              {selected.is_representative && (
                <p className="mt-2 rounded-xl bg-emerald-500 p-2 text-center font-bold text-slate-950">
                  대표 동물
                </p>
              )}

              <div className="mt-4 rounded-2xl bg-slate-900 p-4">
                <p>획득 XP: {selected.xp_value}</p>
                <p>종 기본 XP: {rarityXp[selected.rarity]}</p>
              </div>

              <SharpnessBar value={selected.sharpness} />

              <input
                value={editNickname}
                onChange={(e) => setEditNickname(e.target.value)}
                className="mt-4 w-full rounded-2xl bg-slate-800 p-4 outline-none"
              />

              <button
                onClick={saveNickname}
                className="mt-3 w-full rounded-2xl bg-yellow-400 p-4 font-bold text-slate-950"
              >
                별명 수정
              </button>

              <button
                onClick={setRepresentative}
                className="mt-3 w-full rounded-2xl bg-emerald-500 p-4 font-bold text-slate-950"
              >
                대표 동물로 설정
              </button>

              {message && (
                <p className="mt-4 rounded-2xl bg-slate-900 p-4 text-center">
                  {message}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}