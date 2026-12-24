import {
    createContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import { onSnapshot } from "firebase/firestore";

import { useAuth } from "./AuthContext";
import type {
    Transaction,
    TransactionGroup,
} from "../features/Transactions/types/transactionTypes";
import { userRefs } from "./Transactions/transactionHelpers";
import * as txService from "./Transactions/transactionService";
import * as groupService from "./Transactions/transactionGroupService";
import * as adminService from "./Transactions/transactionClearService";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { requireServerConnection } from "../firebase/requireServerConnection";
import { setConnectivityStatus } from "../firebase/connectivity";
import {
    claimOfflineTransaction,
    clearOfflineTransactions as clearQueuedTransactions,
    discardOfflineTransaction as discardQueuedTransaction,
    listOfflineTransactions,
    queueOfflineTransaction,
    releaseOfflineTransaction,
    removeSyncedOfflineTransaction,
    subscribeToOfflineTransactions,
    type OfflineTransactionEntry,
} from "./Transactions/offlineTransactionQueue";

type TransactionContextType = {
    transactions: Transaction[];
    loading: boolean;
    offlineTransactionCount: number;
    failedOfflineTransactionCount: number;
    groups: TransactionGroup[];
    createTransactionGroup: (
        name: string,
        description?: string,
        date?: Date | string
    ) => Promise<string>;
    addTransactionToGroup: (
        transactionId: string,
        groupId: string
    ) => Promise<void>;
    deleteTransactionGroup: (groupId: string) => Promise<void>;
    addTransaction: (transaction: Transaction) => Promise<void>;
    transferMoney: (transaction: Transaction) => Promise<void>;
    editTransaction: (transaction: Transaction) => Promise<void>;
    removeTransaction: (id: string) => Promise<void>;
    clearAllWalletsBalances: () => Promise<void>;
    clearTransactions: () => Promise<void>;
};

export type TransactionProviderProps = {
    children: ReactNode;
};

const TransactionContext = createContext<TransactionContextType | null>(null);

export const TransactionProvider = ({ children }: TransactionProviderProps) => {
    const { user } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [offlineTransactionState, setOfflineTransactionState] = useState<{
        userId: string;
        entries: OfflineTransactionEntry[];
    }>({ userId: "", entries: [] });
    const [groups, setGroups] = useState<TransactionGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncRetry, setSyncRetry] = useState(0);
    const isOnline = useOnlineStatus();
    const offlineTransactions = useMemo(
        () =>
            offlineTransactionState.userId === user?.uid
                ? offlineTransactionState.entries
                : [],
        [offlineTransactionState, user?.uid]
    );
    const offlineTransactionCount = offlineTransactions.filter(
        (entry) => entry.status === "pending"
    ).length;
    const failedOfflineTransactionCount = offlineTransactions.filter(
        (entry) => entry.status === "failed"
    ).length;

    const requireUserId = () => {
        if (!user) throw new Error("User is not authenticated");
        return user.uid;
    };

    useEffect(() => {
        if (!user) {
            setTransactions([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        const unsubscribe = onSnapshot(
            userRefs(user.uid).transactions(),
            (snapshot) => {
                const data = snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...(doc.data() as Omit<Transaction, "id">),
                }));
                setTransactions(data);
                setLoading(false);
            },
            (error) => {
                console.error("Failed to load transactions:", error);
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user]);

    useEffect(() => {
        if (!user || transactions.length === 0) return;

        const serverTransactionIds = new Set(
            transactions.map((transaction) => transaction.id)
        );
        void listOfflineTransactions(user.uid)
            .then((entries) =>
                Promise.all(
                    entries
                        .filter(
                            (entry) =>
                                entry.status === "synced" &&
                                serverTransactionIds.has(entry.transaction.id)
                        )
                        .map((entry) =>
                            removeSyncedOfflineTransaction(user.uid, entry.transaction.id)
                        )
                )
            )
            .catch((error: unknown) =>
                console.error("Failed to reconcile offline transactions:", error)
            );
    }, [user, transactions, offlineTransactions]);

    useEffect(() => {
        if (!user) {
            setGroups([]);
            return;
        }

        const unsubscribe = onSnapshot(
            userRefs(user.uid).groups(),
            (snapshot) => {
                const data: TransactionGroup[] = snapshot.docs.map((doc) => {
                    const docData = doc.data();
                    return {
                        id: doc.id,
                        ...docData,
                        date:
                            typeof docData.date?.toDate === "function"
                                ? docData.date.toDate()
                                : docData.date,
                    } as TransactionGroup;
                });

                setGroups(
                    data.sort(
                        (a, b) =>
                            new Date(b.date).getTime() - new Date(a.date).getTime()
                    )
                );
            },
            (error) => {
                console.error("Failed to load transaction groups:", error);
            }
        );

        return unsubscribe;
    }, [user]);

    useEffect(() => {
        if (!user) return;

        return subscribeToOfflineTransactions(user.uid, (entries) =>
            setOfflineTransactionState({ userId: user.uid, entries })
        );
    }, [user]);

    useEffect(() => {
        if (!user || !isOnline) return;

        let cancelled = false;
        let retryTimer: number | undefined;

        const syncQueuedTransactions = async () => {
            const entries = await listOfflineTransactions(user.uid);

            for (const entry of entries) {
                if (cancelled) return;
                if (entry.status !== "pending") continue;

                const claimed = await claimOfflineTransaction(
                    user.uid,
                    entry.transaction.id
                );
                if (!claimed) continue;

                try {
                    if (claimed.transaction.type === "transfer") {
                        await txService.transferMoney(user.uid, claimed.transaction);
                    } else {
                        await txService.addTransaction(user.uid, claimed.transaction);
                    }
                    setConnectivityStatus("online");
                    await releaseOfflineTransaction(claimed, "synced");
                } catch (error) {
                    const code =
                        typeof error === "object" && error !== null && "code" in error
                            ? String(error.code)
                            : "";
                    const isConnectionError =
                        !navigator.onLine ||
                        ["unavailable", "deadline-exceeded", "network-request-failed"].includes(code);

                    if (isConnectionError) setConnectivityStatus("offline");
                    await releaseOfflineTransaction(
                        claimed,
                        isConnectionError ? "pending" : "failed",
                        isConnectionError
                            ? undefined
                            : error instanceof Error
                                ? error.message
                                : "Transaction could not be synced."
                    );

                    if (isConnectionError) {
                        retryTimer = window.setTimeout(() => {
                            if (!cancelled) setSyncRetry((value) => value + 1);
                        }, 5000);
                        return;
                    }
                }
            }
        };

        void syncQueuedTransactions().catch((error: unknown) =>
            console.error("Failed to sync offline transactions:", error)
        );

        return () => {
            cancelled = true;
            if (retryTimer !== undefined) window.clearTimeout(retryTimer);
        };
    }, [user, isOnline, offlineTransactionCount, syncRetry]);

    const visibleTransactions = useMemo(() => {
        const serverTransactionIds = new Set(transactions.map((transaction) => transaction.id));
        const queuedTransactions = offlineTransactions
            .filter((entry) => !serverTransactionIds.has(entry.transaction.id))
            .map((entry) => ({
                ...entry.transaction,
                localSyncStatus:
                    entry.status === "pending"
                        ? "queued" as const
                        : entry.status === "failed"
                            ? "failed" as const
                            : "synced" as const,
                localSyncError: entry.error,
            }));

        return [...transactions, ...queuedTransactions];
    }, [transactions, offlineTransactions]);
    return (
        <TransactionContext.Provider
            value={{
                transactions: visibleTransactions,
                loading,
                offlineTransactionCount,
                failedOfflineTransactionCount,
                groups,
                createTransactionGroup: async (name, description, date) => {
                    const userId = requireUserId();
                    await requireServerConnection(userId);
                    return groupService.createTransactionGroup(userId, name, description, date);
                },
                addTransactionToGroup: async (transactionId, groupId) => {
                    const userId = requireUserId();
                    await requireServerConnection(userId);
                    await groupService.addTransactionToGroup(userId, transactionId, groupId);
                },
                deleteTransactionGroup: async (groupId) => {
                    const userId = requireUserId();
                    await requireServerConnection(userId);
                    await groupService.deleteTransactionGroup(userId, groupId);
                },
                addTransaction: async (tx) => {
                    await queueOfflineTransaction(requireUserId(), tx);
                },
                transferMoney: async (tx) => {
                    await queueOfflineTransaction(requireUserId(), tx);
                },
                editTransaction: async (tx) => {
                    const userId = requireUserId();
                    await requireServerConnection(userId);
                    await txService.editTransaction(userId, tx);
                },
                removeTransaction: async (id) => {
                    if (!user || !id) return;
                    const queuedEntry = offlineTransactions.find(
                        (entry) => entry.transaction.id === id
                    );
                    if (queuedEntry && queuedEntry.status !== "synced") {
                        await discardQueuedTransaction(user.uid, id);
                        return;
                    }
                    await requireServerConnection(user.uid);
                    await txService.removeTransaction(user.uid, id);
                },
                clearAllWalletsBalances: async () => {
                    const userId = requireUserId();
                    if (offlineTransactions.some((entry) => entry.status === "pending")) {
                        throw new Error("Wait for pending transactions to sync before clearing balances.");
                    }
                    await adminService.clearAllWalletsBalances(userId);
                },
                clearTransactions: async () => {
                    const userId = requireUserId();
                    if (offlineTransactions.some((entry) => entry.status !== "synced")) {
                        throw new Error("Sync or remove failed offline transactions before clearing all transactions.");
                    }
                    await adminService.clearTransactions(userId);
                    await clearQueuedTransactions(userId);
                },
            }}
        >
            {children}
        </TransactionContext.Provider>
    );
};

export default TransactionContext;