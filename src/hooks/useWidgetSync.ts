
import { useEffect } from "react";
import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import { useWallet } from "./useWallet";

export function useWidgetSync() {
  const { wallets, loading } = useWallet();

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || loading) return;

    const formatMoney = (
      value: number,
      currency: string
    ): string => {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(Number(value) || 0);
    };

    const defaultCurrency = wallets[0]?.currency || "EGP";

    const totalBalance = wallets.reduce(
      (sum, wallet) => sum + (Number(wallet.balance) || 0),
      0
    );

    const serializedWallets = wallets.slice(0, 7).map((wallet) => ({
      name: wallet.name,
      type: wallet.type || "Wallet",
      balance: formatMoney(
        wallet.balance,
        wallet.currency || defaultCurrency
      ),
    }));

    const lastUpdated = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const preferences = [
      {
        key: "cv_total_balance",
        value: formatMoney(totalBalance, defaultCurrency),
      },
      {
        key: "cv_wallet_count",
        value: `${wallets.length} ${
          wallets.length === 1 ? "Wallet" : "Wallets"
        }`,
      },
      {
        key: "cv_wallets_json",
        value: JSON.stringify(serializedWallets),
      },
      {
        key: "cv_last_updated",
        value: `Updated ${lastUpdated}`,
      },
    ];

    void Promise.all(
      preferences.map(({ key, value }) =>
        Preferences.set({ key, value })
      )
    ).catch((error: unknown) => {
      console.error("Failed to sync wallet widget:", error);
    });

  }, [wallets, loading]);
}