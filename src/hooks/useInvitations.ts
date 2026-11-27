
import { useContext } from "react";
import InvitationContext from "../context/InvitationContext";

export const useInvitations = () => {
    const context = useContext(InvitationContext);

    if (!context) {
        throw new Error(
            "useInvitations must be used within an InvitationProvider"
        );
    }

    return context;
};
