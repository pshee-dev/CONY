package com.conyapp.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.conyapp.MainActivity
import com.conyapp.R

/**
 * 기프티콘 위젯 Provider
 * 근처 기프티콘 또는 유효기간 임박 기프티콘 목록을 표시
 */
class GifticonWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        // 각 위젯 인스턴스에 대해 업데이트
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onEnabled(context: Context) {
        // 첫 번째 위젯이 추가될 때
    }

    override fun onDisabled(context: Context) {
        // 마지막 위젯이 제거될 때
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        
        // 위젯 업데이트 요청 처리
        if (intent.action == AppWidgetManager.ACTION_APPWIDGET_UPDATE) {
            val appWidgetManager = AppWidgetManager.getInstance(context)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(
                android.content.ComponentName(context, GifticonWidgetProvider::class.java)
            )
            onUpdate(context, appWidgetManager, appWidgetIds)
        }
    }

    companion object {
        fun updateAppWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            // 위젯 타입 가져오기 (근처 또는 임박)
            val widgetType = GifticonWidgetConfigActivity.getWidgetType(context, appWidgetId)
            
            // RemoteViews 생성
            val views = RemoteViews(context.packageName, R.layout.widget_layout)
            
            // 위젯 제목 설정
            val title = when (widgetType) {
                "nearby" -> "근처 기프티콘"
                "expiring" -> "유효기간 임박"
                else -> "기프티콘"
            }
            views.setTextViewText(R.id.widget_title, title)
            
            // 리스트뷰 설정
            val intent = Intent(context, GifticonWidgetService::class.java).apply {
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                putExtra("widget_type", widgetType)
            }
            views.setRemoteAdapter(R.id.widget_list, intent)
            
            // 빈 뷰 설정 (리스트가 비어있을 때)
            views.setEmptyView(R.id.widget_list, R.id.empty_view)
            
            // 위젯 업데이트를 위해 notifyAppWidgetViewDataChanged 호출
            appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetId, R.id.widget_list)
            
            // 리스트 아이템 클릭 시 상세 페이지로 이동
            // PendingIntentTemplate을 사용하여 각 아이템의 fillInIntent와 결합
            val clickIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val clickPendingIntent = PendingIntent.getActivity(
                context,
                0,
                clickIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setPendingIntentTemplate(R.id.widget_list, clickPendingIntent)
            
            // 새로고침 버튼 클릭 시 위젯 업데이트
            val refreshIntent = Intent(context, GifticonWidgetProvider::class.java).apply {
                action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, intArrayOf(appWidgetId))
            }
            val refreshPendingIntent = PendingIntent.getBroadcast(
                context,
                appWidgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.refresh_button, refreshPendingIntent)
            
            // 위젯 업데이트
            appWidgetManager.updateAppWidget(appWidgetId, views)
            
            // 위젯 서비스를 통해 데이터 로드 시작
            // RemoteViewsFactory가 데이터를 다시 로드하도록 트리거
            appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetId, R.id.widget_list)
        }
    }
}
