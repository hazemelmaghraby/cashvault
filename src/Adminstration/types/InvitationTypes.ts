
import type { Timestamp } from "firebase/firestore";

export type InvitationStatus = "available" | "used";

export type Invitation = {
    codeId: string;
    code: string;
    status: InvitationStatus;
    createdBy: string;
    createdAt: Timestamp | null;
    usedBy: string | null;
    usedAt: Timestamp | null;
};
