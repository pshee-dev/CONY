package com.conyapp.geofence

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class GeofenceEventService : HeadlessJsTaskService() {
    override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
        if (intent == null) {
            return null
        }
        
        val geofenceId = intent.getStringExtra("geofenceId") ?: ""
        val lat = intent.getDoubleExtra("lat", 0.0)
        val lon = intent.getDoubleExtra("lon", 0.0)
        val eventType = intent.getStringExtra("eventType") ?: ""

        val params: WritableMap = Arguments.createMap().apply {
            putString("geofenceId", geofenceId)
            putDouble("lat", lat)
            putDouble("lon", lon)
            putString("eventType", eventType)
        }

        return HeadlessJsTaskConfig(
            "GeofenceEventTask",
            params,
            5000, // 타임아웃 (5초)
            false // 포그라운드에서 실행 허용 안 함
        )
    }
}
