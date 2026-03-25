"use client";

import { useState, useCallback } from "react";
import { DayPicker } from "react-day-picker";
import { ko } from "date-fns/locale";
import { format, isSameDay } from "date-fns";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getHolidayName, isHoliday } from "@/lib/holidays";
import { Sun, Moon, Star, Trash2, Pencil, Check, X, Plus } from "lucide-react";

type MemoColor = "red" | "blue" | "green" | "yellow";

type Memo = {
  id: string;
  date: string;
  content: string;
  color: MemoColor;
  important: boolean;
  createdAt: string;
};

const COLOR_OPTIONS: { value: MemoColor; label: string; bg: string; border: string; dot: string }[] = [
  { value: "red",    label: "빨강", bg: "bg-red-50 dark:bg-red-950/40",      border: "border-red-200 dark:border-red-800",     dot: "bg-red-400" },
  { value: "blue",   label: "파랑", bg: "bg-blue-50 dark:bg-blue-950/40",    border: "border-blue-200 dark:border-blue-800",   dot: "bg-blue-400" },
  { value: "green",  label: "초록", bg: "bg-green-50 dark:bg-green-950/40",  border: "border-green-200 dark:border-green-800", dot: "bg-green-400" },
  { value: "yellow", label: "노랑", bg: "bg-yellow-50 dark:bg-yellow-950/40",border: "border-yellow-200 dark:border-yellow-800",dot: "bg-yellow-400" },
];

const COLOR_TEXT: Record<MemoColor, string> = {
  red:    "text-red-600 dark:text-red-400",
  blue:   "text-blue-600 dark:text-blue-400",
  green:  "text-green-600 dark:text-green-400",
  yellow: "text-yellow-600 dark:text-yellow-400",
};

function ColorPicker({ value, onChange }: { value: MemoColor; onChange: (c: MemoColor) => void }) {
  return (
    <div className="flex gap-2 items-center">
      {COLOR_OPTIONS.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(c.value)}
          className={cn(
            "w-6 h-6 rounded-full transition-all duration-150 border-2",
            c.dot,
            value === c.value ? "border-foreground scale-125 shadow-md" : "border-transparent opacity-60 hover:opacity-100"
          )}
          title={c.label}
        />
      ))}
    </div>
  );
}

