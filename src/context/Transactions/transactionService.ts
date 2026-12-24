import { runTransaction as firestoreTransaction } from "firebase/firestore";
import { db } from "../../firebase/firestore";
import type { Transaction } from "../../features/Transactions/types/transactionTypes";
import {
    createReceiptId,
    createTransactionId,
    MAX_GROUP_TRANSACTIONS,
    userRefs,
} from "./transactionHelpers";


// Add Transaction
export const addTransaction = async (
    userId: string,
    transaction: Transaction
): Promise<void> => {
    if (transaction.type === "transfer") {
        throw new Error("Use transferMoney() for transfer transactions");
    }
    if (transaction.amount <= 0) {
        throw new Error("Transaction amount must be greater than zero");
    }

    const refs = userRefs(userId);
    const transactionRef = refs.transaction(transaction.id || createTransactionId());
    const walletRef = refs.wallet(transaction.walletId);
    const groupRef = transaction.groupId ? refs.group(transaction.groupId) : null;

    await firestoreTransaction(db, async (tx) => {
        const existingTransaction = await tx.get(transactionRef);
        if (existingTransaction.exists()) return;

        const walletSnapshot = await tx.get(walletRef);
        if (!walletSnapshot.exists()) throw new Error("Wallet not found");

        let groupTransactionIds: string[] | null = null;
        if (groupRef) {
            const groupSnapshot = await tx.get(groupRef);
            if (!groupSnapshot.exists()) throw new Error("Transaction group not found");

            groupTransactionIds = (groupSnapshot.data().transactionIds ?? []) as string[];
            if (groupTransactionIds.length >= MAX_GROUP_TRANSACTIONS) {
                throw new Error(`This group has reached its ${MAX_GROUP_TRANSACTIONS}-transaction limit.`);
            }
        }

        const wallet = walletSnapshot.data();
        const balanceBefore = Number(wallet.balance ?? 0);
        let balanceAfter = balanceBefore;

        if (transaction.type === "expense") {
            if (balanceBefore < transaction.amount) throw new Error("Insufficient balance");
            balanceAfter = balanceBefore - transaction.amount;
        } else if (transaction.type === "income") {
            balanceAfter = balanceBefore + transaction.amount;
        }

        tx.set(transactionRef, {
            id: transactionRef.id,
            title: transaction.title,
            amount: transaction.amount,
            walletId: transaction.walletId,
            type: transaction.type,
            categoryId: transaction.categoryId,
            description: transaction.description ?? "",
            date: transaction.date,
            createdAt: transaction.createdAt,
            updatedAt: new Date().toISOString(),
            balanceBefore,
            balanceAfter,
            receiptId: transaction.receiptId ?? createReceiptId(),
            currency: wallet.currency,
            status: transaction.status,
            ...(transaction.groupId ? { groupId: transaction.groupId } : {}),
        });

        if (groupRef && groupTransactionIds) {
            tx.update(groupRef, {
                transactionIds: [...groupTransactionIds, transactionRef.id],
                updatedAt: new Date().toISOString(),
            });
        }

        tx.update(walletRef, { balance: balanceAfter });
    });
};

// Transfer Money
export const transferMoney = async (
    userId: string,
    transaction: Transaction
): Promise<void> => {
    if (transaction.type !== "transfer") throw new Error("Invalid transaction type");
    if (!transaction.toWalletId) throw new Error("Destination wallet is required");
    if (transaction.walletId === transaction.toWalletId) {
        throw new Error("Source and destination wallets must be different");
    }
    if (transaction.amount <= 0) {
        throw new Error("Transfer amount must be greater than zero");
    }

    const refs = userRefs(userId);
    const sourceWalletRef = refs.wallet(transaction.walletId);
    const destinationWalletRef = refs.wallet(transaction.toWalletId);
    const transactionRef = refs.transaction(transaction.id || createTransactionId());
    const groupRef = transaction.groupId ? refs.group(transaction.groupId) : null;

    await firestoreTransaction(db, async (tx) => {
        const existingTransaction = await tx.get(transactionRef);
        if (existingTransaction.exists()) return;

        const [sourceSnapshot, destinationSnapshot] = await Promise.all([
            tx.get(sourceWalletRef),
            tx.get(destinationWalletRef),
        ]);

        if (!sourceSnapshot.exists()) throw new Error("Source wallet not found");
        if (!destinationSnapshot.exists()) throw new Error("Destination wallet not found");

        let groupTransactionIds: string[] | null = null;
        if (groupRef) {
            const groupSnapshot = await tx.get(groupRef);
            if (!groupSnapshot.exists()) throw new Error("Transaction group not found");

            groupTransactionIds = (groupSnapshot.data().transactionIds ?? []) as string[];
            if (groupTransactionIds.length >= MAX_GROUP_TRANSACTIONS) {
                throw new Error(`This group has reached its ${MAX_GROUP_TRANSACTIONS}-transaction limit.`);
            }
        }

        const sourceWallet = sourceSnapshot.data();
        const destinationWallet = destinationSnapshot.data();

        if (sourceWallet.currency !== destinationWallet.currency) {
            throw new Error("Transfers are only allowed between wallets with the same currency");
        }

        const sourceBalanceBefore = Number(sourceWallet.balance ?? 0);
        const destinationBalanceBefore = Number(destinationWallet.balance ?? 0);

        if (sourceBalanceBefore < transaction.amount) {
            throw new Error("Insufficient balance");
        }

        const sourceBalanceAfter = sourceBalanceBefore - transaction.amount;
        const destinationBalanceAfter = destinationBalanceBefore + transaction.amount;

        tx.set(transactionRef, {
            id: transactionRef.id,
            title: transaction.title || "Transfer",
            amount: transaction.amount,
            walletId: transaction.walletId,
            toWalletId: transaction.toWalletId,
            type: "transfer",
            categoryId: transaction.categoryId,
            description: transaction.description ?? "",
            date: transaction.date,
            createdAt: transaction.createdAt,
            updatedAt: new Date().toISOString(),
            balanceBefore: sourceBalanceBefore,
            balanceAfter: sourceBalanceAfter,
            receiptId: transaction.receiptId ?? createReceiptId(),
            currency: sourceWallet.currency,
            status: transaction.status,
            ...(transaction.groupId ? { groupId: transaction.groupId } : {}),
        });

        if (groupRef && groupTransactionIds) {
            tx.update(groupRef, {
                transactionIds: [...groupTransactionIds, transactionRef.id],
                updatedAt: new Date().toISOString(),
            });
        }

        tx.update(sourceWalletRef, { balance: sourceBalanceAfter });
        tx.update(destinationWalletRef, { balance: destinationBalanceAfter });
    });
};

