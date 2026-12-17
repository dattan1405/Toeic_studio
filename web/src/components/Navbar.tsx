"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Layers,
  Target,
  Search,
  LayoutDashboard,
  Flame,
  Cloud,
  HardDrive,
  LogOut,
  LogIn,
  KeyRound,
  X,
} from "lucide-react";
import { useStudy } from "@/context/StudyContext";
import { getAllVocabs } from "@/lib/dataset";

const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", short: "Tổng quan", icon: LayoutDashboard },
  { href: "/stories", label: "20 Câu chuyện", short: "Truyện", icon: BookOpen },
  { href: "/flashcards", label: "Flashcard SRS", short: "Thẻ SRS", icon: Layers },
  { href: "/practice", label: "Luyện đề TOEIC", short: "Luyện đề", icon: Target },
  { href: "/dictionary", label: "Từ điển & Sổ sai", short: "Từ điển", icon: Search },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const totalVocabs = getAllVocabs().length;
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    for (const item of NAV_ITEMS) {
      router.prefetch(item.href);
    }
  }, [router]);

  const currentPath = pendingHref ?? pathname;
  const {
    user,
    cloudEnabled,
    stats,
    studiedCount,
    dueVocabIds,
    signInWithUsername,
    signUpWithUsername,
    changePassword,
    signOut,
  } = useStudy();

  const [authOpen, setAuthOpen] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authMsgType, setAuthMsgType] = useState<"error" | "success">("error");
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwMsgType, setPwMsgType] = useState<"error" | "success">("error");
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const progressPct = Math.round((studiedCount / totalVocabs) * 100);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setAuthMsg(null);
    const err = isSignUp
      ? await signUpWithUsername(username, password, displayName)
      : await signInWithUsername(username, password);
    setSubmitting(false);
    if (err) {
      setAuthMsgType("error");
      setAuthMsg(err);
    } else if (isSignUp) {
      setAuthMsgType("success");
      setAuthMsg("Đăng ký thành công! Bạn đã có thể sử dụng ngay.");
      setIsSignUp(false);
      setPassword("");
    } else {
      setAuthOpen(false);
      setPassword("");
      setShowForgotHint(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsgType("error");
      setPwMsg("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsgType("error");
      setPwMsg("Mật khẩu nhập lại không khớp.");
      return;
    }
    setPwSubmitting(true);
    const err = await changePassword(newPassword);
    setPwSubmitting(false);
    if (err) {
      setPwMsgType("error");
      setPwMsg(err);
    } else {
      setPwMsgType("success");
      setPwMsg("Đổi mật khẩu thành công!");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  return (
    <>
      {/* Desktop Left Sidebar (256px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-zinc-200/80 bg-white lg:flex">
        {/* Brand */}
        <div className="flex h-[68px] items-center gap-3 border-b border-zinc-100 px-6">
          <Link
            href="/"
            prefetch={true}
            onClick={() => pathname !== "/" && setPendingHref("/")}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 font-display text-xs font-bold tracking-normal text-white">
              T5
            </div>
            <div>
              <div className="font-display text-[15px] font-bold leading-snug text-zinc-900">
                TOEIC 500
              </div>
              <div className="text-xs text-zinc-400">20 Câu chuyện</div>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-3.5 py-6">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? currentPath === "/" : currentPath.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== href) setPendingHref(href);
                }}
                className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] transition ${
                      active ? "text-blue-600" : "text-zinc-400 group-hover:text-zinc-700"
                    }`}
                  />
                  {label}
                </span>
                {href === "/flashcards" && dueVocabIds.length > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {dueVocabIds.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Progress & Account Panel */}
        <div className="space-y-3 border-t border-zinc-100 p-4">
          {/* Compact Progress */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-600">Tiến độ 509 từ</span>
              <span className="font-semibold text-zinc-950">{progressPct}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
              <span>{studiedCount}/{totalVocabs} đã học</span>
              <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                <Flame className="h-3 w-3 text-amber-500" />
                {stats.streakCount} ngày
              </span>
            </div>
          </div>

          {/* Account / Sync Status */}
          {cloudEnabled ? (
            user ? (
              <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-zinc-900">
                    {stats.displayName}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-emerald-600">
                    <Cloud className="h-3 w-3" /> Đã đồng bộ
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPwMsg(null);
                      setNewPassword("");
                      setConfirmPassword("");
                      setPwOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
                    title="Đổi mật khẩu"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
                    title="Đăng xuất"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                Đăng nhập đồng bộ nhóm
              </button>
            )
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
              <HardDrive className="h-3.5 w-3.5 text-zinc-400" />
              <span>Local Mode</span>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200/80 bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 font-display text-[11px] font-extrabold text-white">
            T5
          </div>
          <span className="font-display text-sm font-bold text-zinc-950">TOEIC 500</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-700">
            <Flame className="h-3 w-3 text-amber-500" />
            {stats.streakCount}
          </span>

          {cloudEnabled &&
            (user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPwMsg(null);
                    setNewPassword("");
                    setConfirmPassword("");
                    setPwOpen(true);
                  }}
                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600"
                  title="Đổi mật khẩu"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700"
                  title="Đăng xuất"
                >
                  <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="max-w-[72px] truncate">{stats.displayName}</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Đăng nhập
              </button>
            ))}
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-zinc-200/80 bg-white/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur lg:hidden">
        {NAV_ITEMS.map(({ href, short, icon: Icon }) => {
          const active = href === "/" ? currentPath === "/" : currentPath.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              onClick={() => {
                if (pathname !== href) setPendingHref(href);
              }}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-medium transition ${
                active ? "text-blue-600 font-semibold" : "text-zinc-500"
              }`}
            >
              <span className="relative">
                <Icon className="h-[18px] w-[18px]" />
                {href === "/flashcards" && dueVocabIds.length > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                    {dueVocabIds.length > 99 ? "99+" : dueVocabIds.length}
                  </span>
                )}
              </span>
              <span className="truncate">{short}</span>
            </Link>
          );
        })}
      </nav>

      {/* Auth Modal */}
      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-elevated">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  {isSignUp ? "Tạo tài khoản nhóm" : "Đăng nhập"}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Đồng bộ tiến độ SRS & Bảng thi đua nhóm học
                </p>
              </div>
              <button
                onClick={() => setAuthOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-3.5">
              {isSignUp && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Tên hiển thị
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Minh Anh"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Tên đăng nhập
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="VD: minhanh01"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                {isSignUp && (
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Viết liền không dấu, 3–32 ký tự (chữ, số, . _ -)
                  </p>
                )}
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-medium text-zinc-700">Mật khẩu</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => setShowForgotHint((v) => !v)}
                      className="text-[11px] font-medium text-blue-600 hover:text-blue-700"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
              {showForgotHint && !isSignUp && (
                <p className="rounded-lg border border-blue-200/80 bg-blue-50/70 p-2.5 text-xs leading-relaxed text-blue-800">
                  Tài khoản dùng tên đăng nhập không gắn email. Nếu quên mật khẩu, bạn hãy nhắn quản
                  trị viên nhóm đặt lại mật khẩu mới trên hệ thống nhé.
                </p>
              )}
              {authMsg && (
                <p
                  className={`rounded-lg border p-2.5 text-xs ${
                    authMsgType === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {authMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {submitting ? "Đang xử lý..." : isSignUp ? "Đăng ký tài khoản" : "Đăng nhập"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setAuthMsg(null);
                setShowForgotHint(false);
              }}
              className="mt-4 w-full text-center text-xs font-medium text-zinc-600 hover:text-zinc-950"
            >
              {isSignUp ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký ngay"}
            </button>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {pwOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-elevated">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-950">Đổi mật khẩu</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Cập nhật mật khẩu mới cho tài khoản {stats.displayName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPwOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
              {pwMsg && (
                <p
                  className={`rounded-lg border p-2.5 text-xs ${
                    pwMsgType === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  {pwMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={pwSubmitting}
                className="w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {pwSubmitting ? "Đang lưu..." : "Cập nhật mật khẩu"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
