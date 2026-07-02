"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Player,
  animalRarity,
  calculateCaptureXp,
  getCurrentPlayerId,
} from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

export default function CapturePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [animalName, setAnimalName] = useState("");
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [legendaryMessage, setLegendaryMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setMessage(null);
    setLegendaryMessage(null);
  }

  async function getCurrentPlayer() {
    const playerId = getCurrentPlayerId();
    if (!playerId) return null;

    const { data } = await supabase
      .from("players")
      .select("*")
      .eq("id", playerId)
      .maybeSingle();

    return data as Player | null;
  }

  async function measureSharpness(file: File): Promise<number> {
    const imageUrl = URL.createObjectURL(file);

    return new Promise((resolve) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve(60);
          return;
        }

        const size = 300;
        canvas.width = size;
        canvas.height = size;

        ctx.drawImage(img, 0, 0, size, size);

        const imageData = ctx.getImageData(0, 0, size, size);
        const data = imageData.data;
        const gray: number[] = [];

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          gray.push(0.299 * r + 0.587 * g + 0.114 * b);
        }

        let sum = 0;
        let count = 0;

        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const center = gray[y * size + x] * 4;
            const top = gray[(y - 1) * size + x];
            const bottom = gray[(y + 1) * size + x];
            const left = gray[y * size + x - 1];
            const right = gray[y * size + x + 1];

            const laplacian = Math.abs(center - top - bottom - left - right);
            sum += laplacian;
            count++;
          }
        }

        const rawSharpness = sum / count;

        const normalized = Math.max(0, Math.min(1, rawSharpness / 28));

        const score = Math.max(
          1,
          Math.min(100, Math.round(Math.pow(normalized, 1.35) * 100))
        );

        URL.revokeObjectURL(imageUrl);
        resolve(score);
      };

      img.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        resolve(60);
      };

      img.src = imageUrl;
    });
  }

  async function handleRegister() {
    const player = await getCurrentPlayer();

    if (!player) {
      setMessage("로그인이 필요해!");
      return;
    }

    if (!file) {
      setMessage("사진을 먼저 선택해줘!");
      return;
    }

    const name = animalName.trim();

    if (!name) {
      setMessage("동물 이름을 입력해줘!");
      return;
    }

    setIsUploading(true);
    setMessage("사진 선명도 분석 중...");
    setLegendaryMessage(null);

    const rarity = animalRarity[name] ?? "미등록";
    const isShiny = Math.random() < 0.05;
    const sharpness = await measureSharpness(file);
    const xpValue = calculateCaptureXp(rarity, sharpness, isShiny);

    setMessage("등록 중...");

    const fileExt = file.name.split(".").pop();
    const filePath = `animals/${crypto.randomUUID()}.${fileExt}`;

    const uploadResult = await supabase.storage
      .from("animal-photos")
      .upload(filePath, file);

    if (uploadResult.error) {
      setMessage(`사진 업로드 실패: ${uploadResult.error.message}`);
      setIsUploading(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("animal-photos")
      .getPublicUrl(filePath);

    const insertResult = await supabase.from("animals").insert({
      player_id: player.id,
      user_name: player.user_name,
      name,
      nickname: nickname.trim() || name,
      rarity,
      image_url: publicUrlData.publicUrl,
      is_shiny: isShiny,

      sharpness,
      brightness: 0,
      composition: 0,
      subject_size: 0,
      stability: 0,
      total_iv: sharpness,
      grade: "",
      xp_value: xpValue,
      is_representative: false,
    });

    if (insertResult.error) {
      setMessage(`DB 저장 실패: ${insertResult.error.message}`);
      setIsUploading(false);
      return;
    }

    await supabase.from("server_messages").insert({
      message:
        rarity === "전설"
          ? `👑 ${player.user_name}님이 전설 동물 [${name}]을 발견했습니다!`
          : `${isShiny ? "✨ " : ""}${player.user_name}님이 ${rarity} 동물 [${name}]을 발견했습니다!`,
    });

    await supabase.from("first_discoveries").insert({
      animal_name: name,
      rarity,
      user_name: player.user_name,
    });

    if (rarity === "전설") {
      setLegendaryMessage(`👑 전설 포획 성공! ${name}을(를) 발견했어!`);
    }

    setMessage(
      `${isShiny ? "✨ 반짝이 " : ""}${name} 등록 완료! ${rarity} · 선명도 ${sharpness} · ${xpValue} XP`
    );

    setFile(null);
    setPreview(null);
    setAnimalName("");
    setNickname("");
    setIsUploading(false);
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      {legendaryMessage && (
        <div className="fixed inset-x-4 top-6 z-50 mx-auto max-w-md rounded-3xl border-2 border-yellow-400 bg-slate-950 p-5 text-center shadow-[0_0_30px_rgba(250,204,21,0.5)]">
          <p className="text-3xl">👑</p>
          <p className="mt-2 text-xl font-bold text-yellow-400">
            {legendaryMessage}
          </p>
          <button
            onClick={() => setLegendaryMessage(null)}
            className="mt-4 rounded-2xl bg-yellow-400 px-5 py-2 font-bold text-slate-950"
          >
            확인
          </button>
        </div>
      )}

      <div className="mx-auto max-w-md">
        <Link href="/" className="text-sm text-slate-400">
          ← 메인으로
        </Link>

        <h1 className="mb-6 mt-4 text-3xl font-bold">촬영하기</h1>

        <label className="block cursor-pointer rounded-2xl bg-emerald-500 p-5 text-center font-bold text-slate-950">
          사진 선택
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />
        </label>

        {preview && (
          <div className="mt-6">
            <img src={preview} alt="preview" className="rounded-2xl" />

            <input
              value={animalName}
              onChange={(e) => setAnimalName(e.target.value)}
              placeholder="동물 이름 예: 까마귀"
              className="mt-4 w-full rounded-2xl bg-slate-800 p-4 outline-none"
            />

            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="별명 예: 흑기사"
              className="mt-4 w-full rounded-2xl bg-slate-800 p-4 outline-none"
            />

            <button
              onClick={handleRegister}
              disabled={isUploading}
              className="mt-4 w-full rounded-2xl bg-yellow-400 p-4 font-bold text-slate-950 disabled:opacity-50"
            >
              {isUploading ? "등록 중..." : "도감 등록"}
            </button>
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-2xl bg-slate-900 p-5 text-center font-bold">
            {message}
          </div>
        )}
      </div>
    </main>
  );
}