export const editTransaction = async (
    userId: string,
    updatedTransaction: Transaction
): Promise<void> => {
    if (updatedTransaction.amount <= 0) {
        throw new Error("Transaction amount must be greater than zero");
    }

    const refs = userRefs(userId);
    const transactionRef = refs.transaction(updatedTransaction.id);

    await firestoreTransaction(db, async (tx) => {
        const oldSnapshot = await tx.get(transactionRef);
        if (!oldSnapshot.exists()) throw new Error("Transaction not found");

        const oldTransaction = oldSnapshot.data() as Transaction;
        const walletBalances = new Map<string, number>();
        const walletRefs = new Map<string, ReturnType<typeof refs.wallet>>();

        const getWallet = async (walletId: string) => {
            if (walletBalances.has(walletId)) return walletBalances.get(walletId)!;

            const ref = refs.wallet(walletId);
            const snapshot = await tx.get(ref);
            if (!snapshot.exists()) throw new Error("Wallet not found");

            const balance = Number(snapshot.data().balance ?? 0);
            walletBalances.set(walletId, balance);
            walletRefs.set(walletId, ref);
            return balance;
        };

        if (oldTransaction.type === "transfer") {
            if (!oldTransaction.toWalletId) {
                throw new Error("Existing transfer is missing destination wallet");
            }
            const sourceBalance = await getWallet(oldTransaction.walletId);
            const destinationBalance = await getWallet(oldTransaction.toWalletId);

            if (destinationBalance - oldTransaction.amount < 0) {
                throw new Error(
                    "Cannot edit this transfer because the destination wallet no longer has enough balance to reverse it"
                );
            }

            walletBalances.set(oldTransaction.walletId, sourceBalance + oldTransaction.amount);
            walletBalances.set(oldTransaction.toWalletId, destinationBalance - oldTransaction.amount);
        } else {
            const oldBalance = await getWallet(oldTransaction.walletId);
            const restored =
                oldTransaction.type === "expense"
                    ? oldBalance + oldTransaction.amount
                    : oldBalance - oldTransaction.amount;
            walletBalances.set(oldTransaction.walletId, restored);
        }

        if (updatedTransaction.type === "transfer") {
            if (!updatedTransaction.toWalletId) throw new Error("Destination wallet is required");
            if (updatedTransaction.walletId === updatedTransaction.toWalletId) {
                throw new Error("Source and destination wallets must be different");
            }

            await getWallet(updatedTransaction.walletId);
            await getWallet(updatedTransaction.toWalletId);

            const [sourceSnapshot, destinationSnapshot] = await Promise.all([
                tx.get(walletRefs.get(updatedTransaction.walletId)!),
                tx.get(walletRefs.get(updatedTransaction.toWalletId)!),
            ]);

            if (!sourceSnapshot.exists() || !destinationSnapshot.exists()) {
                throw new Error("Wallet not found");
            }

            const sourceWallet = sourceSnapshot.data();
            const destinationWallet = destinationSnapshot.data();

            if (sourceWallet.currency !== destinationWallet.currency) {
                throw new Error("Transfers are only allowed between wallets with the same currency");
            }

            const sourceBefore = walletBalances.get(updatedTransaction.walletId)!;
            const destinationBefore = walletBalances.get(updatedTransaction.toWalletId)!;

            if (sourceBefore < updatedTransaction.amount) throw new Error("Insufficient balance");

            const sourceAfter = sourceBefore - updatedTransaction.amount;
            walletBalances.set(updatedTransaction.walletId, sourceAfter);
            walletBalances.set(updatedTransaction.toWalletId, destinationBefore + updatedTransaction.amount);

            for (const [wId, balance] of walletBalances) {
                const ref = walletRefs.get(wId);
                if (ref) tx.update(ref, { balance });
            }

            tx.update(transactionRef, {
                title: updatedTransaction.title || "Transfer",
                amount: updatedTransaction.amount,
                walletId: updatedTransaction.walletId,
                toWalletId: updatedTransaction.toWalletId,
                type: "transfer",
                categoryId: updatedTransaction.categoryId,
                description: updatedTransaction.description ?? "",
                date: updatedTransaction.date,
                updatedAt: new Date().toISOString(),
                balanceBefore: sourceBefore,
                balanceAfter: sourceAfter,
                currency: sourceWallet.currency,
                status: updatedTransaction.status,
            });
            return;
        }

        const balanceBefore = await getWallet(updatedTransaction.walletId);
        const newWalletSnapshot = await tx.get(walletRefs.get(updatedTransaction.walletId)!);
        if (!newWalletSnapshot.exists()) throw new Error("Wallet not found");

        let balanceAfter = balanceBefore;
        if (updatedTransaction.type === "expense") {
            if (balanceBefore < updatedTransaction.amount) throw new Error("Insufficient balance");
            balanceAfter = balanceBefore - updatedTransaction.amount;
        } else if (updatedTransaction.type === "income") {
            balanceAfter = balanceBefore + updatedTransaction.amount;
        }

        walletBalances.set(updatedTransaction.walletId, balanceAfter);

        for (const [wId, balance] of walletBalances) {
            const ref = walletRefs.get(wId);
            if (ref) tx.update(ref, { balance });
        }

        tx.update(transactionRef, {
            title: updatedTransaction.title,
            amount: updatedTransaction.amount,
            walletId: updatedTransaction.walletId,
            toWalletId: null,
            type: updatedTransaction.type,
            categoryId: updatedTransaction.categoryId,
            description: updatedTransaction.description ?? "",
            date: updatedTransaction.date,
            updatedAt: new Date().toISOString(),
            balanceBefore,
            balanceAfter,
            currency: newWalletSnapshot.data().currency,
            status: updatedTransaction.status,
        });
    });
};

