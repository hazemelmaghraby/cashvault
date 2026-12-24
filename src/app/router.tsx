import { createBrowserRouter, createHashRouter } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";

import Dashboard from "../features/Dashboard/Dashboard";
import Wallets from "../features/Wallets/Wallets";
import Reports from "../features/Reports/Reports";
import Transactions from "../features/Transactions/Transactions";
import Settings from "../features/Settings/Settings";
import Categories from "../features/Categories/Categories";
import Profile from "../features/Profile/Profile";
import Drafts from "../features/Drafts/Drafts";

import RegisterPage from "../features/Auth/Register";
import LoginPage from "../features/Auth/Login";
import NotFound from "../components/constants/NotFound";
import AdminDashboard from "../features/Admin/Dashboard/AdminDashboard";
import UserManagement from "../features/Admin/Dashboard/UserManagement/UserManagement";

import ReceiptPage from "../features/Transactions/pages/TransactionReceiptPage";
import InvitationCodeGenerator from "../Adminstration/InvitationCodeGenerator";
import LandingPage from "../features/Landing/LandingPage";
import { detectRuntime } from "../features/Landing/platform/detectRuntime";
export const APP_VERSION = import.meta.env.PACKAGE_VERSION;
import { ROUTES } from "../utils/Routes";

const routes = [
  // =========================================================
  // PUBLIC ROUTES
  // =========================================================

  {
    path: ROUTES.landing,
    element: <LandingPage />,
  },

  {
    path: ROUTES.login,
    element: <LoginPage />,
  },

  {
    path: ROUTES.register,
    element: <RegisterPage />,
  },
  {
    path: ROUTES.notFound,
    element: <NotFound />,
  },

  // =========================================================
  // PROTECTED ROUTES
  // =========================================================

  {
    element: <AppLayout />,
    children: [
      {
        path: ROUTES.dashboard,
        element: <Dashboard />,
      },

      {
        path: ROUTES.wallets,
        element: <Wallets />,
      },

      {
        path: ROUTES.transactions,
        element: <Transactions />,
      },

      {
        path: ROUTES.transactionPage,
        element: <ReceiptPage />,
      },

      {
        path: ROUTES.reports,
        element: <Reports />,
      },
      {
        path: ROUTES.categories,
        element: <Categories />,
      },

      {
        path: ROUTES.drafts,
        element: <Drafts />,
      },

      {
        path: ROUTES.settings,
        element: <Settings />,
      },

      {
        path: ROUTES.profile,
        element: <Profile />,
      },
      {
        path: ROUTES.reports,
        element: <Reports />,
      },
      {
        path: ROUTES.invitationCodeGenerator,
        element: <InvitationCodeGenerator />,
      },
      {
        path: ROUTES.adminDashboard,
        element: <AdminDashboard />,
      },
      {
        path: ROUTES.adminUsers,
        element: <UserManagement />,
      }
    ],
  },
];

const router =
  detectRuntime().runtime === "electron"
    ? createHashRouter(routes)
    : createBrowserRouter(routes);

export default router;