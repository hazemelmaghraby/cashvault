import {
    createContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    setDoc,
    updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firestore";
import { requireServerConnection } from "../firebase/requireServerConnection";
import { useAuth } from "./AuthContext";
import {
    listOfflineTransactions,
    subscribeToOfflineTransactions,
    type OfflineTransactionEntry,
} from "./Transactions/offlineTransactionQueue";

import type { Wallet } from "../features/Wallets/types/walletTypes";

type WalletContextType = {
    wallets: Wallet[];
    loading: boolean;
    addWallet: (wallet: Wallet) => Promise<void>;
    updateWallet: (wallet: Wallet) => Promise<void>;
    removeWallet: (id: string) => Promise<void>;
};

export type WalletProviderProps = {
    children: ReactNode;
};

const WalletContext = createContext<WalletContextType | null>(null);

export const WalletProvider = ({
    children,
}: WalletProviderProps) => {
    const { user } = useAuth();

    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [offlineTransactionState, setOfflineTransactionState] = useState<{
        userId: string;
        entries: OfflineTransactionEntry[];
    }>({ userId: "", entries: [] });
    const [loading, setLoading] = useState(true);
    const offlineTransactions = useMemo(
        () =>
            offlineTransactionState.userId === user?.uid
                ? offlineTransactionState.entries
                : [],
        [offlineTransactionState, user?.uid]
    );

    useEffect(() => {
        if (!user) {
            setWallets([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        const walletsRef = collection(
            db,
            "users",
            user.uid,
            "wallets"
        );

        const unsubscribe = onSnapshot(
            walletsRef,
            (snapshot) => {
                const walletData: Wallet[] = snapshot.docs.map(
                    (document) => ({
                        id: document.id,
                        ...(document.data() as Omit<Wallet, "id">),
                    })
                );

                setWallets(walletData);
                setLoading(false);

            },
            (error) => {
                console.error(
                    "Failed to load wallets:",
                    error
                );
                setLoading(false);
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

    const displayedWallets = useMemo(() => {
        const balances = new Map(wallets.map((wallet) => [wallet.id, wallet.balance]));

        offlineTransactions
            .filter((entry) => entry.status === "pending")
            .forEach(({ transaction }) => {
                if (transaction.type === "income") {
                    balances.set(
                        transaction.walletId,
                        (balances.get(transaction.walletId) ?? 0) + transaction.amount
                    );
                } else if (transaction.type === "expense") {
                    balances.set(
                        transaction.walletId,
                        (balances.get(transaction.walletId) ?? 0) - transaction.amount
                    );
                } else if (transaction.toWalletId) {
                    balances.set(
                        transaction.walletId,
                        (balances.get(transaction.walletId) ?? 0) - transaction.amount
                    );
                    balances.set(
                        transaction.toWalletId,
                        (balances.get(transaction.toWalletId) ?? 0) + transaction.amount
                    );
                }
            });

        return wallets.map((wallet) => ({
            ...wallet,
            balance: balances.get(wallet.id) ?? wallet.balance,
        }));
    }, [wallets, offlineTransactions]);


    const addWallet = async (wallet: Wallet) => {
        if (!user) {
            throw new Error("User is not authenticated");
        }

        const walletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            wallet.id
        );

        await setDoc(walletRef, {
            name: wallet.name,
            balance: wallet.balance,
            currency: wallet.currency,
            color: wallet.color,
            type: wallet.type,
            icon: wallet.icon ?? null,
        });
    };

    const updateWallet = async (wallet: Wallet) => {
        if (!user) {
            throw new Error("User is not authenticated");
        }

        const currentWallet = displayedWallets.find((item) => item.id === wallet.id);
        const balanceChanged = currentWallet?.balance !== wallet.balance;
        if (balanceChanged) {
            await requireServerConnection(user.uid);
            const queuedTransactions = await listOfflineTransactions(user.uid);
            const hasOutstandingWalletTransaction = queuedTransactions.some(
                (entry) =>
                    entry.status !== "synced" &&
                    (entry.transaction.walletId === wallet.id ||
                        entry.transaction.toWalletId === wallet.id)
            );
            if (hasOutstandingWalletTransaction) {
                throw new Error("Sync or remove pending transactions for this wallet before changing its balance.");
            }
        }

        const walletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            wallet.id
        );

        await updateDoc(walletRef, {
            name: wallet.name,
            currency: wallet.currency,
            color: wallet.color,
            type: wallet.type,
            icon: wallet.icon ?? null,
            ...(balanceChanged ? { balance: wallet.balance } : {}),
        });
    };

    const removeWallet = async (id: string) => {
        if (!user || !id) return;

        await requireServerConnection(user.uid);
        const queuedTransactions = await listOfflineTransactions(user.uid);
        const hasOutstandingWalletTransaction = queuedTransactions.some(
            (entry) =>
                entry.status !== "synced" &&
                (entry.transaction.walletId === id || entry.transaction.toWalletId === id)
        );
        if (hasOutstandingWalletTransaction) {
            throw new Error("Sync or remove pending transactions for this wallet before deleting it.");
        }

        const walletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            id
        );

        await deleteDoc(walletRef);
    };

    return (
        <WalletContext.Provider
            value={{
                wallets: displayedWallets,
                addWallet,
                updateWallet,
                removeWallet,
                loading,
            }}
        >
            {children}
        </WalletContext.Provider>
    );
};
export default WalletContext;