import { collection, doc } from "firebase/firestore";
import { db } from "../../firebase/firestore";

export const MAX_GROUP_TRANSACTIONS = 300;
export const FIRESTORE_BATCH_LIMIT = 500;

export const createReceiptId = (): string => {
    const datePart = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");

    const randomPart = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

    return `RCPT-${datePart}-${randomPart}`;
};

export const createTransactionId = (): string => crypto.randomUUID();

export const userRefs = (userId: string) => ({
    transactions: () => collection(db, "users", userId, "transactions"),
    transaction: (id: string) => doc(db, "users", userId, "transactions", id),

    groups: () => collection(db, "users", userId, "transactionGroups"),
    group: (id: string) => doc(db, "users", userId, "transactionGroups", id),

    wallets: () => collection(db, "users", userId, "wallets"),
    wallet: (id: string) => doc(db, "users", userId, "wallets", id),
});
