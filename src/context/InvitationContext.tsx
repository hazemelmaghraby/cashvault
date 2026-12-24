
import {
    createContext,
    useCallback,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import {
    collection,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    where,
    getDocs,
    getDocsFromServer,
    limit,
    runTransaction,
} from "firebase/firestore";

import { db } from "../firebase/firestore";
import { requireServerConnection } from "../firebase/requireServerConnection";
import { useAuth } from "./AuthContext";

import type { Invitation } from "../Adminstration/types/InvitationTypes";

type InvitationContextType = {
    invitations: Invitation[];
    loading: boolean;
    canManageInvitations: boolean;
    generateInvitation: () => Promise<Invitation>;
    redeemInvitation: (code: string) => Promise<void>;
};

type InvitationProviderProps = {
    children: ReactNode;
};

const InvitationContext =
    createContext<InvitationContextType | null>(null);

const ALLOWED_ROLES = ["admin", "owner"];

const CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const generateRandomCode = (length = 12) => {
    const values = new Uint8Array(length);

    crypto.getRandomValues(values);

    return Array.from(values)
        .map((value) => CHARACTERS[value % CHARACTERS.length])
        .join("");
};

const formatCode = (value: string) => {
    return value.match(/.{1,4}/g)?.join("-") ?? value;
};

export const InvitationProvider = ({
    children,
}: InvitationProviderProps) => {
    const { user } = useAuth();

    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [loading, setLoading] = useState(true);
    const [userRole, setUserRole] = useState<string | null>(null);
    const [roleLoading, setRoleLoading] = useState(true);

    // --------------------------------------------------
    // Listen to authenticated user's role
    // --------------------------------------------------

    useEffect(() => {
        if (!user) {
            setUserRole(null);
            setRoleLoading(false);
            return;
        }

        setRoleLoading(true);

        const userRef = doc(db, "users", user.uid);

        const unsubscribe = onSnapshot(
            userRef,
            (snapshot) => {
                setUserRole(
                    snapshot.exists()
                        ? snapshot.data().role ?? null
                        : null
                );

                setRoleLoading(false);
            },
            (error) => {
                console.error("Failed to load user role:", error);
                setUserRole(null);
                setRoleLoading(false);
            }
        );

        return unsubscribe;
    }, [user]);

    const canManageInvitations =
        !!user && ALLOWED_ROLES.includes(userRole ?? "");

    // --------------------------------------------------
    // Listen to invitations (admin / owner only)
    // --------------------------------------------------

    useEffect(() => {
        if (roleLoading) return;

        if (!canManageInvitations) {
            setInvitations([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        const invitationsRef = collection(db, "invitations");

        const invitationsQuery = query(
            invitationsRef,
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(
            invitationsQuery,
            (snapshot) => {
                const data: Invitation[] = snapshot.docs.map(
                    (document) => ({
                        ...(document.data() as Invitation),
                        codeId: document.id,
                    })
                );

                setInvitations(data);
                setLoading(false);
            },
            (error) => {
                console.error("Failed to load invitations:", error);
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [canManageInvitations, roleLoading]);

    // --------------------------------------------------
    // Generate invitation
    // --------------------------------------------------

    const generateInvitation = useCallback(async () => {
        if (!user) {
            throw new Error("User is not authenticated.");
        }

        if (!ALLOWED_ROLES.includes(userRole ?? "")) {
            throw new Error(
                "You do not have permission to generate invitations."
            );
        }

        await requireServerConnection(user.uid);

        const invitationsRef = collection(db, "invitations");

        for (let attempt = 0; attempt < 5; attempt++) {
            const rawCode = generateRandomCode();
            const code = formatCode(rawCode);

            const existingCodeQuery = query(
                invitationsRef,
                where("code", "==", code),
                limit(1)
            );

            const existingCodes = await getDocsFromServer(existingCodeQuery);

            if (!existingCodes.empty) continue;

            const invitationRef = doc(invitationsRef);

            const invitation: Omit<Invitation, "createdAt"> = {
                codeId: invitationRef.id,
                code,
                status: "available",
                createdBy: user.uid,
                usedBy: null,
                usedAt: null,
            };

            await setDoc(invitationRef, {
                ...invitation,
                createdAt: serverTimestamp(),
            });

            return {
                ...invitation,
                createdAt: null,
            } as Invitation;
        }

        throw new Error(
            "Unable to generate a unique invitation code. Please try again."
        );
    }, [user, userRole]);

    // --------------------------------------------------
    // Redeem invitation
    // --------------------------------------------------

    const redeemInvitation = useCallback(
        async (inputCode: string) => {
            if (!user) {
                throw new Error("User is not authenticated.");
            }

            const normalizedCode = inputCode
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "");

            if (normalizedCode.length !== 12) {
                throw new Error("Please enter a valid invitation code.");
            }

            const code = formatCode(normalizedCode);

            const invitationsRef = collection(db, "invitations");

            const invitationQuery = query(
                invitationsRef,
                where("code", "==", code),
                where("status", "==", "available"),
                limit(1)
            );

            const invitationSnapshot = await getDocs(invitationQuery);

            if (invitationSnapshot.empty) {
                throw new Error(
                    "Invalid invitation code or this code has already been used."
                );
            }

            const invitationRef = invitationSnapshot.docs[0].ref;
            const userRef = doc(db, "users", user.uid);

            await runTransaction(db, async (transaction) => {
                // All reads must happen before writes.
                const invitationDoc = await transaction.get(invitationRef);
                const userDoc = await transaction.get(userRef);

                if (!invitationDoc.exists()) {
                    throw new Error("Invitation code does not exist.");
                }

                if (!userDoc.exists()) {
                    throw new Error("Your user profile could not be found.");
                }

                const invitationData = invitationDoc.data();
                const userData = userDoc.data();

                // Verify invitation.
                if (invitationData.status !== "available") {
                    throw new Error(
                        "This invitation has already been redeemed."
                    );
                }

                if (invitationData.code !== code) {
                    throw new Error("Invalid invitation code.");
                }

                // Verify account eligibility.
                if (userData.status !== "uninvited") {
                    throw new Error(
                        "Your account is not eligible for invitation redemption."
                    );
                }

                if (userData.role !== "user") {
                    throw new Error(
                        "Only regular uninvited accounts can redeem invitations."
                    );
                }

                // Mark invitation as used.
                transaction.update(invitationRef, {
                    status: "used",
                    usedBy: user.uid,
                    usedAt: serverTimestamp(),
                });

                // Activate user account.
                transaction.update(userRef, {
                    status: "active",
                    invitationCodeId: invitationDoc.id,
                });
                setTimeout(() => {
                    window.location.href = "/dashboard";
                }, 1300);
            });
        },
        [user]
    );

    return (
        <InvitationContext.Provider
            value={{
                invitations,
                loading: loading || roleLoading,
                canManageInvitations,
                generateInvitation,
                redeemInvitation,
            }}
        >
            {children}
        </InvitationContext.Provider>
    );
};

export default InvitationContext;
