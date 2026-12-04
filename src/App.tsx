
import { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTriangleExclamation,
  faMagnifyingGlass,
  faArrowUp,
  faArrowDown,
  faXmark,
  faChevronLeft,
  faChevronRight,
  faBell,
  faBellSlash,
  faThumbtack,
  faMoon,
  faSun,
} from "@fortawesome/free-solid-svg-icons";
import type { ChangeEvent } from "react";
import type { Todo, TodoCategory } from "./types";
import { initTodos } from "./initTodos";
import WelcomeMessage from "./WelcomeMessage";
import TodoList from "./TodoList";
import TodoItem from "./TodoItem";
import { v4 as uuid } from "uuid";
import { twMerge } from "tailwind-merge";
import dayjs from "dayjs";

const localStorageKey = "TodoApp";
const userNameStorageKey = "TodoApp_UserName";
const reminderStorageKey = "TodoApp_ReminderEnabled";
const notifiedStorageKey = "TodoApp_NotifiedKeys";
const darkModeStorageKey = "TodoApp_DarkMode";

// 1ページあたりの表示件数
const ITEMS_PER_PAGE = 5;

const CATEGORIES: TodoCategory[] = [
  "学校・仕事",
  "買い物",
  "プライベート",
  "その他",
];

type StoredTodo = {
  id: string;
  name: string;
  isDone: boolean;
  priority: number;
  deadline: string | null;
  category?: TodoCategory;
};

type FilterStatus = "all" | "active" | "completed";
type SortOrder = "created" | "deadline" | "priority";
type SortDirection = "asc" | "desc";

const isTodoOverdue = (todo: Todo): boolean => {
  if (todo.isDone || !todo.deadline) return false;
  return dayjs(todo.deadline).isBefore(dayjs());
};

const loadTodos = (): Todo[] => {
  const todoJsonStr = localStorage.getItem(localStorageKey);
  if (todoJsonStr === null) {
    return initTodos;
  }

  try {
    const storedTodos: StoredTodo[] = JSON.parse(todoJsonStr);
    return storedTodos.map((todo) => ({
      ...todo,
      deadline: todo.deadline === null ? null : new Date(todo.deadline),
      category: todo.category ?? "その他",
    }));
  } catch {
    return initTodos;
  }
};

const loadUserName = (): string => {
  return localStorage.getItem(userNameStorageKey) ?? "ゲスト";
};

const loadDarkMode = (): boolean => {
  const saved = localStorage.getItem(darkModeStorageKey);
  if (saved !== null) {
    return saved === "true";
  }
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
};

const getTodoNameError = (name: string): string => {
  const trimmedName = name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 32) {
    return "前後の空白を除いて、2文字以上、32文字以内で入力してください";
  }
  return "";
};