export default function CalendarMemo() {
  const { theme, setTheme } = useTheme();
  const [selected, setSelected] = useState<Date | undefined>(new Date());
  const [memos, setMemos] = useState<Record<string, Memo[]>>({});
  const [draft, setDraft] = useState("");
  const [draftColor, setDraftColor] = useState<MemoColor>("blue");
  const [draftImportant, setDraftImportant] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editColor, setEditColor] = useState<MemoColor>("blue");
  const [editImportant, setEditImportant] = useState(false);

  const dateKey = selected ? format(selected, "yyyy-MM-dd") : null;
  const dayMemos = dateKey ? (memos[dateKey] ?? []) : [];

  const getDayMemoCount = useCallback(
    (date: Date) => {
      const key = format(date, "yyyy-MM-dd");
      return memos[key]?.length ?? 0;
    },
    [memos]
  );

  const hasMemo = useCallback((date: Date) => getDayMemoCount(date) > 0, [getDayMemoCount]);
  const hasImportant = useCallback((date: Date) => {
    const key = format(date, "yyyy-MM-dd");
    return memos[key]?.some((m) => m.important) ?? false;
  }, [memos]);

  const addMemo = () => {
    if (!dateKey || !draft.trim()) return;
    const newMemo: Memo = {
      id: crypto.randomUUID(),
      date: dateKey,
      content: draft.trim(),
      color: draftColor,
      important: draftImportant,
      createdAt: new Date().toISOString(),
    };
    setMemos((prev) => ({ ...prev, [dateKey]: [...(prev[dateKey] ?? []), newMemo] }));
    setDraft("");
    setDraftImportant(false);
  };

  const deleteMemo = (id: string) => {
    if (!dateKey) return;
    setMemos((prev) => ({ ...prev, [dateKey]: prev[dateKey].filter((m) => m.id !== id) }));
  };

  const startEdit = (memo: Memo) => {
    setEditingId(memo.id);
    setEditContent(memo.content);
    setEditColor(memo.color);
    setEditImportant(memo.important);
  };

  const saveEdit = () => {
    if (!dateKey || !editingId) return;
    setMemos((prev) => ({
      ...prev,
      [dateKey]: prev[dateKey].map((m) =>
        m.id === editingId
          ? { ...m, content: editContent.trim(), color: editColor, important: editImportant }
          : m
      ),
    }));
    setEditingId(null);
  };

  const toggleImportant = (id: string) => {
    if (!dateKey) return;
    setMemos((prev) => ({
      ...prev,
      [dateKey]: prev[dateKey].map((m) =>
        m.id === id ? { ...m, important: !m.important } : m
      ),
    }));
  };

  // 날짜 셀 렌더링을 위한 custom DayButton
  const renderDay = (date: Date) => {
    const isSelected = selected ? isSameDay(date, selected) : false;
    const isToday = isSameDay(date, new Date());
    const dow = date.getDay(); // 0=일, 6=토
    const holiday = isHoliday(date);
    const holidayName = getHolidayName(date);
    const count = getDayMemoCount(date);
    const important = hasImportant(date);

    const isSun = dow === 0 || holiday;
    const isSat = dow === 6;

    return { isSelected, isToday, isSun, isSat, holiday, holidayName, count, important };
  };

  // 선택된 날짜의 요일 정보
  const selectedDow = selected?.getDay();
  const selectedHoliday = selected ? isHoliday(selected) : false;
  const selectedHolidayName = selected ? getHolidayName(selected) : null;
  const isSunOrHoliday = selectedDow === 0 || selectedHoliday;
  const isSat = selectedDow === 6;

  const sortedMemos = [...dayMemos].sort((a, b) => {
    if (a.important && !b.important) return -1;
    if (!a.important && b.important) return 1;
    return 0;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 transition-colors duration-300">
      {/* 헤더 */}
      <header className="sticky top-0 z-20 backdrop-blur-md bg-white/70 dark:bg-slate-900/80 border-b border-slate-200/60 dark:border-slate-700/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              📅 달력 메모
            </span>
          </div>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* ── 달력 영역 ── */}
        <section className="lg:w-[520px] xl:w-[560px] shrink-0">
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50 border border-slate-200/60 dark:border-slate-700/50 overflow-hidden">
            <DayPicker
              mode="single"
              selected={selected}
              onSelect={setSelected}
              locale={ko}
              showOutsideDays
              className="p-4 w-full"
              classNames={{
                root: "w-full",
                months: "w-full",
                month: "w-full",
                month_caption: "flex items-center justify-center h-10 relative mb-2",
                caption_label: "text-base font-bold text-slate-800 dark:text-slate-100",
                nav: "absolute inset-x-0 top-0 flex justify-between items-center h-10 px-1",
                button_previous:
                  "rounded-xl p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors",
                button_next:
                  "rounded-xl p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors",
                weekdays: "flex w-full mb-1",
                weekday:
                  "flex-1 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 py-1 select-none",
                week: "flex w-full mt-1",
                day: "flex-1 aspect-square p-0.5",
                today: "",
                selected: "",
                outside: "opacity-30",
                disabled: "opacity-20 cursor-not-allowed",
                hidden: "invisible",
              }}
              components={{
                DayButton: ({ day, modifiers, ...btnProps }) => {
                  const { isSelected, isToday, isSun, isSat, holidayName, count, important } =
                    renderDay(day.date);

                  return (
                    <button
                      {...btnProps}
                      className={cn(
                        "relative w-full h-full flex flex-col items-center justify-start pt-1 rounded-xl text-xs font-medium transition-all duration-150 select-none outline-none",
                        "hover:bg-slate-100 dark:hover:bg-slate-700",
                        isSelected &&
                          "bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-md shadow-indigo-200 dark:shadow-indigo-900",
                        isToday && !isSelected &&
                          "ring-2 ring-indigo-400 dark:ring-indigo-500",
                        !isSelected && isSun && "text-red-500 dark:text-red-400",
                        !isSelected && isSat && "text-blue-500 dark:text-blue-400",
                        !isSelected && !isSun && !isSat && "text-slate-700 dark:text-slate-200",
                        modifiers.outside && "opacity-30"
                      )}
                    >
                      <span className="leading-none">{day.date.getDate()}</span>
                      {holidayName && (
                        <span
                          className={cn(
                            "text-[8px] leading-tight truncate w-full text-center px-0.5 mt-0.5",
                            isSelected ? "text-red-200" : "text-red-400 dark:text-red-400"
                          )}
                        >
                          {holidayName.length > 4 ? holidayName.slice(0, 4) + "…" : holidayName}
                        </span>
                      )}
                      {/* 메모 도트 */}
                      {count > 0 && (
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                          {important && (
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full",
                                isSelected ? "bg-yellow-300" : "bg-yellow-400"
                              )}
                            />
                          )}
                          {!important && (
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full",
                                isSelected ? "bg-white/70" : "bg-indigo-400 dark:bg-indigo-500"
                              )}
                            />
                          )}
                        </div>
                      )}
                    </button>
                  );
                },
              }}
            />
          </div>

          {/* 범례 */}
          <div className="mt-3 flex flex-wrap gap-3 px-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" />중요 메모</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />일반 메모</span>
            <span className="text-red-500 dark:text-red-400">공휴일·일요일</span>
            <span className="text-blue-500 dark:text-blue-400">토요일</span>
          </div>
        </section>

        {/* ── 메모 영역 ── */}
        <section className="flex-1 min-w-0">
          {/* 날짜 헤더 */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50 border border-slate-200/60 dark:border-slate-700/50 overflow-hidden">
            <div
              className={cn(
                "px-5 py-4 border-b border-slate-100 dark:border-slate-700/60",
                "bg-gradient-to-r",
                isSunOrHoliday
                  ? "from-red-50/80 to-pink-50/60 dark:from-red-950/30 dark:to-pink-950/20"
                  : isSat
                  ? "from-blue-50/80 to-indigo-50/60 dark:from-blue-950/30 dark:to-indigo-950/20"
                  : "from-slate-50/80 to-slate-50/60 dark:from-slate-800/80 dark:to-slate-800/60"
              )}
            >
              <div className="flex items-center gap-3">
                <h2 className={cn(
                  "text-xl font-bold",
                  isSunOrHoliday ? "text-red-600 dark:text-red-400"
                  : isSat ? "text-blue-600 dark:text-blue-400"
                  : "text-slate-800 dark:text-slate-100"
                )}>
                  {selected
                    ? format(selected, "yyyy년 M월 d일 (eee)", { locale: ko })
                    : "날짜를 선택하세요"}
                </h2>
                {selectedHolidayName && (
                  <Badge className="bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400 border-red-200 dark:border-red-800 text-xs font-medium">
                    {selectedHolidayName}
                  </Badge>
                )}
                {dayMemos.length > 0 && (
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {dayMemos.length}개
                  </Badge>
                )}
              </div>
            </div>

            <div className="p-5 flex flex-col gap-4">
              {/* 메모 목록 */}
              {sortedMemos.length === 0 ? (
                <div className="py-10 text-center text-slate-400 dark:text-slate-500 text-sm">
                  이 날의 메모가 없습니다.
                  <br />
                  <span className="text-xs opacity-70">아래에서 메모를 추가해보세요.</span>
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {sortedMemos.map((memo) => {
                    const col = COLOR_OPTIONS.find((c) => c.value === memo.color)!;
                    return (
                      <li
                        key={memo.id}
                        className={cn(
                          "rounded-xl border px-4 py-3 flex flex-col gap-2 transition-all duration-150",
                          col.bg, col.border,
                          memo.important && "shadow-md"
                        )}
                      >
                        {editingId === memo.id ? (
                          <>
                            <Textarea
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="min-h-[80px] text-sm bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 rounded-lg"
                              autoFocus
                            />
                            <div className="flex items-center gap-3 flex-wrap">
                              <ColorPicker value={editColor} onChange={setEditColor} />
                              <button
                                type="button"
                                onClick={() => setEditImportant((v) => !v)}
                                className={cn(
                                  "flex items-center gap-1 text-xs px-2 py-1 rounded-lg border transition-colors",
                                  editImportant
                                    ? "bg-yellow-100 border-yellow-300 text-yellow-700 dark:bg-yellow-900/40 dark:border-yellow-700 dark:text-yellow-400"
                                    : "border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-yellow-300"
                                )}
                              >
                                <Star className="w-3 h-3" fill={editImportant ? "currentColor" : "none"} />
                                중요
                              </button>
                              <div className="ml-auto flex gap-2">
                                <Button size="sm" onClick={saveEdit} className="rounded-lg h-8 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1">
                                  <Check className="w-3 h-3" /> 저장
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="rounded-lg h-8 px-3 text-xs gap-1">
                                  <X className="w-3 h-3" /> 취소
                                </Button>
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-start gap-2">
                              {memo.important && (
                                <Star className="w-4 h-4 mt-0.5 shrink-0 text-yellow-400 fill-yellow-400" />
                              )}
                              <p className={cn("text-sm whitespace-pre-wrap flex-1 leading-relaxed", COLOR_TEXT[memo.color])}>
                                {memo.content}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {format(new Date(memo.createdAt), "HH:mm")}
                              </span>
                              {memo.important && (
                                <Badge className="text-[10px] px-1.5 py-0 h-4 bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800">
                                  중요
                                </Badge>
                              )}
                              <div className="ml-auto flex gap-1">
                                <button
                                  onClick={() => toggleImportant(memo.id)}
                                  className={cn(
                                    "p-1.5 rounded-lg text-xs transition-colors",
                                    memo.important
                                      ? "text-yellow-500 hover:bg-yellow-100 dark:hover:bg-yellow-900/30"
                                      : "text-slate-300 dark:text-slate-600 hover:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20"
                                  )}
                                  title={memo.important ? "중요 해제" : "중요 표시"}
                                >
                                  <Star className="w-3.5 h-3.5" fill={memo.important ? "currentColor" : "none"} />
                                </button>
                                <button
                                  onClick={() => startEdit(memo)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => deleteMemo(memo.id)}
                                  className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* 새 메모 입력 */}
              {selected && (
                <div className="border-t border-slate-100 dark:border-slate-700/60 pt-4 flex flex-col gap-3">
                  <Textarea
                    placeholder="메모를 입력하세요... (⌘+Enter로 추가)"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addMemo();
                    }}
                    className="min-h-[90px] text-sm resize-none rounded-xl bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 focus:border-indigo-300 dark:focus:border-indigo-600 transition-colors"
                  />
                  <div className="flex items-center gap-3 flex-wrap">
                    <ColorPicker value={draftColor} onChange={setDraftColor} />
                    <button
                      type="button"
                      onClick={() => setDraftImportant((v) => !v)}
                      className={cn(
                        "flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border transition-colors font-medium",
                        draftImportant
                          ? "bg-yellow-100 border-yellow-300 text-yellow-700 dark:bg-yellow-900/40 dark:border-yellow-700 dark:text-yellow-400"
                          : "border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-yellow-300 hover:text-yellow-600"
                      )}
                    >
                      <Star className="w-3 h-3" fill={draftImportant ? "currentColor" : "none"} />
                      중요
                    </button>
                    <Button
                      onClick={addMemo}
                      disabled={!draft.trim()}
                      className="ml-auto rounded-xl h-9 px-4 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white text-sm font-medium gap-1.5 shadow-md shadow-indigo-200 dark:shadow-indigo-900 disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                      추가
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
