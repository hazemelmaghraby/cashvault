import {
    createContext,
    useEffect,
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
import type { Draft } from "../features/Drafts/types/draftTypes";

import { db } from "../firebase/firestore";
import { useAuth } from "./AuthContext";

// You can move this to "../features/Drafts/types/draftTypes" later


type DraftContextType = {
    drafts: Draft[];
    loading: boolean;
    addDraft: (draft: Draft) => Promise<void>;
    updateDraft: (draft: Draft) => Promise<void>;
    removeDraft: (id: string) => Promise<void>;
};

export type DraftProviderProps = {
    children: ReactNode;
};

const DraftContext = createContext<DraftContextType | null>(null);

export const DraftProvider = ({
    children,
}: DraftProviderProps) => {
    const { user } = useAuth();

    const [drafts, setDrafts] = useState<Draft[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setDrafts([]);
            setLoading(false);
            return;
        }

        setLoading(true);

        const draftsRef = collection(
            db,
            "users",
            user.uid,
            "drafts"
        );

        const unsubscribe = onSnapshot(
            draftsRef,
            (snapshot) => {
                const draftData: Draft[] = snapshot.docs.map(
                    (document) => ({
                        id: document.id,
                        ...(document.data() as Omit<Draft, "id">),
                    })
                );

                setDrafts(draftData);
                setLoading(false);
            },
            (error) => {
                console.error(
                    "Failed to load drafts:",
                    error
                );
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user]);

    const addDraft = async (draft: Draft) => {
        if (!user) {
            throw new Error("User is not authenticated");
        }

        const draftRef = doc(
            db,
            "users",
            user.uid,
            "drafts",
            draft.id
        );

        await setDoc(draftRef, {
            title: draft.title,
            content: draft.content,
            createdAt: draft.createdAt,
            updatedAt: draft.updatedAt,
        });
    };

    const updateDraft = async (draft: Draft) => {
        if (!user) {
            throw new Error("User is not authenticated");
        }

        const draftRef = doc(
            db,
            "users",
            user.uid,
            "drafts",
            draft.id
        );

        await updateDoc(draftRef, {
            title: draft.title,
            content: draft.content,
            updatedAt: draft.updatedAt,
        });
    };

    const removeDraft = async (id: string) => {
        if (!user || !id) return;

        const draftRef = doc(
            db,
            "users",
            user.uid,
            "drafts",
            id
        );

        await deleteDoc(draftRef);
    };

    return (
        <DraftContext.Provider
            value={{
                drafts,
                addDraft,
                updateDraft,
                removeDraft,
                loading,
            }}
        >
            {children}
        </DraftContext.Provider>
    );
};

export default DraftContext;