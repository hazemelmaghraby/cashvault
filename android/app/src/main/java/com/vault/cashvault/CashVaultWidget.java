package com.vault.cashvault;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

public class CashVaultWidget extends AppWidgetProvider {

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String balance = prefs.getString("cv_total_balance", "EGP 0.00");
        String income = prefs.getString("cv_total_income", "+EGP 0.00");
        String expense = prefs.getString("cv_total_expense", "-EGP 0.00");
        String walletsCount = prefs.getString("cv_wallet_count", "0 Wallets");
        String walletsJson = prefs.getString("cv_wallets_json", "[]");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.cash_vault_widget);
        views.setTextViewText(R.id.widget_balance, balance);
        views.setTextViewText(R.id.widget_income, "↓ " + income);
        views.setTextViewText(R.id.widget_expense, "↑ " + expense);
        views.setTextViewText(R.id.widget_wallets, walletsCount);

        // Check current widget height (in dp) to decide how many wallet rows fit (max 7)
        Bundle options = appWidgetManager.getAppWidgetOptions(appWidgetId);
        int minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);

        int maxVisibleWallets = 0;
        if (minHeight >= 310) {
            maxVisibleWallets = 7;
        } else if (minHeight >= 280) {
            maxVisibleWallets = 6;
        } else if (minHeight >= 250) {
            maxVisibleWallets = 5;
        } else if (minHeight >= 220) {
            maxVisibleWallets = 4;
        } else if (minHeight >= 190) {
            maxVisibleWallets = 3;
        } else if (minHeight >= 160) {
            maxVisibleWallets = 2;
        } else if (minHeight >= 130) {
            maxVisibleWallets = 1;
        }

        int[] rowIds = {
            R.id.wallet_row_0, R.id.wallet_row_1, R.id.wallet_row_2,
            R.id.wallet_row_3, R.id.wallet_row_4, R.id.wallet_row_5, R.id.wallet_row_6
        };
        int[] nameIds = {
            R.id.wallet_name_0, R.id.wallet_name_1, R.id.wallet_name_2,
            R.id.wallet_name_3, R.id.wallet_name_4, R.id.wallet_name_5, R.id.wallet_name_6
        };
        int[] balIds = {
            R.id.wallet_bal_0, R.id.wallet_bal_1, R.id.wallet_bal_2,
            R.id.wallet_bal_3, R.id.wallet_bal_4, R.id.wallet_bal_5, R.id.wallet_bal_6
        };

        try {
            JSONArray walletsArray = new JSONArray(walletsJson);
            int rowsToShow = Math.min(maxVisibleWallets, walletsArray.length());

            views.setViewVisibility(R.id.wallet_divider, rowsToShow > 0 ? View.VISIBLE : View.GONE);

            for (int i = 0; i < 7; i++) {
                if (i < rowsToShow) {
                    JSONObject w = walletsArray.getJSONObject(i);
                    views.setViewVisibility(rowIds[i], View.VISIBLE);
                    views.setTextViewText(nameIds[i], w.optString("name"));
                    views.setTextViewText(balIds[i], w.optString("balance"));
                } else {
                    views.setViewVisibility(rowIds[i], View.GONE);
                }
            }
        } catch (Exception e) {
            views.setViewVisibility(R.id.wallet_divider, View.GONE);
            for (int rowId : rowIds) {
                views.setViewVisibility(rowId, View.GONE);
            }
        }

        Intent intent = new Intent(context, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        updateAppWidget(context, appWidgetManager, appWidgetId);
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
    }
}