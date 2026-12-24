
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import { TRANSACTION_TYPES } from "./types/transactionTypes";
import TransactionCard from "./components/TransactionCard";
import { useLayoutEffect, useRef, useState } from "react";
import type { Wallet } from "../Wallets/types/walletTypes";
import TransactionForm from "./components/TransactionForm";
import Modal from "../../components/ui/Modal";
import type { Transaction } from "./types/transactionTypes";
import { useWallet } from "../../hooks/useWallet";
import { useTransaction } from "../../hooks/useTransaction";
import { useCategory } from "../../hooks/useCategories";
import { useAuth } from "../../context/AuthContext";
import ClearBalances from "../Wallets/components/ClearBalances";
import ClearTransactionsModal from "./components/ClearTransactionsModal";
import {
  animatePageIn,
  animateListIn,
} from "../../utils/animations";
import { useNavigate } from "react-router-dom";
import PleaseSignInPage from "../../components/constants/PleaseSignInPage";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";

const TransactionsPage = () => {
  const pageRef = useRef<HTMLDivElement>(null);
  const transactionListRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // =========================================================
  // INITIALIZATION
  // =========================================================

  useLayoutEffect(() => {
    if (pageRef.current) {
      animatePageIn(pageRef.current);
    }
  }, []);

  const { wallets } = useWallet();
  const { categories } = useCategory();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();

  const walletOptions = wallets.map((wallet: Wallet) => ({
    value: wallet.id,
    label: wallet.name,
  }));

  const {
    transactions,
    groups,
    addTransaction,
    transferMoney,
    addTransactionToGroup,
    removeTransaction,
    createTransactionGroup,
    deleteTransactionGroup,
    offlineTransactionCount,
    failedOfflineTransactionCount,
  } = useTransaction();

  // =========================================================
  // MODAL STATE
  // =========================================================

  const [isOpened, setIsOpened] = useState(false);
  const [isGroupCreateOpen, setIsGroupCreateOpen] = useState(false);
  const [transactionToGroup, setTransactionToGroup] =
    useState<Transaction | null>(null);
  const [targetGroupId, setTargetGroupId] = useState("");

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(
    new Set()
  );

  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupDate, setGroupDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [walletsClearingModalOpen, setWalletsClearingModalOpen] =
    useState(false);

  const [transactionsClearingModalOpen, setTransactionsClearingModalOpen] =
    useState(false);

  // =========================================================
  // FILTERS / SORTING
  // =========================================================

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWallet, setSelectedWallet] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [requestedPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  // =========================================================
  // GROUP EXPANSION
  // =========================================================

  const toggleGroup = (groupId: string) => {
    setExpandedGroupIds((previous) => {
      const next = new Set(previous);

      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }

      return next;
    });
  };

  // =========================================================
  // TRANSACTION FILTERING
  // =========================================================

  const matchesTransactionFilters = (
    transaction: Transaction,
    includeSearch = true
  ) => {
    const matchesSearch =
      !includeSearch ||
      transaction.title
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesWallet =
      !selectedWallet ||
      transaction.walletId === selectedWallet;

    const matchesCategory =
      !selectedCategory ||
      transaction.categoryId === selectedCategory;

    const matchesType =
      !selectedType ||
      transaction.type === selectedType;

    return (
      matchesSearch &&
      matchesWallet &&
      matchesCategory &&
      matchesType
    );
  };

  // =========================================================
  // GROUP HELPERS
  // =========================================================

  const getGroupTransactions = (groupId: string) => {
    return transactions
      .filter((transaction) => transaction.groupId === groupId)
      .sort(
        (a, b) =>
          new Date(b.date).getTime() -
          new Date(a.date).getTime()
      );
  };

  const getGroupSummary = (groupTransactions: Transaction[]) => {
    const summary = new Map<
      string,
      { income: number; expense: number }
    >();

    groupTransactions.forEach((transaction) => {
      if (transaction.type === "transfer") return;

      const currency = transaction.currency || "Unknown";

      const current = summary.get(currency) ?? {
        income: 0,
        expense: 0,
      };

      if (transaction.type === "income") {
        current.income += Math.abs(transaction.amount);
      } else {
        current.expense += Math.abs(transaction.amount);
      }

      summary.set(currency, current);
    });

    return Array.from(summary.entries());
  };

  const getGroupSortAmount = (groupId: string) => {
    return getGroupTransactions(groupId).reduce(
      (total, transaction) => {
        if (transaction.type === "transfer") return total;
        return total + Math.abs(transaction.amount);
      },
      0
    );
  };

  const formatDate = (value: Date | string) => {
    return new Date(value).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // =========================================================
  // TRANSACTION ACTIONS
  // =========================================================

  const handleSaveTransaction = async (transaction: Transaction) => {
    try {
      const transactionToSave: Transaction = {
        ...transaction,
        groupId: selectedGroupId ?? undefined,
      };

      if (transactionToSave.type === "transfer") {
        await transferMoney(transactionToSave);
      } else {
        await addTransaction(transactionToSave);
      }

      setIsOpened(false);
      setSelectedGroupId(null);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save transaction"
      );
    }
  };

  const handleDeleteTransaction = async (transaction: Transaction) => {
    try {
      await removeTransaction(transaction.id);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to delete transaction"
      );
    }
  };

  const handleOpenAddToGroup = (transaction: Transaction) => {
    setTransactionToGroup(transaction);
    setTargetGroupId("");
  };

  const handleAddTransactionToGroup = async () => {
    if (!transactionToGroup || !targetGroupId) return;

    try {
      await addTransactionToGroup(transactionToGroup.id, targetGroupId);
      setTransactionToGroup(null);
      setTargetGroupId("");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to add transaction to group"
      );
    }
  };

  const handleOpenTransactionForm = (groupId?: string) => {
    setSelectedGroupId(groupId ?? null);
    setIsOpened(true);
  };

  const handleCloseTransactionForm = () => {
    setIsOpened(false);
    setSelectedGroupId(null);
  };

  // =========================================================
  // GROUP ACTIONS
  // =========================================================

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      alert("Please enter a group name.");
      return;
    }

    try {
      const date = new Date(`${groupDate}T12:00:00`);

      const groupId = await createTransactionGroup(
        groupName.trim(),
        groupDescription.trim() || undefined,
        date
      );

      setGroupName("");
      setGroupDescription("");
      setGroupDate(new Date().toISOString().split("T")[0]);

      setIsGroupCreateOpen(false);

      setExpandedGroupIds((previous) => {
        const next = new Set(previous);
        next.add(groupId);
        return next;
      });

      setCurrentPage(1);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to create transaction group"
      );
    }
  };

  const handleDeleteGroup = async (groupId: string, name: string) => {
    const confirmed = window.confirm(
      `Delete "${name}" and all its transactions? Wallet balances will be restored.`
    );

    if (!confirmed) return;

    try {
      await deleteTransactionGroup(groupId);

      setExpandedGroupIds((previous) => {
        const next = new Set(previous);
        next.delete(groupId);
        return next;
      });
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to delete transaction group"
      );
    }
  };

  // =========================================================
  // CLEAR ACTIONS
  // =========================================================

  const WalletClearModal = () => {
    setWalletsClearingModalOpen(true);
  };

  const openTransactionsClearModal = () => {
    setTransactionsClearingModalOpen(true);
  };

  // =========================================================
  // FILTER OPTIONS
  // =========================================================

  const walletFilterOptions = [
    { value: "", label: "All Wallets" },
    ...walletOptions,
  ];

  const categoryFilterOptions = [
    { value: "", label: "All Categories" },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ];

  const typeFilterOptions = [
    { value: "", label: "All Types" },
    ...TRANSACTION_TYPES,
  ];

  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "highest", label: "Highest Amount" },
    { value: "lowest", label: "Lowest Amount" },
  ];

  // =========================================================
  // BUILD THE UNIFIED LIST
  // =========================================================

  const standaloneTransactions = transactions.filter(
    (transaction) =>
      !transaction.groupId &&
      matchesTransactionFilters(transaction)
  );

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    Boolean(selectedWallet) ||
    Boolean(selectedCategory) ||
    Boolean(selectedType);

  const visibleGroups = groups.filter((group) => {
    const groupNameMatches =
      group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (group.description ?? "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const hasMatchingTransactions = getGroupTransactions(group.id).some(
      (transaction) => matchesTransactionFilters(transaction)
    );

    return (
      !hasActiveFilters ||
      groupNameMatches ||
      hasMatchingTransactions
    );
  });

  const unifiedItems = [
    ...visibleGroups.map((group) => ({
      kind: "group" as const,
      id: group.id,
      date: new Date(group.date).getTime(),
      amount: getGroupSortAmount(group.id),
      group,
    })),

    ...standaloneTransactions.map((transaction) => ({
      kind: "transaction" as const,
      id: transaction.id,
      date: new Date(transaction.date).getTime(),
      amount: Math.abs(transaction.amount),
      transaction,
    })),
  ].sort((a, b) => {
    switch (sortBy) {
      case "newest":
        return b.date - a.date;

      case "oldest":
        return a.date - b.date;

      case "highest":
        return b.amount - a.amount;

      case "lowest":
        return a.amount - b.amount;

      default:
        return 0;
    }
  });

  // =========================================================
  // PAGINATION
  // =========================================================

  const totalPages = Math.ceil(unifiedItems.length / pageSize);

  const currentPage = Math.min(
    requestedPage,
    Math.max(totalPages, 1)
  );

  const displayedItems = unifiedItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const firstDisplayedItem =
    unifiedItems.length === 0
      ? 0
      : (currentPage - 1) * pageSize + 1;

  const lastDisplayedItem = Math.min(
    currentPage * pageSize,
    unifiedItems.length
  );

  // =========================================================
  // ANIMATIONS
  // =========================================================

  useLayoutEffect(() => {
    if (transactionListRef.current) {
      animateListIn(transactionListRef.current);
    }
  }, [currentPage, unifiedItems.length]);

  if (!user) {
    return <PleaseSignInPage />;
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div
      ref={pageRef}
      className="space-y-8 pb-20 md:pb-0"
    >
      {/* ===================================================== */}
      {/* HEADER */}
      {/* ===================================================== */}

      <div
        data-animate
        className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="mb-2 text-sm font-medium text-[var(--accent)]">
            Financial activity
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Transactions
          </h1>

          <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">
            Track and manage your income and expenses.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            onClick={() => handleOpenTransactionForm()}
            className="w-full rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[var(--accent)]/10 transition-all duration-200 hover:bg-[var(--accent-hover)] hover:shadow-[var(--accent)]/20 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--background)] sm:w-auto"
          >
            + Add Transaction
          </Button>

          <Button
            onClick={() => setIsGroupCreateOpen(true)}
            disabled={!isOnline}
            className="w-full rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-5 py-2.5 text-sm font-semibold text-[var(--accent)] transition-all hover:bg-[var(--accent)]/20 sm:w-auto"
          >
            + Create Group
          </Button>

          <Button
            onClick={() => navigate("/reports")}
            className="w-full rounded-xl border border-amber-50 bg-transparent px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            Periodic Reports
          </Button>

          <Button
            onClick={openTransactionsClearModal}
            disabled={!isOnline || offlineTransactionCount > 0 || failedOfflineTransactionCount > 0}
            className="w-full rounded-xl border border-amber-50 bg-transparent px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            Clear All Transactions
          </Button>

          <Button
            onClick={WalletClearModal}
            disabled={!isOnline || offlineTransactionCount > 0}
            className="w-full rounded-xl border border-gray-500 bg-[var(--accent)]/90 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-hover)] sm:w-auto sm:col-span-2"
          >
            Clear All Wallets Balances
          </Button>
        </div>
      </div>

      {(!isOnline || offlineTransactionCount > 0 || failedOfflineTransactionCount > 0) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            failedOfflineTransactionCount > 0
              ? "border-[var(--expense)]/30 bg-[var(--expense)]/10 text-[var(--expense)]"
              : "border-[var(--warning)]/30 bg-[var(--warning)]/10 text-[var(--text-primary)]"
          }`}
          role={failedOfflineTransactionCount > 0 ? "alert" : "status"}
        >
          {!isOnline && "You are offline. "}
          {offlineTransactionCount > 0 &&
            `${offlineTransactionCount} transaction${offlineTransactionCount === 1 ? "" : "s"} waiting to sync. `}
          {failedOfflineTransactionCount > 0 &&
            `${failedOfflineTransactionCount} transaction${failedOfflineTransactionCount === 1 ? "" : "s"} could not sync. Review or delete the failed entries below.`}
          {isOnline && offlineTransactionCount === 0 && failedOfflineTransactionCount === 0 &&
            "Some actions are unavailable until you reconnect."}
        </div>
      )}

      {/* ===================================================== */}
      {/* SEARCH & SORT */}
      {/* ===================================================== */}

      <div
        data-animate
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px]">
          <Input
            label="Search"
            placeholder="Search transactions and groups..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />

          <Select
            options={sortOptions}
            label="Sort By"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ===================================================== */}
      {/* FILTERS */}
      {/* ===================================================== */}

      <div data-animate>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Filters
          </h2>

          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Filter transactions by wallet, category, or type.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            options={walletFilterOptions}
            label="Wallet"
            value={selectedWallet}
            onChange={(e) => {
              setSelectedWallet(e.target.value);
              setCurrentPage(1);
            }}
          />

          <Select
            options={categoryFilterOptions}
            label="Category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
          />

          <Select
            options={typeFilterOptions}
            label="Type"
            value={selectedType}
            onChange={(e) => {
              setSelectedType(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ===================================================== */}
      {/* UNIFIED TRANSACTION LIST */}
      {/* ===================================================== */}

      <section data-animate>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              All Activity
            </h2>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Showing {firstDisplayedItem}-{lastDisplayedItem} of{" "}
              {unifiedItems.length} items
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              Groups
            </span>

            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]" />
              Transactions
            </span>
          </div>
        </div>

        {unifiedItems.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--accent)]">
              $
            </div>

            <p className="font-semibold text-[var(--text-primary)]">
              No activity found
            </p>

            <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--text-muted)]">
              Try changing your filters or create a new transaction or group.
            </p>
          </div>
        ) : (
          <div
            ref={transactionListRef}
            data-animate-list
            className="space-y-3"
          >
            {displayedItems.map((item) => {
              // =================================================
              // GROUP ENTRY
              // =================================================

              if (item.kind === "group") {
                const group = item.group;
                const isExpanded = expandedGroupIds.has(group.id);

                const allGroupTransactions = getGroupTransactions(group.id);

                const groupNameMatches =
                  group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (group.description ?? "")
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase());

                const visibleGroupTransactions = allGroupTransactions.filter(
                  (transaction) => {
                    if (groupNameMatches) {
                      return matchesTransactionFilters(transaction, false);
                    }

                    return matchesTransactionFilters(transaction);
                  }
                );

                const summary = getGroupSummary(allGroupTransactions);

                return (
                  <div
                    key={`group-${group.id}`}
                    data-animate-item
                    className={`overflow-hidden rounded-2xl border bg-[var(--surface)] transition-all duration-200 ${
                      isExpanded
                        ? "border-[var(--accent)]/50 shadow-lg shadow-[var(--accent)]/5"
                        : "border-[var(--accent)]/30 hover:border-[var(--accent)]/60"
                    }`}
                  >
                    {/* GROUP HEADER */}

                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={isExpanded}
                      className="w-full p-4 text-left transition-colors hover:bg-[var(--accent)]/[0.04] sm:p-5"
                    >
                      <div className="flex items-start gap-3 sm:gap-4">
                        {/* Folder icon */}

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/10 text-xl text-[var(--accent)]">
                          📁
                        </div>

                        {/* Group details */}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-[var(--text-primary)] sm:text-base">
                              {group.name}
                            </h3>

                            <span className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                              Group
                            </span>
                          </div>

                          {group.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)] sm:text-sm">
                              {group.description}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                            <span>{formatDate(group.date)}</span>

                            <span>•</span>

                            <span>
                              {allGroupTransactions.length}{" "}
                              {allGroupTransactions.length === 1
                                ? "transaction"
                                : "transactions"}
                            </span>
                          </div>
                        </div>

                        {/* Expand icon */}

                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--accent)] transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </div>
                      </div>

                      {/* GROUP SUMMARY */}

                      {summary.length > 0 && (
                        <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3">
                          {summary.map(([currency, totals]) => (
                            <div
                              key={currency}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <span className="font-medium text-[var(--text-muted)]">
                                {currency}
                              </span>

                              <div className="flex flex-wrap gap-3">
                                {totals.income > 0 && (
                                  <span className="font-semibold text-[var(--income)]">
                                    +{totals.income.toFixed(2)}
                                  </span>
                                )}

                                {totals.expense > 0 && (
                                  <span className="font-semibold text-[var(--expense)]">
                                    -{totals.expense.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </button>

                    {/* EXPANDED GROUP CONTENT */}

                    {isExpanded && (
                      <div className="border-t border-[var(--accent)]/20 bg-[var(--background)]/30 p-3 sm:p-4">
                        {/* GROUP ACTIONS */}

                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                            Group Transactions
                          </p>

                          <div className="flex flex-wrap gap-2">
                            <Button
                              onClick={() =>
                                handleOpenTransactionForm(group.id)
                              }
                              className="rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                            >
                              + Add Transaction
                            </Button>

                            <Button
                              onClick={() =>
                                handleDeleteGroup(group.id, group.name)
                              }
                              disabled={!isOnline}
                              className="rounded-lg border border-[var(--expense)]/30 bg-[var(--expense)]/5 px-3 py-2 text-xs font-semibold text-[var(--expense)] transition-colors hover:bg-[var(--expense)]/10"
                            >
                              Delete Group
                            </Button>
                          </div>
                        </div>

                        {/* GROUP TRANSACTIONS */}

                        {visibleGroupTransactions.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-[var(--border)] px-5 py-8 text-center">
                            <p className="font-medium text-[var(--text-primary)]">
                              No matching transactions
                            </p>

                            <p className="mt-1 text-xs text-[var(--text-muted)]">
                              Add a transaction or adjust your filters.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {visibleGroupTransactions.map((transaction) => {
                              const wallet = wallets.find(
                                (wallet) =>
                                  wallet.id === transaction.walletId
                              );

                              const toWallet = transaction.toWalletId
                                ? wallets.find(
                                    (wallet) =>
                                      wallet.id === transaction.toWalletId
                                  )?.name
                                : undefined;

                              return (
                                <div key={transaction.id}>
                                  <TransactionCard
                                    transaction={transaction}
                                    walletName={wallet?.name ?? "Unknown Wallet"}
                                    toWalletName={toWallet}
                                    onDelete={handleDeleteTransaction}
                                    onAddToGroup={
                                      isOnline && groups.length > 0
                                        ? handleOpenAddToGroup
                                        : undefined
                                    }
                                    onReceipt={(transaction) => {
                                      navigate(
                                        `/transactions/${transaction.id}/receipt`
                                      );
                                    }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              // =================================================
              // NORMAL TRANSACTION ENTRY
              // =================================================

              const transaction = item.transaction;

              const wallet = wallets.find(
                (wallet) => wallet.id === transaction.walletId
              );

              const toWallet = transaction.toWalletId
                ? wallets.find(
                    (wallet) => wallet.id === transaction.toWalletId
                  )?.name
                : undefined;

              return (
                <div
                  key={`transaction-${transaction.id}`}
                  data-animate-item
                >
                  <TransactionCard
                    transaction={transaction}
                    walletName={wallet?.name ?? "Unknown Wallet"}
                    toWalletName={toWallet}
                    onDelete={handleDeleteTransaction}
                    onAddToGroup={
                      isOnline && groups.length > 0
                        ? handleOpenAddToGroup
                        : undefined
                    }
                    onReceipt={(transaction) => {
                      navigate(
                        `/transactions/${transaction.id}/receipt`
                      );
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================= */}
        {/* PAGINATION */}
        {/* ================================================= */}

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between gap-4">
            <Button
              variant="outline"
              size="small"
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1}
              aria-label="Go to previous page"
            >
              Previous
            </Button>

            <p className="text-sm text-[var(--text-muted)]" aria-live="polite">
              Page {currentPage} of {totalPages}
            </p>

            <Button
              variant="outline"
              size="small"
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={currentPage === totalPages}
              aria-label="Go to next page"
            >
              Next
            </Button>
          </div>
        )}
      </section>

      {/* ===================================================== */}
      {/* CREATE GROUP MODAL */}
      {/* ===================================================== */}

      <Modal
        isOpen={isGroupCreateOpen}
        onClose={() => setIsGroupCreateOpen(false)}
        title="Create Transaction Group"
      >
        <div className="space-y-4">
          <Input
            label="Group Name"
            placeholder="e.g. November Expenses"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />

          <Input
            label="Description (Optional)"
            placeholder="What is this group for?"
            value={groupDescription}
            onChange={(e) => setGroupDescription(e.target.value)}
          />

          <Input
            label="Group Date"
            type="date"
            value={groupDate}
            onChange={(e) => setGroupDate(e.target.value)}
          />

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setIsGroupCreateOpen(false)}
            >
              Cancel
            </Button>

            <Button onClick={handleCreateGroup}>
              Create Group
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===================================================== */}
      {/* TRANSACTION FORM MODAL */}
      {/* ===================================================== */}

      <Modal
        isOpen={isOpened}
        onClose={handleCloseTransactionForm}
        title={
          selectedGroupId
            ? `Add Transaction to ${
                groups.find((group) => group.id === selectedGroupId)?.name ??
                "Group"
              }`
            : "Create Transaction"
        }
      >
        <TransactionForm
          walletOptions={walletOptions}
          onSubmit={handleSaveTransaction}
        />
      </Modal>

      <Modal
        isOpen={transactionToGroup !== null}
        onClose={() => {
          setTransactionToGroup(null);
          setTargetGroupId("");
        }}
        title="Add Transaction to Group"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Choose a group for {transactionToGroup?.title}. This will not
            change your wallet balance.
          </p>

          <Select
            label="Group"
            options={[
              { value: "", label: "Select a group" },
              ...groups.map((group) => ({
                value: group.id,
                label: group.name,
              })),
            ]}
            value={targetGroupId}
            onChange={(event) => setTargetGroupId(event.target.value)}
          />

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => {
                setTransactionToGroup(null);
                setTargetGroupId("");
              }}
            >
              Cancel
            </Button>

            <Button
              onClick={handleAddTransactionToGroup}
              disabled={!targetGroupId}
            >
              Add to Group
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===================================================== */}
      {/* CLEAR BALANCES MODAL */}
      {/* ===================================================== */}

      <Modal
        isOpen={walletsClearingModalOpen}
        onClose={() => setWalletsClearingModalOpen(false)}
        title="Clear Balances"
      >
        <ClearBalances
          wallets={wallets}
          onClose={() => setWalletsClearingModalOpen(false)}
        />
      </Modal>

      {/* ===================================================== */}
      {/* CLEAR TRANSACTIONS MODAL */}
      {/* ===================================================== */}

      <Modal
        isOpen={transactionsClearingModalOpen}
        onClose={() => setTransactionsClearingModalOpen(false)}
        title="Clear Transactions"
      >
        <ClearTransactionsModal
          onClose={() => setTransactionsClearingModalOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default TransactionsPage;
