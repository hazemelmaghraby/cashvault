import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import router from "./app/router";
import "./index.css";
import { WalletProvider } from "./context/WalletContext";
import { TransactionProvider } from "./context/TransactionContext";
import { CategoryProvider } from "./context/CategoryContext";
import { AuthProvider } from "./context/AuthContext";
import { DraftProvider } from "./context/DraftsContext";
import { InvitationProvider } from "./context/InvitationContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
       <InvitationProvider>
      <WalletProvider>
        <TransactionProvider>
          <CategoryProvider>
            <DraftProvider>
              <RouterProvider router={router} />
            </DraftProvider>
          </CategoryProvider>
        </TransactionProvider>
      </WalletProvider>
      </InvitationProvider>
    </AuthProvider>
  </React.StrictMode>
);