export const removeTransaction = async (
    userId: string,
    id: string
): Promise<void> => {
    if (!id) return;

    const refs = userRefs(userId);
    const transactionRef = refs.transaction(id);

    await firestoreTransaction(db, async (tx) => {
        const snapshot = await tx.get(transactionRef);
        if (!snapshot.exists()) throw new Error("Transaction not found");

        const transaction = snapshot.data() as Transaction;
        let groupRef: ReturnType<typeof refs.group> | null = null;
        let groupTransactionIds: string[] | null = null;

        if (transaction.groupId) {
            groupRef = refs.group(transaction.groupId);
            const groupSnapshot = await tx.get(groupRef);
            if (!groupSnapshot.exists()) {
                throw new Error("The transaction's group could not be found. Nothing was deleted.");
            }
            groupTransactionIds = (groupSnapshot.data().transactionIds ?? []) as string[];
        }

        if (transaction.type === "transfer") {
            if (!transaction.toWalletId) {
                throw new Error("Transfer destination wallet is missing");
            }

            const sourceWalletRef = refs.wallet(transaction.walletId);
            const destinationWalletRef = refs.wallet(transaction.toWalletId);

            const [sourceSnapshot, destinationSnapshot] = await Promise.all([
                tx.get(sourceWalletRef),
                tx.get(destinationWalletRef),
            ]);

            if (!sourceSnapshot.exists() || !destinationSnapshot.exists()) {
                throw new Error("Wallet not found");
            }

            const restoredSource = Number(sourceSnapshot.data().balance ?? 0) + transaction.amount;
            const restoredDest = Number(destinationSnapshot.data().balance ?? 0) - transaction.amount;

            if (restoredDest < 0) {
                throw new Error(
                    "Cannot delete this transfer because the destination wallet no longer has enough balance to reverse it"
                );
            }

            tx.update(sourceWalletRef, { balance: restoredSource });
            tx.update(destinationWalletRef, { balance: restoredDest });
        } else {
            const walletRef = refs.wallet(transaction.walletId);
            const walletSnapshot = await tx.get(walletRef);
            if (!walletSnapshot.exists()) throw new Error("Wallet not found");

            let restoredBalance = Number(walletSnapshot.data().balance ?? 0);
            if (transaction.type === "expense") restoredBalance += transaction.amount;
            if (transaction.type === "income") restoredBalance -= transaction.amount;

            tx.update(walletRef, { balance: restoredBalance });
        }

        tx.delete(transactionRef);

        if (groupRef && groupTransactionIds) {
            tx.update(groupRef, {
                transactionIds: groupTransactionIds.filter((txId) => txId !== id),
                updatedAt: new Date().toISOString(),
            });
        }
    });
};