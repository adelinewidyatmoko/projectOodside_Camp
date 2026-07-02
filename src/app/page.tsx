"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { ChevronRight, ChevronDown, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";

const BRAND = "#49392F";
const MUTED = "#9A8F82";
const BG = "#E8E3DA";

function InstagramIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

interface SubmitResult {
  success?: boolean;
  scanOrder?: number;
  error?: string;
  alreadyPlayed?: boolean;
}

export default function HomePage() {
  const [name, setName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [alreadyPlayed, setAlreadyPlayed] = useState(false);
  const [scanCount, setScanCount] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState<{ scanOrder?: number } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const section2Ref = useRef<HTMLDivElement>(null);

  const validatePhone = (p: string) => {
    const cleaned = p.replace(/\D/g, "");
    return cleaned.startsWith("0");
  };

  const scrollToNext = () => {
    section2Ref.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async () => {
    setError("");
    if (!validatePhone(phone)) {
      setError("Nomor WhatsApp harus diawali angka 0, bukan 62.");
      inputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: name,
          instragram_user: instagram,
          whatsapp_number: phone,
        }),
      });

      const data: SubmitResult = await res.json();

      if (!res.ok) {
        if (data.alreadyPlayed) {
          setAlreadyPlayed(true);
          return;
        }
        setError(data.error || "Terjadi kesalahan. Coba lagi.");
        return;
      }

      setSubmitted({ scanOrder: data.scanOrder });

      if (data.scanOrder) {
        setScanCount(data.scanOrder);
      }
    } catch {
      setError("Koneksi gagal. Periksa internet dan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <main
      className="relative min-h-[100dvh] w-full overflow-y-auto overflow-x-hidden snap-y snap-mandatory font-sans select-none scroll-smooth"
      style={{ color: BRAND }}
    >
      {/* Background */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{ backgroundColor: BG }}
      />

      {/* ==================================================== */}
      {/* SECTION 1: Brand & Rules */}
      {/* ==================================================== */}
      <section className="relative z-10 w-full min-h-[100dvh] snap-start flex flex-col items-center justify-center p-6">
        <div className="max-w-[420px] w-full flex flex-col items-center px-4 text-center">

          {/* Logo */}
          <div className="mb-3 transform hover:scale-105 transition-transform duration-300 drop-shadow-xl">
            <Image src="/images/logo.png" alt="Oodside Coffee" width={220} height={124} priority className="w-56 h-auto" />
          </div>

          {/* Slogans */}
          <div className="mb-6">
            <p className="text-lg leading-relaxed font-extrabold drop-shadow-sm" style={{ color: MUTED }}>
              Coffee & Cloudy <br />
              <span>Good Times</span>
            </p>
          </div>

          {/* Congratulations Counter */}
          {scanCount !== null && scanCount > 0 && (
            <div className="w-full bg-white/70 backdrop-blur-md border border-white/60 p-5 rounded-2xl mb-6 shadow-xl">
              <p className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: MUTED }}>🎉 Congratulations!</p>
              <p className="text-lg font-bold leading-tight" style={{ color: BRAND }}>
                Kamu adalah orang ke-
                <span className="text-xl font-extrabold mx-1" style={{ color: MUTED }}>
                  {scanCount.toLocaleString("id-ID")}
                </span>
                <br />yang sudah scan QR ini.
              </p>
            </div>
          )}

          {/* Rules Details list */}
          <div className="w-full bg-white/85 backdrop-blur-md text-slate-900 border border-white/60 rounded-2xl p-5 text-left shadow-2xl mb-8">
            <p className="font-extrabold text-xs uppercase tracking-widest mb-3 flex items-center gap-1.5" style={{ color: BRAND }}>
              <Sparkles size={14} className="text-amber-500 animate-pulse" />
              Syarat & Ketentuan:
            </p>
            <ol className="text-slate-800 text-xs font-semibold space-y-2.5 list-decimal pl-4">
              <li className="leading-relaxed">
                Follow Instagram <span className="font-bold" style={{ color: BRAND }}>@oodside.coffee</span>
              </li>
              <li className="leading-relaxed">
                Masukkan nama lengkap, username Instagram, dan nomor WhatsApp aktif Anda untuk mendaftar undian.
              </li>
              <li className="leading-relaxed">
                Pemenang resmi diumumkan 1 minggu sebelum Grand Opening di akun Instagram <span className="font-bold underline" style={{ color: BRAND }}>@oodside.coffee</span>.
              </li>
            </ol>
          </div>

          {/* Scroll down trigger */}
          <button
            onClick={scrollToNext}
            className="flex flex-col items-center justify-center gap-1.5 hover:opacity-80 transition-opacity focus:outline-none"
            style={{ color: BRAND }}
          >
            <span className="text-[10px] font-bold uppercase tracking-widest">
              Scroll ke bawah
            </span>
            <div className="animate-bounce p-1 bg-white/70 rounded-full border border-white/60">
              <ChevronDown size={18} className="text-amber-600" />
            </div>
          </button>

        </div>
      </section>

      {/* ==================================================== */}
      {/* SECTION 2: Registration Form & Confirmation */}
      {/* ==================================================== */}
      <section
        ref={section2Ref}
        className="relative z-10 w-full min-h-[100dvh] snap-start flex flex-col items-center justify-center p-6"
      >
        <div className="max-w-[420px] w-full flex flex-col items-center px-4">

          <h2 className="text-xl md:text-2xl font-extrabold text-center leading-snug mb-5 drop-shadow-sm" style={{ color: BRAND }}>
            {alreadyPlayed ? (
              <span>Oops! Kamu Sudah<br /><span style={{ color: "#614331" }}>Terdaftar</span></span>
            ) : submitted ? (
              <span>Kamu Sudah<br /><span style={{ color: MUTED }}>Terdaftar!</span></span>
            ) : (
              <span>Daftar Undian<br /><span className="font-medium text-lg block mt-1" style={{ color: BRAND }}>Voucher Kopi Gratis Setahun Menanti.</span></span>
            )}
          </h2>

          {/* Frosted Glass Container Card */}
          <div className="w-full bg-white/85 backdrop-blur-xl border border-white/60 rounded-[32px] p-6 sm:p-8 shadow-2xl relative overflow-hidden">

            {alreadyPlayed ? (
              <div className="flex flex-col items-center text-center gap-4 py-4">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-slate-100 border border-slate-200 shadow-inner">
                  <Image src="/images/ticket.png" alt="Ticket" width={28} height={28} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider" style={{ color: BRAND }}>Maksimal 1 Kali Pendaftaran</h3>
                  <p className="text-slate-700 text-xs mt-2.5 leading-relaxed font-medium">
                    Setiap nomor WhatsApp hanya memiliki 1 kesempatan untuk ikut serta dalam undian.
                  </p>
                  <p className="text-slate-600 text-[11px] mt-4 font-normal bg-slate-100 p-3 rounded-xl border border-slate-200 leading-relaxed">
                    Pantau terus Instagram <span className="font-bold" style={{ color: BRAND }}>@oodside.coffee</span>. Pemenang diundi secara transparan 1 minggu sebelum Grand Opening!
                  </p>
                </div>

                <a
                  href="https://instagram.com/oodside.coffee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 transform hover:scale-[1.02] transition-all shadow-md w-full justify-center"
                >
                  <InstagramIcon size={14} />
                  <span>Follow @oodside.coffee</span>
                </a>
              </div>
            ) : submitted ? (
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/40 mb-3">
                  <CheckCircle2 size={32} className="text-white" />
                </div>
                <h3 className="text-slate-900 text-base font-extrabold leading-relaxed">
                  Terima Kasih Sudah Mendaftar!
                </h3>
                <p className="text-slate-700 text-xs leading-relaxed mt-2 px-2 font-medium">
                  {submitted.scanOrder ? (
                    <>Data kamu berhasil disimpan dan kamu urutan peserta ke <span className="text-amber-600 font-extrabold text-sm">#{submitted.scanOrder}</span>.</>
                  ) : (
                    <>Data kamu berhasil disimpan.</>
                  )}
                </p>
                <p className="text-slate-600 text-[11px] leading-relaxed mt-3 italic bg-slate-100 p-3 rounded-lg border border-slate-200">
                  Pemenang Kopi Gratis Setahun akan diundi secara acak dari seluruh pendaftar 1 minggu sebelum Grand Opening. Pantau Instagram kami untuk pengumumannya!
                </p>

                <div className="w-full mt-5 pt-4 border-t border-slate-200">
                  <a
                    href="https://instagram.com/oodside.coffee"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 shadow-md hover:scale-[1.01] transition-transform"
                  >
                    <InstagramIcon size={14} />
                    <span>Follow @oodside.coffee</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Instagram follow call to action */}
                <a
                  href="https://instagram.com/oodside.coffee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f56040] shadow-md hover:scale-[1.01] transition-transform duration-200"
                >
                  <InstagramIcon size={15} />
                  <span>Follow @oodside.coffee</span>
                </a>

                <div className="flex flex-col gap-4">
                  {/* Name Input */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider ml-1" style={{ color: BRAND }}>
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#49392F] transition-all text-xs"
                      placeholder="Masukkan nama lengkap kamu"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (error) setError("");
                      }}
                      disabled={isLoading}
                      autoComplete="name"
                    />
                  </div>

                  {/* Instagram Username Input */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider ml-1" style={{ color: BRAND }}>
                      Username Instagram
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">@</span>
                      <input
                        type="text"
                        className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#49392F] transition-all text-xs"
                        placeholder="username"
                        value={instagram.startsWith("@") ? instagram.substring(1) : instagram}
                        onChange={(e) => {
                          setInstagram(e.target.value);
                          if (error) setError("");
                        }}
                        disabled={isLoading}
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  {/* WhatsApp Phone Input */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider ml-1" style={{ color: BRAND }}>
                      Nomor WhatsApp
                    </label>
                    <input
                      ref={inputRef}
                      type="tel"
                      inputMode="numeric"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#49392F] transition-all text-xs"
                      placeholder="Contoh: 081234567890"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (error) setError("");
                      }}
                      onKeyDown={handleKeyDown}
                      disabled={isLoading}
                      maxLength={16}
                      autoComplete="tel"
                    />
                    {error && (
                      <p className="text-rose-600 text-[11px] font-semibold flex items-center gap-1 mt-0.5">
                        <AlertCircle size={12} className="shrink-0" />
                        <span>{error}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  onClick={handleSubmit}
                  disabled={isLoading || !phone.trim() || !name.trim() || !instagram.trim()}
                  className={`w-full py-4 px-4 rounded-xl text-xs font-black tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 border-none shadow-lg mt-2 ${isLoading || !phone.trim() || !name.trim() || !instagram.trim()
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                    : "text-white hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    }`}
                  style={
                    isLoading || !phone.trim() || !name.trim() || !instagram.trim()
                      ? undefined
                      : { backgroundColor: BRAND }
                  }
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-400 border-r-transparent rounded-full animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <span>Daftar Sekarang</span>
                      <ChevronRight size={14} className="stroke-[3px]" />
                    </>
                  )}
                </button>
              </div>
            )}

          </div>

        </div>
      </section>
    </main>
  );
}
