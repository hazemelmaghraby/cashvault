import { getDocsFromServer, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firestore";
import { requireServerConnection } from "../../firebase/requireServerConnection";
import { FIRESTORE_BATCH_LIMIT, userRefs } from "./transactionHelpers";

export const clearAllWalletsBalances = async (userId: string): Promise<void> => {
    await requireServerConnection(userId);
    const walletsSnapshot = await getDocsFromServer(userRefs(userId).wallets());
    if (walletsSnapshot.empty) return;

    const batch = writeBatch(db);
    walletsSnapshot.forEach((walletDoc) => {
        batch.update(walletDoc.ref, { balance: 0 });
    });

    await batch.commit();
};

export const clearTransactions = async (userId: string): Promise<void> => {
    await requireServerConnection(userId);
    const refs = userRefs(userId);
    const [transactionSnapshot, groupSnapshot] = await Promise.all([
        getDocsFromServer(refs.transactions()),
        getDocsFromServer(refs.groups()),
    ]);

    const docRefs = [
        ...transactionSnapshot.docs.map((item) => item.ref),
        ...groupSnapshot.docs.map((item) => item.ref),
    ];

    for (let i = 0; i < docRefs.length; i += FIRESTORE_BATCH_LIMIT) {
        const batch = writeBatch(db);
        docRefs.slice(i, i + FIRESTORE_BATCH_LIMIT).forEach((ref) => batch.delete(ref));
        await batch.commit();
    }
};