import { useSyncExternalStore } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/auth";
import {
    getConnectivityStatus,
    setConnectivityStatus,
    subscribeToConnectivity,
    verifyFirestoreConnection,
} from "../firebase/connectivity";

let subscriberCount = 0;
let stopAuthListener: (() => void) | undefined;
let connectivityTimer: number | undefined;
let stopMonitoring: (() => void) | undefined;
let monitorProbe: Promise<void> | undefined;

const probeCurrentUser = () => {
    if (!navigator.onLine) {
        setConnectivityStatus("offline");
        return;
    }

    const userId = auth.currentUser?.uid;
    if (!userId) {
        setConnectivityStatus("checking");
        return;
    }

    if (monitorProbe) return;
    monitorProbe = verifyFirestoreConnection(userId)
        .catch(() => undefined)
        .finally(() => {
            monitorProbe = undefined;
        });
};

const startMonitoring = () => {
    const handleOnline = () => {
        setConnectivityStatus("checking");
        probeCurrentUser();
    };
    const handleOffline = () => setConnectivityStatus("offline");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    stopAuthListener = onAuthStateChanged(auth, probeCurrentUser);
    connectivityTimer = window.setInterval(probeCurrentUser, 30_000);
    probeCurrentUser();

    return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
        stopAuthListener?.();
        stopAuthListener = undefined;
        if (connectivityTimer !== undefined) window.clearInterval(connectivityTimer);
        connectivityTimer = undefined;
    };
};

const subscribe = (callback: () => void) => {
    const unsubscribe = subscribeToConnectivity(callback);
    subscriberCount += 1;
    if (subscriberCount === 1) stopMonitoring = startMonitoring();

    return () => {
        unsubscribe();
        subscriberCount -= 1;
        if (subscriberCount === 0) {
            stopMonitoring?.();
            stopMonitoring = undefined;
        }
    };
};

export const useConnectivityStatus = () =>
    useSyncExternalStore(subscribe, getConnectivityStatus, () => "checking");

export const useOnlineStatus = () => useConnectivityStatus() === "online";
