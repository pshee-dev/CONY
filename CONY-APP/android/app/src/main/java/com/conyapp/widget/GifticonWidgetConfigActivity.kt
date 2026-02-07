package com.conyapp.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.RadioGroup
import android.widget.Button
import android.widget.Toast

/**
 * 위젯 설정 Activity
 * 위젯 추가 시 근처 기프티콘 또는 유효기간 임박 기프티콘 중 선택
 */
class GifticonWidgetConfigActivity : Activity() {

    private var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    private lateinit var typeRadioGroup: RadioGroup

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 위젯 ID 가져오기
        val intent = intent
        val extras = intent.extras
        if (extras != null) {
            appWidgetId = extras.getInt(
                AppWidgetManager.EXTRA_APPWIDGET_ID,
                AppWidgetManager.INVALID_APPWIDGET_ID
            )
        }

        // 유효하지 않은 위젯 ID면 종료
        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        // 간단한 설정 UI 생성
        createConfigUI()
    }

    private fun createConfigUI() {
        // 동적으로 UI 생성
        val layout = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            setPadding(32, 32, 32, 32)
        }

        val title = android.widget.TextView(this).apply {
            text = "위젯 타입 선택"
            textSize = 18f
            setPadding(0, 0, 0, 24)
        }
        layout.addView(title)

        typeRadioGroup = RadioGroup(this).apply {
            orientation = RadioGroup.VERTICAL
        }

        val nearbyRadio = android.widget.RadioButton(this).apply {
            id = android.view.View.generateViewId()
            text = "근처 기프티콘"
            isChecked = true
        }
        typeRadioGroup.addView(nearbyRadio)

        val expiringRadio = android.widget.RadioButton(this).apply {
            id = android.view.View.generateViewId()
            text = "유효기간 임박"
        }
        typeRadioGroup.addView(expiringRadio)

        layout.addView(typeRadioGroup)

        val confirmButton = Button(this).apply {
            text = "확인"
            setOnClickListener {
                onConfirm()
            }
        }
        layout.addView(confirmButton)

        setContentView(layout)
    }

    private fun onConfirm() {
        val selectedType = when (typeRadioGroup.checkedRadioButtonId) {
            typeRadioGroup.getChildAt(0).id -> "nearby"
            typeRadioGroup.getChildAt(1).id -> "expiring"
            else -> "nearby"
        }

        // 위젯 타입 저장
        saveWidgetType(appWidgetId, selectedType)

        // 위젯 업데이트
        val appWidgetManager = AppWidgetManager.getInstance(this)
        GifticonWidgetProvider.updateAppWidget(this, appWidgetManager, appWidgetId)

        // 결과 반환
        val resultValue = Intent().apply {
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
        }
        setResult(RESULT_OK, resultValue)
        finish()
    }

    private fun saveWidgetType(appWidgetId: Int, type: String) {
        val prefs = getSharedPreferences("GifticonWidgetPrefs", Context.MODE_PRIVATE)
        prefs.edit().putString("widget_type_$appWidgetId", type).apply()
    }

    companion object {
        fun getWidgetType(context: Context, appWidgetId: Int): String {
            val prefs = context.getSharedPreferences("GifticonWidgetPrefs", Context.MODE_PRIVATE)
            return prefs.getString("widget_type_$appWidgetId", "nearby") ?: "nearby"
        }
    }
}
