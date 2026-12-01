
import {
    createContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import {
    collection,
    doc,
    onSnapshot,
    runTransaction as firestoreTransaction,
    writeBatch,
    getDocs,
    setDoc,
} from "firebase/firestore";

import { db } from "../firebase/firestore";
import { useAuth } from "./AuthContext";

import type {
    Transaction,
    TransactionGroup,
} from "../features/Transactions/types/transactionTypes";

type TransactionContextType = {
    transactions: Transaction[];
    loading: boolean;
    groups: TransactionGroup[];

    createTransactionGroup: (
        name: string,
        description?: string,
        date?: Date | string
    ) => Promise<string>;

    deleteTransactionGroup: (
        groupId: string
    ) => Promise<void>;

    addTransaction: (
        transaction: Transaction
    ) => Promise<void>;

    transferMoney: (
        transaction: Transaction
    ) => Promise<void>;

    editTransaction: (
        transaction: Transaction
    ) => Promise<void>;

    removeTransaction: (
        id: string
    ) => Promise<void>;

    clearAllWalletsBalances: () => Promise<void>;
    clearTransactions: () => Promise<void>;
};

export type TransactionProviderProps = {
    children: ReactNode;
};

const createReceiptId = () => {
    const date = new Date();

    const datePart = date
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");

    const randomPart = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

    return `RCPT-${datePart}-${randomPart}`;
};

const createTransactionId = () => {
    return crypto.randomUUID();
};

export const TransactionProvider = ({
    children,
}: TransactionProviderProps) => {
    const { user } = useAuth();

    const [transactions, setTransactions] =
        useState<Transaction[]>([]);

    const [loading, setLoading] =
        useState(true);

    // NEW: Transaction groups state.
    const [groups, setGroups] =
        useState<TransactionGroup[]>([]);

    /*
    ============================================================
    LOAD TRANSACTIONS
    ============================================================
    */

    useEffect(() => {
        if (!user) {
            setTransactions([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        const transactionsRef = collection(
            db,
            "users",
            user.uid,
            "transactions"
        );

        const unsubscribe = onSnapshot(
            transactionsRef,
            (snapshot) => {
                const transactionData: Transaction[] =
                    snapshot.docs.map((document) => ({
                        id: document.id,
                        ...(document.data() as Omit<
                            Transaction,
                            "id"
                        >),
                    }));

                setTransactions(transactionData);
                setLoading(false);
            },
            (error) => {
                console.error(
                    "Failed to load transactions:",
                    error
                );

                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user]);

    /*
    ============================================================
    NEW: LOAD TRANSACTION GROUPS
    ============================================================
    */

    useEffect(() => {
        if (!user) {
            setGroups([]);
            return;
        }

        const groupsRef = collection(
            db,
            "users",
            user.uid,
            "transactionGroups"
        );

        const unsubscribe = onSnapshot(
            groupsRef,
            (snapshot) => {
                const groupData: TransactionGroup[] =
                    snapshot.docs.map((document) => ({
                        id: document.id,
                        ...(document.data() as Omit<
                            TransactionGroup,
                            "id"
                        >),
                    }));

                setGroups(
                    groupData.sort(
                        (a, b) =>
                            new Date(b.date).getTime() -
                            new Date(a.date).getTime()
                    )
                );
            },
            (error) => {
                console.error(
                    "Failed to load transaction groups:",
                    error
                );
            }
        );

        return unsubscribe;
    }, [user]);

    /*
    ============================================================
    NEW: CREATE TRANSACTION GROUP
    ============================================================
    */

    const createTransactionGroup = async (
        name: string,
        description = "",
        date: Date | string = new Date().toISOString()
    ): Promise<string> => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        const cleanName = name.trim();

        if (!cleanName) {
            throw new Error(
                "Group name is required"
            );
        }

        const groupRef = doc(
            db,
            "users",
            user.uid,
            "transactionGroups",
            crypto.randomUUID()
        );

        const now = new Date().toISOString();

        await setDoc(groupRef, {
            name: cleanName,
            description: description.trim(),
            date,
            transactionIds: [],
            createdAt: now,
            updatedAt: now,
        });

        return groupRef.id;
    };

    /*
    ============================================================
    ADD INCOME / EXPENSE
    ============================================================
    */

    const addTransaction = async (
        transaction: Transaction
    ) => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        if (transaction.type === "transfer") {
            throw new Error(
                "Use transferMoney() for transfer transactions"
            );
        }

        if (transaction.amount <= 0) {
            throw new Error(
                "Transaction amount must be greater than zero"
            );
        }

        const transactionRef = doc(
            db,
            "users",
            user.uid,
            "transactions",
            transaction.id || createTransactionId()
        );

        const walletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            transaction.walletId
        );

        // NEW: Reference the group if this is a grouped transaction.
        const groupRef = transaction.groupId
            ? doc(
                db,
                "users",
                user.uid,
                "transactionGroups",
                transaction.groupId
            )
            : null;

        await firestoreTransaction(
            db,
            async (tx) => {
                const walletSnapshot =
                    await tx.get(walletRef);

                if (!walletSnapshot.exists()) {
                    throw new Error(
                        "Wallet not found"
                    );
                }

                // NEW: Read and validate the group.
                let groupTransactionIds: string[] | null = null;

                if (groupRef) {
                    const groupSnapshot =
                        await tx.get(groupRef);

                    if (!groupSnapshot.exists()) {
                        throw new Error(
                            "Transaction group not found"
                        );
                    }

                    groupTransactionIds = (
                        groupSnapshot.data().transactionIds ?? []
                    ) as string[];

                    if (groupTransactionIds.length >= 300) {
                        throw new Error(
                            "This group has reached its 300-transaction limit."
                        );
                    }
                }

                const wallet =
                    walletSnapshot.data();

                const balanceBefore =
                    Number(wallet.balance ?? 0);

                let balanceAfter =
                    balanceBefore;

                if (
                    transaction.type ===
                    "expense"
                ) {
                    if (
                        balanceBefore <
                        transaction.amount
                    ) {
                        throw new Error(
                            "Insufficient balance"
                        );
                    }

                    balanceAfter =
                        balanceBefore -
                        transaction.amount;
                }

                if (
                    transaction.type ===
                    "income"
                ) {
                    balanceAfter =
                        balanceBefore +
                        transaction.amount;
                }

                const receiptId =
                    transaction.receiptId ??
                    createReceiptId();

                tx.set(
                    transactionRef,
                    {
                        id:
                            transactionRef.id,

                        title:
                            transaction.title,

                        amount:
                            transaction.amount,

                        walletId:
                            transaction.walletId,

                        type:
                            transaction.type,

                        categoryId:
                            transaction.categoryId,

                        description:
                            transaction.description ??
                            "",

                        date:
                            transaction.date,

                        createdAt:
                            transaction.createdAt,

                        updatedAt:
                            new Date().toISOString(),

                        balanceBefore,

                        balanceAfter,

                        receiptId,

                        currency:
                            wallet.currency,

                        status:
                            transaction.status,

                        // NEW: Save the group ID when applicable.
                        ...(transaction.groupId
                            ? {
                                groupId: transaction.groupId,
                            }
                            : {}),
                    }
                );

                // NEW: Add the transaction ID to its group.
                if (groupRef && groupTransactionIds) {
                    tx.update(
                        groupRef,
                        {
                            transactionIds: [
                                ...groupTransactionIds,
                                transactionRef.id,
                            ],
                            updatedAt: new Date().toISOString(),
                        }
                    );
                }

                tx.update(
                    walletRef,
                    {
                        balance:
                            balanceAfter,
                    }
                );
            }
        );
    };

    /*
    ============================================================
    TRANSFER MONEY
    ============================================================
    */

    const transferMoney = async (
        transaction: Transaction
    ) => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        if (transaction.type !== "transfer") {
            throw new Error(
                "Invalid transaction type"
            );
        }

        if (!transaction.toWalletId) {
            throw new Error(
                "Destination wallet is required"
            );
        }

        if (
            transaction.walletId ===
            transaction.toWalletId
        ) {
            throw new Error(
                "Source and destination wallets must be different"
            );
        }

        if (transaction.amount <= 0) {
            throw new Error(
                "Transfer amount must be greater than zero"
            );
        }

        const sourceWalletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            transaction.walletId
        );

        const destinationWalletRef = doc(
            db,
            "users",
            user.uid,
            "wallets",
            transaction.toWalletId
        );

        const transactionRef = doc(
            db,
            "users",
            user.uid,
            "transactions",
            transaction.id || createTransactionId()
        );

        // NEW: Reference the group if this is a grouped transfer.
        const groupRef = transaction.groupId
            ? doc(
                db,
                "users",
                user.uid,
                "transactionGroups",
                transaction.groupId
            )
            : null;

        await firestoreTransaction(
            db,
            async (tx) => {
                const sourceSnapshot =
                    await tx.get(
                        sourceWalletRef
                    );

                const destinationSnapshot =
                    await tx.get(
                        destinationWalletRef
                    );

                if (!sourceSnapshot.exists()) {
                    throw new Error(
                        "Source wallet not found"
                    );
                }

                if (
                    !destinationSnapshot.exists()
                ) {
                    throw new Error(
                        "Destination wallet not found"
                    );
                }

                // NEW: Read and validate the group.
                let groupTransactionIds: string[] | null = null;

                if (groupRef) {
                    const groupSnapshot =
                        await tx.get(groupRef);

                    if (!groupSnapshot.exists()) {
                        throw new Error(
                            "Transaction group not found"
                        );
                    }

                    groupTransactionIds = (
                        groupSnapshot.data().transactionIds ?? []
                    ) as string[];

                    if (groupTransactionIds.length >= 300) {
                        throw new Error(
                            "This group has reached its 300-transaction limit."
                        );
                    }
                }

                const sourceWallet =
                    sourceSnapshot.data();

                const destinationWallet =
                    destinationSnapshot.data();

                /*
                ------------------------------------------------
                SAME CURRENCY ONLY
                ------------------------------------------------
                */

                if (
                    sourceWallet.currency !==
                    destinationWallet.currency
                ) {
                    throw new Error(
                        "Transfers are only allowed between wallets with the same currency"
                    );
                }

                const sourceBalanceBefore =
                    Number(
                        sourceWallet.balance ?? 0
                    );

                const destinationBalanceBefore =
                    Number(
                        destinationWallet.balance ?? 0
                    );

                if (
                    sourceBalanceBefore <
                    transaction.amount
                ) {
                    throw new Error(
                        "Insufficient balance"
                    );
                }

                const sourceBalanceAfter =
                    sourceBalanceBefore -
                    transaction.amount;

                const destinationBalanceAfter =
                    destinationBalanceBefore +
                    transaction.amount;

                const receiptId =
                    transaction.receiptId ??
                    createReceiptId();

                /*
                ------------------------------------------------
                CREATE TRANSFER RECORD
                ------------------------------------------------
                */

                tx.set(
                    transactionRef,
                    {
                        id:
                            transactionRef.id,

                        title:
                            transaction.title ||
                            "Transfer",

                        amount:
                            transaction.amount,

                        walletId:
                            transaction.walletId,

                        toWalletId:
                            transaction.toWalletId,

                        type:
                            "transfer",

                        categoryId:
                            transaction.categoryId,

                        description:
                            transaction.description ??
                            "",

                        date:
                            transaction.date,

                        createdAt:
                            transaction.createdAt,

                        updatedAt:
                            new Date().toISOString(),

                        /*
                        For a transfer, these represent
                        the SOURCE wallet.
                        */

                        balanceBefore:
                            sourceBalanceBefore,

                        balanceAfter:
                            sourceBalanceAfter,

                        receiptId,

                        currency:
                            sourceWallet.currency,

                        status:
                            transaction.status,

                        // NEW: Save the group ID when applicable.
                        ...(transaction.groupId
                            ? {
                                groupId: transaction.groupId,
                            }
                            : {}),
                    }
                );

                // NEW: Add the transfer ID to its group.
                if (groupRef && groupTransactionIds) {
                    tx.update(
                        groupRef,
                        {
                            transactionIds: [
                                ...groupTransactionIds,
                                transactionRef.id,
                            ],
                            updatedAt: new Date().toISOString(),
                        }
                    );
                }

                /*
                ------------------------------------------------
                UPDATE SOURCE
                ------------------------------------------------
                */

                tx.update(
                    sourceWalletRef,
                    {
                        balance:
                            sourceBalanceAfter,
                    }
                );

                /*
                ------------------------------------------------
                UPDATE DESTINATION
                ------------------------------------------------
                */

                tx.update(
                    destinationWalletRef,
                    {
                        balance:
                            destinationBalanceAfter,
                    }
                );
            }
        );
    };

    /*
    ============================================================
    EDIT TRANSACTION
    ============================================================
    */

    const editTransaction = async (
        updatedTransaction: Transaction
    ) => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        if (updatedTransaction.amount <= 0) {
            throw new Error(
                "Transaction amount must be greater than zero"
            );
        }

        const transactionRef = doc(
            db,
            "users",
            user.uid,
            "transactions",
            updatedTransaction.id
        );

        await firestoreTransaction(
            db,
            async (tx) => {
                /*
                ------------------------------------------------
                READ OLD TRANSACTION
                ------------------------------------------------
                */

                const oldSnapshot =
                    await tx.get(
                        transactionRef
                    );

                if (!oldSnapshot.exists()) {
                    throw new Error(
                        "Transaction not found"
                    );
                }

                const oldTransaction =
                    oldSnapshot.data() as Transaction;

                /*
                ------------------------------------------------
                RESTORE OLD TRANSACTION
                ------------------------------------------------
                */

                const walletBalances =
                    new Map<string, number>();

                const walletRefs =
                    new Map<string, ReturnType<typeof doc>>();

                const getWallet = async (
                    walletId: string
                ) => {
                    if (
                        walletBalances.has(
                            walletId
                        )
                    ) {
                        return walletBalances.get(
                            walletId
                        )!;
                    }

                    const ref = doc(
                        db,
                        "users",
                        user.uid,
                        "wallets",
                        walletId
                    );

                    const snapshot =
                        await tx.get(ref);

                    if (!snapshot.exists()) {
                        throw new Error(
                            "Wallet not found"
                        );
                    }

                    const balance =
                        Number(
                            snapshot.data()
                                .balance ?? 0
                        );

                    walletBalances.set(
                        walletId,
                        balance
                    );

                    walletRefs.set(
                        walletId,
                        ref
                    );

                    return balance;
                };

                /*
                =================================================
                OLD TRANSFER
                =================================================
                */

                if (
                    oldTransaction.type ===
                    "transfer"
                ) {
                    if (
                        !oldTransaction.toWalletId
                    ) {
                        throw new Error(
                            "Existing transfer is missing destination wallet"
                        );
                    }

                    const sourceBalance =
                        await getWallet(
                            oldTransaction.walletId
                        );

                    const destinationBalance =
                        await getWallet(
                            oldTransaction.toWalletId
                        );

                    walletBalances.set(
                        oldTransaction.walletId,
                        sourceBalance +
                        oldTransaction.amount
                    );

                    walletBalances.set(
                        oldTransaction.toWalletId,
                        destinationBalance -
                        oldTransaction.amount
                    );

                    if (
                        destinationBalance -
                        oldTransaction.amount <
                        0
                    ) {
                        throw new Error(
                            "Cannot edit this transfer because the destination wallet no longer has enough balance to reverse it"
                        );
                    }
                }

                /*
                =================================================
                OLD INCOME / EXPENSE
                =================================================
                */

                else {
                    const oldBalance =
                        await getWallet(
                            oldTransaction.walletId
                        );

                    let restoredBalance =
                        oldBalance;

                    if (
                        oldTransaction.type ===
                        "expense"
                    ) {
                        restoredBalance +=
                            oldTransaction.amount;
                    }

                    if (
                        oldTransaction.type ===
                        "income"
                    ) {
                        restoredBalance -=
                            oldTransaction.amount;
                    }

                    walletBalances.set(
                        oldTransaction.walletId,
                        restoredBalance
                    );
                }

                /*
                =================================================
                APPLY NEW TRANSACTION
                =================================================
                */

                if (
                    updatedTransaction.type ===
                    "transfer"
                ) {
                    if (
                        !updatedTransaction.toWalletId
                    ) {
                        throw new Error(
                            "Destination wallet is required"
                        );
                    }

                    if (
                        updatedTransaction.walletId ===
                        updatedTransaction.toWalletId
                    ) {
                        throw new Error(
                            "Source and destination wallets must be different"
                        );
                    }

                    await getWallet(
                        updatedTransaction.walletId
                    );

                    await getWallet(
                        updatedTransaction.toWalletId
                    );

                    const sourceRef =
                        walletRefs.get(
                            updatedTransaction.walletId
                        )!;

                    const destinationRef =
                        walletRefs.get(
                            updatedTransaction.toWalletId
                        )!;

                    /*
                    Read currencies.
                    */

                    const sourceSnapshot =
                        await tx.get(sourceRef);

                    const destinationSnapshot =
                        await tx.get(
                            destinationRef
                        );

                    if (
                        !sourceSnapshot.exists() ||
                        !destinationSnapshot.exists()
                    ) {
                        throw new Error(
                            "Wallet not found"
                        );
                    }

                    const sourceWallet =
                        sourceSnapshot.data();

                    const destinationWallet =
                        destinationSnapshot.data();

                    if (
                        sourceWallet.currency !==
                        destinationWallet.currency
                    ) {
                        throw new Error(
                            "Transfers are only allowed between wallets with the same currency"
                        );
                    }

                    const finalSourceBalance =
                        walletBalances.get(
                            updatedTransaction.walletId
                        )!;

                    const finalDestinationBalance =
                        walletBalances.get(
                            updatedTransaction.toWalletId
                        )!;

                    if (
                        finalSourceBalance <
                        updatedTransaction.amount
                    ) {
                        throw new Error(
                            "Insufficient balance"
                        );
                    }

                    const sourceBefore =
                        finalSourceBalance;

                    const sourceAfter =
                        sourceBefore -
                        updatedTransaction.amount;

                    const destinationAfter =
                        finalDestinationBalance +
                        updatedTransaction.amount;

                    walletBalances.set(
                        updatedTransaction.walletId,
                        sourceAfter
                    );

                    walletBalances.set(
                        updatedTransaction.toWalletId,
                        destinationAfter
                    );

                    /*
                    Update wallets.
                    */

                    for (
                        const [
                            walletId,
                            balance,
                        ] of walletBalances
                    ) {
                        const ref =
                            walletRefs.get(
                                walletId
                            );

                        if (ref) {
                            tx.update(
                                ref,
                                {
                                    balance,
                                }
                            );
                        }
                    }

                    /*
                    Update transaction.
                    */

                    tx.update(
                        transactionRef,
                        {
                            title:
                                updatedTransaction.title ||
                                "Transfer",

                            amount:
                                updatedTransaction.amount,

                            walletId:
                                updatedTransaction.walletId,

                            toWalletId:
                                updatedTransaction.toWalletId,

                            type:
                                "transfer",

                            categoryId:
                                updatedTransaction.categoryId,

                            description:
                                updatedTransaction.description ??
                                "",

                            date:
                                updatedTransaction.date,

                            updatedAt:
                                new Date().toISOString(),

                            balanceBefore:
                                sourceBefore,

                            balanceAfter:
                                sourceAfter,

                            currency:
                                sourceWallet.currency,

                            status:
                                updatedTransaction.status,
                        }
                    );

                    return;
                }

                /*
                =================================================
                NEW INCOME / EXPENSE
                =================================================
                */

                const newBalance =
                    await getWallet(
                        updatedTransaction.walletId
                    );

                const newWalletRef =
                    walletRefs.get(
                        updatedTransaction.walletId
                    )!;

                const newWalletSnapshot =
                    await tx.get(
                        newWalletRef
                    );

                if (
                    !newWalletSnapshot.exists()
                ) {
                    throw new Error(
                        "Wallet not found"
                    );
                }

                const newWallet =
                    newWalletSnapshot.data();

                let balanceBefore =
                    newBalance;

                let balanceAfter =
                    newBalance;

                /*
                If changing to a different wallet,
                the restored balance already exists
                in walletBalances.
                */

                if (
                    updatedTransaction.type ===
                    "expense"
                ) {
                    if (
                        balanceBefore <
                        updatedTransaction.amount
                    ) {
                        throw new Error(
                            "Insufficient balance"
                        );
                    }

                    balanceAfter =
                        balanceBefore -
                        updatedTransaction.amount;
                }

                if (
                    updatedTransaction.type ===
                    "income"
                ) {
                    balanceAfter =
                        balanceBefore +
                        updatedTransaction.amount;
                }

                walletBalances.set(
                    updatedTransaction.walletId,
                    balanceAfter
                );

                /*
                Update every affected wallet.
                */

                for (
                    const [
                        walletId,
                        balance,
                    ] of walletBalances
                ) {
                    const ref =
                        walletRefs.get(
                            walletId
                        );

                    if (ref) {
                        tx.update(
                            ref,
                            {
                                balance,
                            }
                        );
                    }
                }

                /*
                Update transaction.
                */

                tx.update(
                    transactionRef,
                    {
                        title:
                            updatedTransaction.title,

                        amount:
                            updatedTransaction.amount,

                        walletId:
                            updatedTransaction.walletId,

                        toWalletId:
                            null,

                        type:
                            updatedTransaction.type,

                        categoryId:
                            updatedTransaction.categoryId,

                        description:
                            updatedTransaction.description ??
                            "",

                        date:
                            updatedTransaction.date,

                        updatedAt:
                            new Date().toISOString(),

                        balanceBefore,

                        balanceAfter,

                        currency:
                            newWallet.currency,

                        status:
                            updatedTransaction.status,
                    }
                );
            }
        );
    };

    /*
    ============================================================
    NEW: DELETE TRANSACTION GROUP
    ============================================================
    */

    const deleteTransactionGroup = async (
        groupId: string
    ): Promise<void> => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        if (!groupId) {
            throw new Error(
                "Group ID is required"
            );
        }

        const groupRef = doc(
            db,
            "users",
            user.uid,
            "transactionGroups",
            groupId
        );

        await firestoreTransaction(
            db,
            async (tx) => {
                // Read group.
                const groupSnapshot =
                    await tx.get(groupRef);

                if (!groupSnapshot.exists()) {
                    throw new Error(
                        "Transaction group not found"
                    );
                }

                const transactionIds = (
                    groupSnapshot.data().transactionIds ?? []
                ) as string[];

                if (transactionIds.length > 300) {
                    throw new Error(
                        "This group is too large to delete safely in one operation."
                    );
                }

                // Read all group transactions.
                const transactionRefs = transactionIds.map(
                    (id) =>
                        doc(
                            db,
                            "users",
                            user.uid,
                            "transactions",
                            id
                        )
                );

                const transactionSnapshots =
                    await Promise.all(
                        transactionRefs.map((ref) =>
                            tx.get(ref)
                        )
                    );

                const transactionsToDelete =
                    transactionSnapshots.map(
                        (snapshot, index) => {
                            if (!snapshot.exists()) {
                                throw new Error(
                                    "A transaction in this group could not be found. No data was deleted."
                                );
                            }

                            return {
                                ref: transactionRefs[index],
                                data: snapshot.data() as Transaction,
                            };
                        }
                    );

                // Collect affected wallets.
                const walletIds = new Set<string>();

                for (const { data } of transactionsToDelete) {
                    if (data.groupId !== groupId) {
                        throw new Error(
                            "A transaction in this group has an invalid group ID. Deletion stopped."
                        );
                    }

                    walletIds.add(data.walletId);

                    if (data.type === "transfer") {
                        if (!data.toWalletId) {
                            throw new Error(
                                "A transfer in this group is missing its destination wallet."
                            );
                        }

                        walletIds.add(data.toWalletId);
                    }
                }

                // Check Firestore's 500-write limit.
                if (
                    transactionIds.length +
                    walletIds.size +
                    1 > 500
                ) {
                    throw new Error(
                        "This group affects too many records to delete atomically."
                    );
                }

                // Read all affected wallets.
                const walletRefs = new Map(
                    [...walletIds].map((walletId) => [
                        walletId,
                        doc(
                            db,
                            "users",
                            user.uid,
                            "wallets",
                            walletId
                        ),
                    ])
                );

                const walletSnapshots =
                    await Promise.all(
                        [...walletRefs.values()].map((ref) =>
                            tx.get(ref)
                        )
                    );

                const balances = new Map<string, number>();

                [...walletRefs.keys()].forEach(
                    (walletId, index) => {
                        const snapshot = walletSnapshots[index];

                        if (!snapshot.exists()) {
                            throw new Error(
                                "A wallet used by this group no longer exists. No data was deleted."
                            );
                        }

                        balances.set(
                            walletId,
                            Number(
                                snapshot.data().balance ?? 0
                            )
                        );
                    }
                );

                // Reverse each transaction's wallet effect.
                for (const { data } of transactionsToDelete) {
                    if (data.type === "expense") {
                        balances.set(
                            data.walletId,
                            balances.get(data.walletId)! +
                            data.amount
                        );
                    } else if (data.type === "income") {
                        balances.set(
                            data.walletId,
                            balances.get(data.walletId)! -
                            data.amount
                        );
                    } else if (data.type === "transfer") {
                        const destinationId = data.toWalletId!;

                        balances.set(
                            data.walletId,
                            balances.get(data.walletId)! +
                            data.amount
                        );

                        balances.set(
                            destinationId,
                            balances.get(destinationId)! -
                            data.amount
                        );
                    }
                }

                // Prevent negative balances after reversal.
                for (const balance of balances.values()) {
                    if (balance < 0) {
                        throw new Error(
                            "This group cannot be deleted because reversing its transactions would make a wallet balance negative."
                        );
                    }
                }

                // All reads are complete. Apply changes atomically.
                for (const [walletId, balance] of balances) {
                    tx.update(
                        walletRefs.get(walletId)!,
                        {
                            balance,
                        }
                    );
                }

                for (const { ref } of transactionsToDelete) {
                    tx.delete(ref);
                }

                tx.delete(groupRef);
            }
        );
    };

    /*
    ============================================================
    DELETE TRANSACTION
    ============================================================
    */

    const removeTransaction = async (
        id: string
    ) => {
        if (!user || !id) return;

        const transactionRef = doc(
            db,
            "users",
            user.uid,
            "transactions",
            id
        );

        await firestoreTransaction(
            db,
            async (tx) => {
                const snapshot =
                    await tx.get(
                        transactionRef
                    );

                if (!snapshot.exists()) {
                    throw new Error(
                        "Transaction not found"
                    );
                }

                const transaction =
                    snapshot.data() as Transaction;

                // NEW: Read the group if this transaction belongs to one.
                let groupRef:
                    | ReturnType<typeof doc>
                    | null = null;

                let groupTransactionIds: string[] | null = null;

                if (transaction.groupId) {
                    groupRef = doc(
                        db,
                        "users",
                        user.uid,
                        "transactionGroups",
                        transaction.groupId
                    );

                    const groupSnapshot =
                        await tx.get(groupRef);

                    if (!groupSnapshot.exists()) {
                        throw new Error(
                            "The transaction's group could not be found. Nothing was deleted."
                        );
                    }

                    groupTransactionIds = (
                        groupSnapshot.data().transactionIds ?? []
                    ) as string[];
                }

                /*
                =================================================
                DELETE TRANSFER
                =================================================
                */

                if (
                    transaction.type ===
                    "transfer"
                ) {
                    if (
                        !transaction.toWalletId
                    ) {
                        throw new Error(
                            "Transfer destination wallet is missing"
                        );
                    }

                    const sourceWalletRef =
                        doc(
                            db,
                            "users",
                            user.uid,
                            "wallets",
                            transaction.walletId
                        );

                    const destinationWalletRef =
                        doc(
                            db,
                            "users",
                            user.uid,
                            "wallets",
                            transaction.toWalletId
                        );

                    const sourceSnapshot =
                        await tx.get(
                            sourceWalletRef
                        );

                    const destinationSnapshot =
                        await tx.get(
                            destinationWalletRef
                        );

                    if (
                        !sourceSnapshot.exists() ||
                        !destinationSnapshot.exists()
                    ) {
                        throw new Error(
                            "Wallet not found"
                        );
                    }

                    const sourceWallet =
                        sourceSnapshot.data();

                    const destinationWallet =
                        destinationSnapshot.data();

                    const restoredSourceBalance =
                        Number(
                            sourceWallet.balance ?? 0
                        ) +
                        transaction.amount;

                    const restoredDestinationBalance =
                        Number(
                            destinationWallet.balance ?? 0
                        ) -
                        transaction.amount;

                    if (
                        restoredDestinationBalance <
                        0
                    ) {
                        throw new Error(
                            "Cannot delete this transfer because the destination wallet no longer has enough balance to reverse it"
                        );
                    }

                    tx.update(
                        sourceWalletRef,
                        {
                            balance:
                                restoredSourceBalance,
                        }
                    );

                    tx.update(
                        destinationWalletRef,
                        {
                            balance:
                                restoredDestinationBalance,
                        }
                    );

                    tx.delete(
                        transactionRef
                    );

                    // NEW: Remove this transaction ID from its group.
                    if (groupRef && groupTransactionIds) {
                        tx.update(
                            groupRef,
                            {
                                transactionIds:
                                    groupTransactionIds.filter(
                                        (transactionId) =>
                                            transactionId !== id
                                    ),
                                updatedAt:
                                    new Date().toISOString(),
                            }
                        );
                    }

                    return;
                }

                /*
                =================================================
                DELETE INCOME / EXPENSE
                =================================================
                */

                const walletRef = doc(
                    db,
                    "users",
                    user.uid,
                    "wallets",
                    transaction.walletId
                );

                const walletSnapshot =
                    await tx.get(walletRef);

                if (!walletSnapshot.exists()) {
                    throw new Error(
                        "Wallet not found"
                    );
                }

                const wallet =
                    walletSnapshot.data();

                let restoredBalance =
                    Number(
                        wallet.balance ?? 0
                    );

                if (
                    transaction.type ===
                    "expense"
                ) {
                    restoredBalance +=
                        transaction.amount;
                }

                if (
                    transaction.type ===
                    "income"
                ) {
                    restoredBalance -=
                        transaction.amount;
                }

                tx.update(
                    walletRef,
                    {
                        balance:
                            restoredBalance,
                    }
                );

                tx.delete(
                    transactionRef
                );

                // NEW: Remove this transaction ID from its group.
                if (groupRef && groupTransactionIds) {
                    tx.update(
                        groupRef,
                        {
                            transactionIds:
                                groupTransactionIds.filter(
                                    (transactionId) =>
                                        transactionId !== id
                                ),
                            updatedAt:
                                new Date().toISOString(),
                        }
                    );
                }
            }
        );
    };

    /*
    ============================================================
    CLEAR ALL WALLETS BALANCES
    ============================================================
    */

    const clearAllWalletsBalances = async (): Promise<void> => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        const walletsRef = collection(
            db,
            "users",
            user.uid,
            "wallets"
        );

        const walletsSnapshot =
            await getDocs(walletsRef);

        if (walletsSnapshot.empty) {
            return;
        }

        const batch = writeBatch(db);

        walletsSnapshot.forEach((walletDoc) => {
            batch.update(
                walletDoc.ref,
                {
                    balance: 0,
                }
            );
        });

        await batch.commit();
    };

    /*
    ============================================================
    CLEAR TRANSACTIONS AND GROUPS
    ============================================================
    */

    const clearTransactions = async (): Promise<void> => {
        if (!user) {
            throw new Error(
                "User is not authenticated"
            );
        }

        const transactionsRef = collection(
            db,
            "users",
            user.uid,
            "transactions"
        );

        const groupsRef = collection(
            db,
            "users",
            user.uid,
            "transactionGroups"
        );

        const [
            transactionSnapshot,
            groupSnapshot,
        ] = await Promise.all([
            getDocs(transactionsRef),
            getDocs(groupsRef),
        ]);

        const refs = [
            ...transactionSnapshot.docs.map(
                (item) => item.ref
            ),
            ...groupSnapshot.docs.map(
                (item) => item.ref
            ),
        ];

        for (
            let index = 0;
            index < refs.length;
            index += 500
        ) {
            const batch = writeBatch(db);

            refs
                .slice(index, index + 500)
                .forEach((ref) => {
                    batch.delete(ref);
                });

            await batch.commit();
        }
    };

    /*
    ============================================================
    CONTEXT PROVIDER
    ============================================================
    */

    return (
        <TransactionContext.Provider
            value={{
                transactions,
                loading,
                groups,

                createTransactionGroup,
                deleteTransactionGroup,

                addTransaction,
                transferMoney,
                editTransaction,
                removeTransaction,

                clearAllWalletsBalances,
                clearTransactions,
            }}
        >
            {children}
        </TransactionContext.Provider>
    );
};

const TransactionContext =
    createContext<TransactionContextType | null>(
        null
    );

export default TransactionContext;
