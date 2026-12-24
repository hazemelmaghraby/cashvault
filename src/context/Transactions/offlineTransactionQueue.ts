import type { Transaction } from "../../features/Transactions/types/transactionTypes";

export type OfflineTransactionEntry = {
    userId: string;
    transaction: Transaction;
    status: "pending" | "failed" | "synced";
    error?: string;
    leaseUntil?: number;
};

const DATABASE_NAME = "cashvault-offline";
const STORE_NAME = "transactions";
const listeners = new Map<string, Set<(entries: OfflineTransactionEntry[]) => void>>();
const updateChannel =
    typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel("cashvault-offline-transactions");

let databasePromise: Promise<IDBDatabase> | undefined;

const refreshListeners = async (userId: string) => {
    const subscribers = listeners.get(userId);
    if (!subscribers?.size) return;

    const entries = await listOfflineTransactions(userId);
    subscribers.forEach((listener) => listener(entries));
};

if (updateChannel) {
    updateChannel.onmessage = (event: MessageEvent<{ userId?: string }>) => {
        if (event.data.userId) {
            void refreshListeners(event.data.userId).catch((error: unknown) =>
                console.error("Failed to refresh offline transactions:", error)
            );
        }
    };
}

const openDatabase = (): Promise<IDBDatabase> => {
    if (!databasePromise) {
        databasePromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DATABASE_NAME, 1);

            request.onupgradeneeded = () => {
                request.result.createObjectStore(STORE_NAME, {
                    keyPath: "transaction.id",
                });
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () =>
                reject(new Error("Offline transaction storage is blocked by another tab."));
        });
    }

    return databasePromise;
};

const transactionDone = (transaction: IDBTransaction): Promise<void> =>
    new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () =>
            reject(transaction.error ?? new Error("Offline transaction storage was aborted."));
    });

const notify = async (userId: string) => {
    await refreshListeners(userId);
    updateChannel?.postMessage({ userId });
};

export const listOfflineTransactions = async (
    userId: string
): Promise<OfflineTransactionEntry[]> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll() as IDBRequest<OfflineTransactionEntry[]>;
    const done = transactionDone(transaction);
    const entries = await new Promise<OfflineTransactionEntry[]>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
    await done;

    return entries
        .filter((entry) => entry.userId === userId)
        .sort((a, b) => a.transaction.createdAt.toString().localeCompare(b.transaction.createdAt.toString()));
};

export const subscribeToOfflineTransactions = (
    userId: string,
    listener: (entries: OfflineTransactionEntry[]) => void
) => {
    let active = true;
    const subscribers = listeners.get(userId) ?? new Set();
    subscribers.add(listener);
    listeners.set(userId, subscribers);

    void listOfflineTransactions(userId)
        .then((entries) => {
            if (active) listener(entries);
        })
        .catch((error: unknown) => console.error("Failed to load offline transactions:", error));

    return () => {
        active = false;
        subscribers.delete(listener);
        if (subscribers.size === 0) listeners.delete(userId);
    };
};

const saveEntry = async (entry: OfflineTransactionEntry): Promise<void> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(entry);
    await transactionDone(transaction);
    await notify(entry.userId);
};

export const queueOfflineTransaction = async (
    userId: string,
    transaction: Transaction
): Promise<void> => {
    await saveEntry({
        userId,
        transaction,
        status: "pending",
    });
};

export const claimOfflineTransaction = async (
    userId: string,
    transactionId: string
): Promise<OfflineTransactionEntry | null> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(transactionId) as IDBRequest<OfflineTransactionEntry | undefined>;
    const entry = await new Promise<OfflineTransactionEntry | undefined>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    if (
        !entry ||
        entry.userId !== userId ||
        entry.status !== "pending" ||
        (entry.leaseUntil ?? 0) > Date.now()
    ) {
        await transactionDone(transaction);
        return null;
    }

    const claimed = { ...entry, leaseUntil: Date.now() + 60_000 };
    store.put(claimed);
    await transactionDone(transaction);
    return claimed;
};

export const releaseOfflineTransaction = async (
    entry: OfflineTransactionEntry,
    status: "pending" | "failed" | "synced",
    error?: string
): Promise<void> => {
    await saveEntry({
        ...entry,
        status,
        error,
        leaseUntil: undefined,
    });
};

export const discardOfflineTransaction = async (
    userId: string,
    transactionId: string
): Promise<void> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(transactionId) as IDBRequest<OfflineTransactionEntry | undefined>;
    const entry = await new Promise<OfflineTransactionEntry | undefined>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    if (
        entry?.userId === userId &&
        entry.status !== "synced" &&
        (entry.leaseUntil ?? 0) > Date.now()
    ) {
        await transactionDone(transaction);
        throw new Error("This transaction is syncing and can no longer be discarded.");
    }

    if (entry?.userId === userId && entry.status !== "synced") {
        store.delete(transactionId);
    }

    await transactionDone(transaction);
    await notify(userId);
};

export const removeSyncedOfflineTransaction = async (
    userId: string,
    transactionId: string
): Promise<void> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(transactionId) as IDBRequest<OfflineTransactionEntry | undefined>;
    const entry = await new Promise<OfflineTransactionEntry | undefined>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    if (entry?.userId === userId && entry.status === "synced") {
        store.delete(transactionId);
    }

    await transactionDone(transaction);
    await notify(userId);
};

export const clearOfflineTransactions = async (userId: string): Promise<void> => {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll() as IDBRequest<OfflineTransactionEntry[]>;
    const entries = await new Promise<OfflineTransactionEntry[]>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    entries
        .filter((entry) => entry.userId === userId && entry.status === "synced")
        .forEach((entry) => store.delete(entry.transaction.id));

    await transactionDone(transaction);
    await notify(userId);
};
