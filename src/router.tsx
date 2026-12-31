import { createBrowserRouter, Navigate } from "react-router";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute";
import Layout from "./components/layouts/Layout";
import AccountsPage from "./pages/AccountsPage";
import AddTransactionPage from "./pages/AddTransactionPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import PlannerPage from "./pages/PlannerPage";
import PocketsPage from "./pages/PocketsPage";
import TransactionsPage from "./pages/TransactionsPage";

export const router = createBrowserRouter([
  {
    Component: PublicOnlyRoute,
    children: [{ path: "/login", Component: LoginPage }],
  },
  {
    Component: ProtectedRoute,
    children: [
      {
        path: "/",
        Component: Layout,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: "dashboard", Component: DashboardPage },
          { path: "accounts", Component: AccountsPage },
          { path: "accounts/:accountId", Component: PocketsPage },
          { path: "add-transaction", Component: AddTransactionPage },
          { path: "planner", Component: PlannerPage },
          { path: "transactions", Component: TransactionsPage },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
]);
