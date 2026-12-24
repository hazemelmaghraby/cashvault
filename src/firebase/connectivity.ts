import { doc, getDocFromServer } from "firebase/firestore";
import { db } from "./firestore";

export type ConnectivityStatus = "checking" | "online" | "offline";

let connectivityStatus: ConnectivityStatus = "checking";
const listeners = new Set<() => void>();
let verificationSequence = 0;

const isNetworkFailure = (error: unknown) => {
    const code =
        typeof error === "object" && error !== null && "code" in error
            ? String(error.code)
            : "";
    return [
        "unavailable",
        "deadline-exceeded",
        "network-request-failed",
        "cancelled",
    ].includes(code);
};

export const getConnectivityStatus = () => connectivityStatus;

export const subscribeToConnectivity = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const setConnectivityStatus = (status: ConnectivityStatus) => {
    if (connectivityStatus === status) return;
    connectivityStatus = status;
    listeners.forEach((listener) => listener());
};

export const verifyFirestoreConnection = async (userId: string): Promise<void> => {
    if (!navigator.onLine) {
        setConnectivityStatus("offline");
        throw new Error("This action requires an internet connection.");
    }

    const sequence = ++verificationSequence;
    if (connectivityStatus !== "online") {
        setConnectivityStatus("checking");
    }
    try {
        await getDocFromServer(doc(db, "users", userId));
        if (sequence === verificationSequence) {
            setConnectivityStatus(navigator.onLine ? "online" : "offline");
        }
    } catch (error) {
        if (sequence === verificationSequence) {
            setConnectivityStatus(
                !navigator.onLine || isNetworkFailure(error) ? "offline" : "online"
            );
        }
        throw error;
    }
};
