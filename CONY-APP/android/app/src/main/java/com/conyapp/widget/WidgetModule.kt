package com.conyapp.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.conyapp.R

/**
 * React Native에서 위젯을 업데이트하기 위한 네이티브 모듈
 */
class WidgetModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "WidgetModule"

    /**
     * 위젯 업데이트
     */
    @ReactMethod
    fun updateWidgets(promise: Promise) {
        try {
            val context = reactApplicationContext
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val widgetProvider = ComponentName(context, GifticonWidgetProvider::class.java)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(widgetProvider)

            for (appWidgetId in appWidgetIds) {
                GifticonWidgetProvider.updateAppWidget(context, appWidgetManager, appWidgetId)
            }

            promise.resolve(appWidgetIds.size)
        } catch (e: Exception) {
            promise.reject("WIDGET_UPDATE_ERROR", "위젯 업데이트 실패: ${e.message}", e)
        }
    }

    /**
     * 액세스 토큰 저장 (위젯에서 API 호출 시 사용)
     */
    @ReactMethod
    fun saveAccessToken(token: String) {
        try {
            val prefs = reactApplicationContext.getSharedPreferences(
                "GifticonWidgetPrefs",
                Context.MODE_PRIVATE
            )
            prefs.edit().putString("access_token", token).apply()
            Log.d("WidgetModule", "토큰 저장 완료 (길이: ${token.length})")
            
            // 위젯 업데이트 트리거
            val appWidgetManager = AppWidgetManager.getInstance(reactApplicationContext)
            val widgetProvider = ComponentName(reactApplicationContext, GifticonWidgetProvider::class.java)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(widgetProvider)
            for (appWidgetId in appWidgetIds) {
                appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetId, R.id.widget_list)
            }
        } catch (e: Exception) {
            Log.e("WidgetModule", "토큰 저장 실패: ${e.message}", e)
        }
    }

    /**
     * API Base URL 저장
     */
    @ReactMethod
    fun saveApiBaseUrl(url: String) {
        try {
            val prefs = reactApplicationContext.getSharedPreferences(
                "GifticonWidgetPrefs",
                Context.MODE_PRIVATE
            )
            prefs.edit().putString("api_base_url", url).apply()
            Log.d("WidgetModule", "API Base URL 저장 완료: $url")
        } catch (e: Exception) {
            Log.e("WidgetModule", "URL 저장 실패: ${e.message}", e)
        }
    }
}
