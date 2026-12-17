import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import { StudyProvider } from "@/context/StudyContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "TOEIC 500 Studio — 20 Câu Chuyện & Paraphrase Chuẩn Đề Mới",
  description:
    "Nền tảng luyện 500+ từ vựng TOEIC qua 20 câu chuyện với phiên âm IPA US/UK, audio neural chuẩn đề thi, từ đồng nghĩa Paraphrase kèm từ loại và thuật toán SRS.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F8FAFC] font-sans text-zinc-900 antialiased">
        <StudyProvider>
          <div className="min-h-screen lg:flex">
            <Navbar />
            <main className="min-w-0 flex-1 pb-24 pt-14 lg:ml-[256px] lg:pb-16 lg:pt-0">
              <div className="mx-auto w-full max-w-[1140px] px-4 py-5 sm:px-8 sm:py-7 lg:px-12 lg:py-10">
                {children}
              </div>
            </main>
          </div>
        </StudyProvider>
      </body>
    </html>
  );
}
