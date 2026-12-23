import type { Metadata } from "next";
import {
  Gaegu,
  Gowun_Batang,
  Nanum_Pen_Script,
  Noto_Sans_KR,
  Song_Myung,
} from "next/font/google";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const gowunBatang = Gowun_Batang({
  variable: "--font-serif-kr",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const nanumPen = Nanum_Pen_Script({
  variable: "--font-pen-kr",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const gaegu = Gaegu({
  variable: "--font-gaegu-kr",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const songMyung = Song_Myung({
  variable: "--font-songmyung-kr",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "우리 회사 트리",
  description:
    "링크 하나로 회사 사람들이 함께 오브젝트와 텍스트를 직접 달아 꾸미는 공용 크리스마스 트리",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${notoSansKr.variable} ${gowunBatang.variable} ${nanumPen.variable} ${gaegu.variable} ${songMyung.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-clip">{children}</body>
    </html>
  );
}
