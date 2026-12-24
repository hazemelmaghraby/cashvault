import {
    createContext,
    useEffect,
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

type TransactionContextType = {
    transactions: Transaction[];
    loading: boolean;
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
    const [groups, setGroups] = useState<TransactionGroup[]>([]);
    const [loading, setLoading] = useState(true);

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

    return (
        <TransactionContext.Provider
            value={{
                transactions,
                loading,
                groups,
                createTransactionGroup: (name, description, date) =>
                    groupService.createTransactionGroup(requireUserId(), name, description, date),
                addTransactionToGroup: (transactionId, groupId) =>
                    groupService.addTransactionToGroup(requireUserId(), transactionId, groupId),
                deleteTransactionGroup: (groupId) =>
                    groupService.deleteTransactionGroup(requireUserId(), groupId),
                addTransaction: (tx) =>
                    txService.addTransaction(requireUserId(), tx),
                transferMoney: (tx) =>
                    txService.transferMoney(requireUserId(), tx),
                editTransaction: (tx) =>
                    txService.editTransaction(requireUserId(), tx),
                removeTransaction: async (id) => {
                    if (!user || !id) return;
                    await txService.removeTransaction(user.uid, id);
                },
                clearAllWalletsBalances: () =>
                    adminService.clearAllWalletsBalances(requireUserId()),
                clearTransactions: () =>
                    adminService.clearTransactions(requireUserId()),
            }}
        >
            {children}
        </TransactionContext.Provider>
    );
};

export default TransactionContext;