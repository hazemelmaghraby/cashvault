import { runTransaction as firestoreTransaction, setDoc } from "firebase/firestore";
import { db } from "../../firebase/firestore";
import type { Transaction } from "../../features/Transactions/types/transactionTypes";
import {
    FIRESTORE_BATCH_LIMIT,
    MAX_GROUP_TRANSACTIONS,
    userRefs,
} from "./transactionHelpers";

export const createTransactionGroup = async (
    userId: string,
    name: string,
    description = "",
    date: Date | string = new Date().toISOString()
): Promise<string> => {
    const cleanName = name.trim();
    if (!cleanName) throw new Error("Group name is required");

    const refs = userRefs(userId);
    const groupRef = refs.group(crypto.randomUUID());
    const now = new Date();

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

export const addTransactionToGroup = async (
    userId: string,
    transactionId: string,
    groupId: string
): Promise<void> => {
    if (!transactionId) throw new Error("Transaction ID is required");
    if (!groupId) throw new Error("Group ID is required");

    const refs = userRefs(userId);
    const transactionRef = refs.transaction(transactionId);
    const groupRef = refs.group(groupId);

    await firestoreTransaction(db, async (tx) => {
        const [transactionSnapshot, groupSnapshot] = await Promise.all([
            tx.get(transactionRef),
            tx.get(groupRef),
        ]);

        if (!transactionSnapshot.exists()) throw new Error("Transaction not found");
        if (!groupSnapshot.exists()) throw new Error("Transaction group not found");

        const transaction = transactionSnapshot.data() as Transaction;
        if (transaction.groupId && transaction.groupId !== groupId) {
            throw new Error("This transaction already belongs to another group");
        }

        const transactionIds = (groupSnapshot.data().transactionIds ?? []) as string[];
        const alreadyInGroup = transactionIds.includes(transactionId);
        if (!alreadyInGroup && transactionIds.length >= MAX_GROUP_TRANSACTIONS) {
            throw new Error(`This group has reached its ${MAX_GROUP_TRANSACTIONS}-transaction limit.`);
        }

        const now = new Date().toISOString();
        tx.update(transactionRef, { groupId, updatedAt: now });

        if (!alreadyInGroup) {
            tx.update(groupRef, {
                transactionIds: [...transactionIds, transactionId],
                updatedAt: now,
            });
        }
    });
};

export const deleteTransactionGroup = async (
    userId: string,
    groupId: string
): Promise<void> => {
    if (!groupId) throw new Error("Group ID is required");

    const refs = userRefs(userId);
    const groupRef = refs.group(groupId);

    await firestoreTransaction(db, async (tx) => {
        const groupSnapshot = await tx.get(groupRef);
        if (!groupSnapshot.exists()) throw new Error("Transaction group not found");

        const transactionIds = (groupSnapshot.data().transactionIds ?? []) as string[];
        if (transactionIds.length > MAX_GROUP_TRANSACTIONS) {
            throw new Error("This group is too large to delete safely in one operation.");
        }

        const transactionRefs = transactionIds.map((id) => refs.transaction(id));
        const transactionSnapshots = await Promise.all(
            transactionRefs.map((ref) => tx.get(ref))
        );

        const transactionsToDelete = transactionSnapshots.map((snapshot, index) => {
            if (!snapshot.exists()) {
                throw new Error("A transaction in this group could not be found. No data was deleted.");
            }
            return {
                ref: transactionRefs[index],
                data: snapshot.data() as Transaction,
            };
        });

        const walletIds = new Set<string>();
        for (const { data } of transactionsToDelete) {
            if (data.groupId !== groupId) {
                throw new Error("A transaction in this group has an invalid group ID. Deletion stopped.");
            }
            walletIds.add(data.walletId);
            if (data.type === "transfer") {
                if (!data.toWalletId) {
                    throw new Error("A transfer in this group is missing its destination wallet.");
                }
                walletIds.add(data.toWalletId);
            }
        }

        if (transactionIds.length + walletIds.size + 1 > FIRESTORE_BATCH_LIMIT) {
            throw new Error("This group affects too many records to delete atomically.");
        }

        const walletRefs = new Map([...walletIds].map((wId) => [wId, refs.wallet(wId)]));
        const walletSnapshots = await Promise.all(
            [...walletRefs.values()].map((ref) => tx.get(ref))
        );

        const balances = new Map<string, number>();
        [...walletRefs.keys()].forEach((wId, index) => {
            const snapshot = walletSnapshots[index];
            if (!snapshot.exists()) {
                throw new Error("A wallet used by this group no longer exists. No data was deleted.");
            }
            balances.set(wId, Number(snapshot.data().balance ?? 0));
        });

        for (const { data } of transactionsToDelete) {
            if (data.type === "expense") {
                balances.set(data.walletId, balances.get(data.walletId)! + data.amount);
            } else if (data.type === "income") {
                balances.set(data.walletId, balances.get(data.walletId)! - data.amount);
            } else if (data.type === "transfer") {
                balances.set(data.walletId, balances.get(data.walletId)! + data.amount);
                balances.set(data.toWalletId!, balances.get(data.toWalletId!)! - data.amount);
            }
        }

        for (const balance of balances.values()) {
            if (balance < 0) {
                throw new Error(
                    "This group cannot be deleted because reversing its transactions would make a wallet balance negative."
                );
            }
        }

        for (const [wId, balance] of balances) {
            tx.update(walletRefs.get(wId)!, { balance });
        }

        for (const { ref } of transactionsToDelete) {
            tx.delete(ref);
        }

        tx.delete(groupRef);
    });
};