const App = () => {
  const [userName, setUserName] = useState<string>(loadUserName);
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(loadDarkMode);

  // リマインド通知
  const [isReminderEnabled, setIsReminderEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return false;
    }
    return (
      Notification.permission === "granted" &&
      localStorage.getItem(reminderStorageKey) === "true"
    );
  });

  const [reminderBanner, setReminderBanner] = useState<string | null>(null);

  // しつこいモード
  const [isPersistentReminder, setIsPersistentReminder] =
    useState<boolean>(false);

  const [newTodoName, setNewTodoName] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState(3);
  const [newTodoDeadline, setNewTodoDeadline] = useState<Date | null>(null);
  const [newTodoCategory, setNewTodoCategory] =
    useState<TodoCategory>("学校・仕事");

  const [isNameTouched, setIsNameTouched] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterCategory, setFilterCategory] = useState<TodoCategory | "all">(
    "all",
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>("created");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);

  const uncompletedCount = todos.filter((todo) => !todo.isDone).length;
  const completedCount = todos.length - uncompletedCount;
  const overdueCount = todos.filter(isTodoOverdue).length;

  // 期限切れ・24時間以内の未完了タスクの最上部表示
  const urgentTodos = todos
    .filter((todo) => {
      if (todo.isDone || !todo.deadline) return false;
      return dayjs(todo.deadline).diff(dayjs(), "hour", true) < 24;
    })
    .sort((a, b) => a.deadline!.getTime() - b.deadline!.getTime());

  const newTodoNameError = getTodoNameError(newTodoName);
  const isNewTodoNameInvalid = newTodoNameError !== "";
  const showNewTodoNameError = isNameTouched && isNewTodoNameInvalid;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    localStorage.setItem(darkModeStorageKey, String(isDarkMode));
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem(localStorageKey, JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem(userNameStorageKey, userName);
  }, [userName]);

  // 期限15分前・期限の自動チェック＆通知
  useEffect(() => {
    if (!isReminderEnabled) return;

    const checkReminders = () => {
      const now = Date.now();
      let notifiedKeys: string[];

      try {
        notifiedKeys = JSON.parse(
          localStorage.getItem(notifiedStorageKey) ?? "[]",
        );
      } catch {
        notifiedKeys = [];
      }

      const notifiedSet = new Set(notifiedKeys);
      let updated = false;

      todos.forEach((todo) => {
        if (todo.isDone || !todo.deadline) return;

        const deadlineMs = todo.deadline.getTime();
        const diffMinutes = (deadlineMs - now) / (1000 * 60);

        // 1. 期限15分前通知
        if (diffMinutes > 0 && diffMinutes <= 15) {
          const key = `${todo.id}_${deadlineMs}_soon`;

          if (!notifiedSet.has(key)) {
            const msg = `まもなく期限です（残り約${Math.ceil(diffMinutes)}分）: ${todo.name}`;

            if (
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("TaskTracker リマインダー", {
                body: msg,
              });
            }

            setReminderBanner(msg);
            notifiedSet.add(key);
            updated = true;
          }
        }

        // 2. 期限切れ通知・しつこいモード
        if (
          diffMinutes <= 0 &&
          (isPersistentReminder || diffMinutes >= -60)
        ) {
          const elapsedMinutes = Math.floor(-diffMinutes);

          const overdueKey = `${todo.id}_${deadlineMs}_overdue`;

          const key =
            isPersistentReminder && elapsedMinutes >= 1
              ? `${overdueKey}_${elapsedMinutes}`
              : overdueKey;

          if (!notifiedSet.has(key)) {
            const msg = isPersistentReminder
              ? `【重要】${todo.name}の期限を${elapsedMinutes}分過ぎています！`
              : `【重要】${todo.name}の期限が過ぎました！`;

            if (
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("TaskTracker 期限アラート", {
                body: msg,
              });
            }

            setReminderBanner(msg);
            notifiedSet.add(key);
            notifiedSet.add(overdueKey);
            updated = true;
          }
        }
      });

      if (updated) {
        localStorage.setItem(
          notifiedStorageKey,
          JSON.stringify(Array.from(notifiedSet).slice(-100)),
        );
      }
    };

    checkReminders();

    const timerId = window.setInterval(checkReminders, 15000);

    return () => window.clearInterval(timerId);
  }, [todos, isReminderEnabled, isPersistentReminder]);

  const toggleReminder = async () => {
    if (!("Notification" in window)) {
      alert("このブラウザはデスクトップ通知に対応していません。");
      return;
    }

    if (isReminderEnabled) {
      setIsReminderEnabled(false);
      localStorage.setItem(reminderStorageKey, "false");
      return;
    }

    let permission = Notification.permission;

    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission === "granted") {
      setIsReminderEnabled(true);
      localStorage.setItem(reminderStorageKey, "true");

      new Notification("TaskTracker", {
        body: "リマインド通知をONにしました。期限15分前と期限到達時にお知らせします。",
      });
    } else {
      alert(
        "ブラウザの通知がブロックされています。ブラウザの設定から通知を許可してください。",
      );
    }
  };

  const updateNewTodoName = (e: ChangeEvent<HTMLInputElement>) => {
    setNewTodoName(e.target.value);
    setIsNameTouched(true);
  };

  const updateNewTodoPriority = (e: ChangeEvent<HTMLInputElement>) => {
    setNewTodoPriority(Number(e.target.value));
  };

  const updateDeadline = (e: ChangeEvent<HTMLInputElement>) => {
    const dt = e.target.value;
    setNewTodoDeadline(dt === "" ? null : new Date(dt));
  };

  const updateIsDone = (id: string, value: boolean) => {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, isDone: value } : todo,
      ),
    );
  };

  const updateTodo = (
    id: string,
    updates: {
      name: string;
      priority: number;
      deadline: Date | null;
      category: TodoCategory;
    },
  ) => {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, ...updates } : todo,
      ),
    );
  };

  const addNewTodo = () => {
    if (isNewTodoNameInvalid) {
      setIsNameTouched(true);
      return;
    }

    const newTodo: Todo = {
      id: uuid(),
      name: newTodoName.trim(),
      isDone: false,
      priority: newTodoPriority,
      deadline: newTodoDeadline,
      category: newTodoCategory,
    };

    setTodos((currentTodos) => [...currentTodos, newTodo]);
    setNewTodoName("");
    setNewTodoPriority(3);
    setNewTodoDeadline(null);
    setIsNameTouched(false);
  };

  const removeCompletedTodos = () => {
    setTodos((currentTodos) => currentTodos.filter((todo) => !todo.isDone));
  };

  const removeOverdueTodos = () => {
    setTodos((currentTodos) =>
      currentTodos.filter((todo) => !isTodoOverdue(todo)),
    );
  };

  const remove = (id: string) => {
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
  };

  const handleSortOrderChange = (newOrder: SortOrder) => {
    setSortOrder(newOrder);
    setCurrentPage(1);

    if (newOrder === "priority") {
      setSortDirection("desc");
    } else {
      setSortDirection("asc");
    }
  };

  // 絞り込みと並び替え
  const filteredTodos = todos.filter((todo) => {
    if (filterStatus === "active" && todo.isDone) return false;
    if (filterStatus === "completed" && !todo.isDone) return false;

    if (filterCategory !== "all" && todo.category !== filterCategory) {
      return false;
    }

    if (
      searchQuery.trim() !== "" &&
      !todo.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) {
      return false;
    }

    return true;
  });

  const visibleTodos = (() => {
    if (sortOrder === "created") {
      return sortDirection === "asc"
        ? filteredTodos
        : [...filteredTodos].reverse();
    }

    const dir = sortDirection === "asc" ? 1 : -1;

    return [...filteredTodos].sort((a, b) => {
      if (sortOrder === "deadline") {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;

        return (a.deadline.getTime() - b.deadline.getTime()) * dir;
      }

      if (sortOrder === "priority") {
        return (a.priority - b.priority) * dir;
      }

      return 0;
    });
  })();

  const totalPages = Math.max(
    1,
    Math.ceil(visibleTodos.length / ITEMS_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;

  const paginatedTodos = visibleTodos.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // タスクの一括完了
  const uncompletedInPageCount = paginatedTodos.filter(
    (todo) => !todo.isDone,
  ).length;

  const completeCurrentPageTodos = () => {
    const targetIds = new Set(paginatedTodos.map((todo) => todo.id));

    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        targetIds.has(todo.id) ? { ...todo, isDone: true } : todo,
      ),
    );
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-10 text-slate-800 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">TaskTracker</h1>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {/* ダークモード切り替えボタン */}
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label={
                isDarkMode
                  ? "ライトモードに切り替え"
                  : "ダークモードに切り替え"
              }
              className={twMerge(
                "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition",
                isDarkMode
                  ? "border-amber-400/50 bg-slate-800 text-amber-300 hover:bg-slate-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
              )}
            >
              <FontAwesomeIcon
                icon={isDarkMode ? faSun : faMoon}
                className="mr-1"
              />
              {isDarkMode ? "ライト" : "ダーク"}
            </button>

            {/* リマインド通知ボタン */}
            <button
              type="button"
              onClick={toggleReminder}
              className={twMerge(
                "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition",
                isReminderEnabled
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/50 dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
              )}
            >
              <FontAwesomeIcon
                icon={isReminderEnabled ? faBell : faBellSlash}
                className="mr-1"
              />
              {isReminderEnabled ? "通知ON" : "通知OFF"}
            </button>

            {/* しつこいモード切り替えボタン */}
            <button
              type="button"
              onClick={() => setIsPersistentReminder((prev) => !prev)}
              disabled={!isReminderEnabled}
              aria-pressed={isPersistentReminder}
              className={twMerge(
                "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition",
                isPersistentReminder
                  ? "border-red-500 bg-red-500 text-white hover:bg-red-600"
                  : "border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
                "disabled:cursor-not-allowed disabled:opacity-50",
              )}
            >
              <FontAwesomeIcon icon={faBell} className="mr-1" />
              {isPersistentReminder
                ? "しつこいモードON"
                : "しつこいモードOFF"}
            </button>
          </div>
        </div>

        <div className="mb-4">
          <WelcomeMessage
            name={userName}
            uncompletedCount={uncompletedCount}
            onUpdateName={setUserName}
          />
        </div>

        {/* リマインド通知バナー */}
        {reminderBanner && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-2 rounded-md border border-amber-400 bg-amber-100 px-3 py-2 text-sm font-bold text-amber-900 shadow-sm dark:border-amber-500/60 dark:bg-amber-950/90 dark:text-amber-200"
          >
            <div className="flex items-center gap-2">
              <FontAwesomeIcon
                icon={faBell}
                className="text-amber-600 dark:text-amber-400"
              />
              <span>{reminderBanner}</span>
            </div>

            <button
              type="button"
              onClick={() => setReminderBanner(null)}
              aria-label="通知を閉じる"
              className="cursor-pointer rounded p-1 text-amber-700 hover:bg-amber-200 dark:text-amber-300 dark:hover:bg-amber-900"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
        )}

        {/* 期限切れ・24時間以内の最上部固定枠 */}
        {urgentTodos.length > 0 && (
          <section
            aria-label="期限切れ・期限間近のタスク"
            className="mb-4 space-y-2 rounded-lg border-2 border-red-300 bg-red-50/85 p-3 shadow-sm dark:border-red-500/50 dark:bg-red-950/50"
          >
            <div className="flex items-center justify-between text-xs font-bold text-red-700 dark:text-red-300">
              <span className="flex items-center gap-1.5">
                <FontAwesomeIcon icon={faThumbtack} />
                <span>期限切れ・24時間以内のタスク（要対応）</span>
              </span>

              <span className="rounded-full bg-red-600 px-2 py-0.5 text-white">
                {urgentTodos.length}件
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {urgentTodos.map((todo) => (
                <TodoItem
                  key={`urgent-${todo.id}`}
                  todo={todo}
                  updateIsDone={updateIsDone}
                  updateTodo={updateTodo}
                  remove={remove}
                />
              ))}
            </div>
          </section>
        )}

        {/* 検索・絞り込み・並び替えバー */}
        <div className="mb-4 space-y-2 rounded-md border border-slate-200 bg-slate-100/90 p-3 dark:border-slate-700 dark:bg-slate-800/90">
          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="タスク名で検索..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:placeholder-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* ステータス切り替えタブ */}
            <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 text-xs font-medium dark:border-slate-600 dark:bg-slate-700">
              {(
                [
                  { key: "all", label: `すべて (${todos.length})` },
                  { key: "active", label: `未完了 (${uncompletedCount})` },
                  { key: "completed", label: `完了済み (${completedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterStatus(tab.key);
                    setCurrentPage(1);
                  }}
                  className={twMerge(
                    "cursor-pointer rounded px-2.5 py-1 transition",
                    filterStatus === tab.key
                      ? "bg-indigo-500 text-white"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-600",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <select
                aria-label="カテゴリ絞り込み"
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value as TodoCategory | "all");
                  setCurrentPage(1);
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
              >
                <option value="all">全カテゴリ</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="並び替え基準"
                value={sortOrder}
                onChange={(e) =>
                  handleSortOrderChange(e.target.value as SortOrder)
                }
                className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
              >
                <option value="created">登録順</option>
                <option value="deadline">期限順</option>
                <option value="priority">優先度順</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setSortDirection((prev) =>
                    prev === "asc" ? "desc" : "asc"
                  );
                  setCurrentPage(1);
                }}
                aria-label={
                  sortDirection === "asc"
                    ? "現在昇順（クリックで降順に変更）"
                    : "現在降順（クリックで昇順に変更）"
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <FontAwesomeIcon
                  icon={sortDirection === "asc" ? faArrowUp : faArrowDown}
                />
                <span>{sortDirection === "asc" ? "昇順" : "降順"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* タスク一覧 */}
        <TodoList
          todos={paginatedTodos}
          totalCount={todos.length}
          updateIsDone={updateIsDone}
          updateTodo={updateTodo}
          remove={remove}
        />

        {totalPages > 1 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white/90 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/90">
            <span className="text-slate-600 dark:text-slate-300">
              全 <strong>{visibleTodos.length}</strong> 件中{" "}
              <strong>{startIndex + 1}</strong>〜
              <strong>
                {Math.min(startIndex + ITEMS_PER_PAGE, visibleTodos.length)}
              </strong>{" "}
              件を表示
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.max(1, safeCurrentPage - 1))
                }
                disabled={safeCurrentPage <= 1}
                className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="mr-1" />
                前へ
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={twMerge(
                      "cursor-pointer rounded border px-2.5 py-1 font-bold",
                      page === safeCurrentPage
                        ? "border-indigo-500 bg-indigo-500 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600",
                    )}
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) =>
                    Math.min(totalPages, safeCurrentPage + 1),
                  )
                }
                disabled={safeCurrentPage >= totalPages}
                className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                次へ
                <FontAwesomeIcon icon={faChevronRight} className="ml-1" />
              </button>
            </div>
          </div>
        )}

        {/* 一括操作ボタン */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={completeCurrentPageTodos}
            disabled={uncompletedInPageCount === 0}
            className={twMerge(
              "cursor-pointer rounded-md px-3 py-1 font-medium",
              "bg-emerald-600 text-white hover:bg-emerald-700",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-600",
            )}
          >
            表示中のタスクを完了 ({uncompletedInPageCount})
          </button>

          <button
            type="button"
            onClick={removeCompletedTodos}
            disabled={completedCount === 0}
            className={twMerge(
              "cursor-pointer rounded-md px-3 py-1 font-medium",
              "bg-rose-500 text-white hover:bg-rose-600",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-rose-500",
            )}
          >
            完了済みのタスクを削除 ({completedCount})
          </button>

          <button
            type="button"
            onClick={removeOverdueTodos}
            disabled={overdueCount === 0}
            className={twMerge(
              "cursor-pointer rounded-md px-3 py-1 font-medium",
              "bg-amber-600 text-white hover:bg-amber-700",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-amber-600",
            )}
          >
            期限切れのタスクを削除 ({overdueCount})
          </button>
        </div>

        {/* 新規タスク追加フォーム */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNewTodo();
          }}
          aria-labelledby="newTodoHeading"
          className="mt-4 space-y-3 rounded-md border border-slate-300 bg-white p-4 drop-shadow dark:border-slate-700 dark:bg-slate-800"
        >
          <h2 id="newTodoHeading" className="text-lg font-bold">
            新しいタスクの追加
          </h2>

          <div>
            <div className="flex items-center space-x-2">
              <label className="shrink-0 font-bold" htmlFor="newTodoName">
                名前
              </label>

              <input
                id="newTodoName"
                name="todoName"
                type="text"
                required
                value={newTodoName}
                onChange={updateNewTodoName}
                aria-invalid={showNewTodoNameError}
                aria-describedby={
                  showNewTodoNameError ? "newTodoNameError" : undefined
                }
                className={twMerge(
                  "min-w-0 grow rounded-md border border-gray-300 bg-white p-2 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:placeholder-slate-400",
                  showNewTodoNameError &&
                    "border-red-500 outline-red-500 dark:border-red-400",
                )}
                placeholder="2文字以上、32文字以内で入力してください"
              />
            </div>

            {showNewTodoNameError && (
              <div
                id="newTodoNameError"
                aria-live="polite"
                className="mt-1 ml-10 flex items-center space-x-1 text-sm font-medium text-red-500 dark:text-red-400"
              >
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className="mr-0.5"
                />

                <div>{newTodoNameError}</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold" htmlFor="newTodoCategory">
              カテゴリ
            </label>

            <select
              id="newTodoCategory"
              value={newTodoCategory}
              onChange={(e) =>
                setNewTodoCategory(e.target.value as TodoCategory)
              }
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 font-bold">優先度</div>

            <div className="flex gap-5">
              {["低", "中", "高"].map((label, index) => (
                <label key={label} className="flex items-center space-x-1">
                  <input
                    id={`priority-${index + 1}`}
                    name="priorityGroup"
                    type="radio"
                    value={index + 1}
                    checked={newTodoPriority === index + 1}
                    onChange={updateNewTodoPriority}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold" htmlFor="deadline">
              期限
            </label>

            <input
              type="datetime-local"
              id="deadline"
              name="deadline"
              value={
                newTodoDeadline
                  ? dayjs(newTodoDeadline).format("YYYY-MM-DDTHH:mm:ss")
                  : ""
              }
              onChange={updateDeadline}
              className="max-w-full min-w-0 rounded-md border border-gray-300 bg-white px-2 py-0.5 text-slate-800 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:[color-scheme:dark]"
            />
          </div>

          <button
            type="submit"
            disabled={isNewTodoNameInvalid}
            className={twMerge(
              "cursor-pointer rounded-md px-4 py-1.5",
              "bg-indigo-500 font-bold text-white hover:bg-indigo-600",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-indigo-500",
            )}
          >
            追加
          </button>
        </form>
      </div>
    </div>
  );
};

export default App;
