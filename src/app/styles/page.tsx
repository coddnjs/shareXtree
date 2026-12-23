"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import {
  ORNAMENT_STYLE_OPTIONS,
  type OrnamentStyleId,
} from "@/lib/types";

const PREVIEW_ITEMS = [
  { src: "/images/ornaments/velvet-bow.png", left: "50%", top: "28%", size: 78 },
  { src: "/images/ornaments/bauble.png", left: "39%", top: "48%", size: 70 },
  { src: "/images/ornaments/house.png", left: "61%", top: "53%", size: 76 },
  { src: "/images/ornaments/bear.png", left: "40%", top: "71%", size: 72 },
  { src: "/images/ornaments/striped-bauble.png", left: "60%", top: "74%", size: 66 },
];

export default function StylesPreviewPage() {
  const router = useRouter();
  const [savingId, setSavingId] = useState<OrnamentStyleId | null>(null);
  const [appliedId, setAppliedId] = useState<OrnamentStyleId | null>(null);

  const applyStyle = async (id: OrnamentStyleId) => {
    setSavingId(id);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ornamentStyle: id }),
      });
      if (res.ok) {
        setAppliedId(id);
        setTimeout(() => router.push("/"), 400);
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#12161a] text-[#f4f1ea] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              오너먼트 스타일 시안 10종 크게 비교하기
            </h1>
            <p className="text-sm text-white/65 mt-1">
              실제 눈 숲 트리 위에 큰 사이즈로 올려 비교해 보고, 마음에 드는 시안을 누르면 즉시 트리에 반영돼요
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/12 hover:bg-white/20 transition-colors"
          >
            <ArrowLeft size={16} strokeWidth={1.6} />
            트리에 돌아가기
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ORNAMENT_STYLE_OPTIONS.map((opt) => {
            const isApplied = appliedId === opt.id;
            const isSaving = savingId === opt.id;
            return (
              <div
                key={opt.id}
                className="flex flex-col rounded-2xl overflow-hidden border border-white/14 bg-[#1a2026] shadow-xl"
              >
                {/* Large crisp preview on the real snowy watercolor tree */}
                <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#141e28]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/tree-snow-wide.jpg"
                    alt=""
                    className="w-full h-full object-cover scale-110"
                  />
                  {PREVIEW_ITEMS.map((item, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={idx}
                      src={item.src}
                      alt=""
                      className="absolute -translate-x-1/2 -translate-y-1/2 object-contain pointer-events-none"
                      style={{
                        left: item.left,
                        top: item.top,
                        width: item.size,
                        height: item.size,
                        filter: opt.filter,
                      }}
                    />
                  ))}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold bg-black/60 text-white backdrop-blur-sm border border-white/15">
                    {opt.label}
                  </span>
                </div>

                {/* Big closeup strip of 5 ornaments */}
                <div className="flex items-center justify-around px-4 py-3 border-b border-white/10 bg-[#151b21]">
                  {["velvet-bow", "bauble", "bear", "candle", "house"].map((name) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={name}
                      src={`/images/ornaments/${name}.png`}
                      alt=""
                      className="w-12 h-14 object-contain"
                      style={{ filter: opt.filter }}
                    />
                  ))}
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold">{opt.label}</h2>
                    <p className="text-xs text-white/65 mt-0.5 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => applyStyle(opt.id)}
                    className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isApplied
                        ? "bg-[#3f7a56] text-white"
                        : "bg-white text-[#181a1d] hover:bg-white/88"
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <Check size={14} strokeWidth={2.2} />
                        적용됨
                      </>
                    ) : isSaving ? (
                      "적용 중..."
                    ) : (
                      "이 시안 적용"
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
