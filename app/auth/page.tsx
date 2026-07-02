"use client";

import Link from "next/link";
import { useState } from "react";
import { setCurrentPlayerId } from "@/lib/animaldex";
import { supabase } from "@/lib/supabase";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [userName, setUserName] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit() {
    const id = loginId.trim();
    const pw = password.trim();
    const name = userName.trim();

    if (!id || !pw) {
      setMessage("아이디와 비밀번호를 입력해줘.");
      return;
    }

    setMessage("처리 중...");

    if (mode === "signup") {
      if (!name) {
        setMessage("닉네임을 입력해줘.");
        return;
      }

      const { data: existingId } = await supabase
        .from("players")
        .select("id")
        .eq("login_id", id)
        .maybeSingle();

      if (existingId) {
        setMessage("이미 사용 중인 아이디야.");
        return;
      }

      const { data: existingName } = await supabase
        .from("players")
        .select("id")
        .eq("user_name", name)
        .maybeSingle();

      if (existingName) {
        setMessage("이미 사용 중인 닉네임이야.");
        return;
      }

      const { data, error } = await supabase
        .from("players")
        .insert({
          login_id: id,
          password: pw,
          user_name: name,
        })
        .select("*")
        .single();

      if (error) {
        setMessage(`회원가입 실패: ${error.message}`);
        return;
      }

      setCurrentPlayerId(data.id);
      location.href = "/";
      return;
    }

    const { data, error } = await supabase
      .from("players")
      .select("*")
      .eq("login_id", id)
      .eq("password", pw)
      .maybeSingle();

    if (error) {
      setMessage(`로그인 실패: ${error.message}`);
      return;
    }

    if (!data) {
      setMessage("아이디 또는 비밀번호가 틀렸어.");
      return;
    }

    setCurrentPlayerId(data.id);
    location.href = "/";
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-md">
        <Link href="/" className="text-sm text-slate-400">
          ← 메인으로
        </Link>

        <h1 className="mb-6 mt-4 text-3xl font-bold">
          {mode === "login" ? "로그인" : "회원가입"}
        </h1>

        {mode === "signup" && (
          <input
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="닉네임 예: 하온"
            className="mb-3 w-full rounded-2xl bg-slate-800 p-4 outline-none"
          />
        )}

        <input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          placeholder="아이디"
          className="mb-3 w-full rounded-2xl bg-slate-800 p-4 outline-none"
        />

        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="비밀번호"
          className="mb-3 w-full rounded-2xl bg-slate-800 p-4 outline-none"
        />

        <button
          onClick={handleSubmit}
          className="w-full rounded-2xl bg-emerald-500 p-4 font-bold text-slate-950"
        >
          {mode === "login" ? "로그인" : "회원가입"}
        </button>

        <button
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMessage("");
          }}
          className="mt-4 w-full rounded-2xl bg-slate-800 p-4"
        >
          {mode === "login" ? "회원가입으로 전환" : "로그인으로 전환"}
        </button>

        {message && (
          <p className="mt-4 rounded-2xl bg-slate-900 p-4 text-center">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}