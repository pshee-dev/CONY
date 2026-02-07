package com.conyapp.widget

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import android.content.SharedPreferences
import android.util.Log
import com.conyapp.MainActivity
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.io.BufferedReader
import java.io.InputStreamReader
import android.location.Location
import android.location.LocationManager
import android.content.Context
import java.text.SimpleDateFormat
import java.util.*
import com.conyapp.R

/**
 * 위젯 리스트뷰를 위한 RemoteViewsService
 * API를 호출하여 기프티콘 데이터를 가져와 위젯에 표시
 */
class GifticonWidgetService : RemoteViewsService() {

    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        val appWidgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, -1)
        val widgetType = intent.getStringExtra("widget_type") ?: "nearby"
        
        return GifticonRemoteViewsFactory(applicationContext, appWidgetId, widgetType)
    }

    private class GifticonRemoteViewsFactory(
        private val context: Context,
        private val appWidgetId: Int,
        private val widgetType: String
    ) : RemoteViewsFactory {

        private var gifticons: List<GifticonItem> = emptyList()
        private val prefs: SharedPreferences = context.getSharedPreferences(
            "GifticonWidgetPrefs",
            Context.MODE_PRIVATE
        )

        override fun onCreate() {
            // 초기화
            Log.d("WidgetService", "RemoteViewsFactory onCreate")
        }

        override fun onDataSetChanged() {
            // 데이터 새로고침
            Log.d("WidgetService", "RemoteViewsFactory onDataSetChanged 호출")
            loadGifticons()
            Log.d("WidgetService", "데이터 로드 완료, 기프티콘 개수: ${gifticons.size}")
        }

        private fun loadGifticons() {
            try {
                // SharedPreferences에 저장된 모든 키 확인 (디버깅용)
                val allKeys = prefs.all.keys
                Log.d("WidgetService", "SharedPreferences 키 목록: ${allKeys.joinToString(", ")}")
                
                val token = prefs.getString("access_token", null)
                if (token == null) {
                    Log.e("WidgetService", "토큰이 없습니다. SharedPreferences 확인 필요")
                    Log.e("WidgetService", "현재 SharedPreferences 내용: ${prefs.all}")
                    gifticons = emptyList()
                    return
                }
                
                Log.d("WidgetService", "토큰 확인됨 (길이: ${token.length})")

                val apiBaseUrl = prefs.getString("api_base_url", "http://localhost:8080") ?: "http://localhost:8080"
                val url = buildApiUrl(apiBaseUrl, widgetType)
                
                Log.d("WidgetService", "API 호출 시작")
                Log.d("WidgetService", "URL: $url")
                Log.d("WidgetService", "위젯 타입: $widgetType")
                Log.d("WidgetService", "API Base URL: $apiBaseUrl")
                
                val connection = URL(url).openConnection() as HttpURLConnection
                connection.requestMethod = "GET"
                connection.setRequestProperty("Authorization", "Bearer $token")
                connection.setRequestProperty("Content-Type", "application/json")
                
                val responseCode = connection.responseCode
                Log.d("WidgetService", "응답 코드: $responseCode")
                
                if (responseCode == HttpURLConnection.HTTP_OK) {
                    val reader = BufferedReader(InputStreamReader(connection.inputStream))
                    val response = reader.readText()
                    reader.close()
                    
                val jsonResponse = JSONObject(response)
                Log.d("WidgetService", "API 응답 전체: $jsonResponse")
                
                // 응답 형식 확인: 
                // 1. { status: "SUCCESS", message: "...", data: { content: [...], ... } }
                // 2. { head: {...}, body: { content: [...], ... } }
                // 3. { content: [...], ... } (직접 Spring Page 형식)
                var data: Any? = null
                
                if (jsonResponse.has("data")) {
                    // 새로운 형식: { status: "SUCCESS", data: {...} }
                    // data 안에 Spring Page 형식 { content: [...], totalElements: ... }가 들어있음
                    val dataObj = jsonResponse.optJSONObject("data")
                    if (dataObj != null) {
                        data = dataObj
                        Log.d("WidgetService", "status 형식 응답, data 객체 사용")
                    }
                } else if (jsonResponse.has("body")) {
                    // 기존 형식: { head: {...}, body: {...} }
                    // body 안에 Spring Page 형식 { content: [...], totalElements: ... }가 들어있음
                    val bodyObj = jsonResponse.optJSONObject("body")
                    if (bodyObj != null) {
                        data = bodyObj
                        Log.d("WidgetService", "head/body 형식 응답, body 객체 사용")
                    } else {
                        val bodyArray = jsonResponse.optJSONArray("body")
                        if (bodyArray != null) {
                            data = bodyArray
                            Log.d("WidgetService", "head/body 형식 응답, body 배열 사용")
                        }
                    }
                } else if (jsonResponse.has("content")) {
                    // 직접 Spring Page 형식: { content: [...], totalElements: ... }
                    data = jsonResponse
                    Log.d("WidgetService", "직접 Spring Page 형식 응답")
                } else {
                    Log.w("WidgetService", "알 수 없는 응답 형식")
                }
                
                Log.d("WidgetService", "파싱된 데이터: $data")
                gifticons = parseGifticons(data)
                Log.d("WidgetService", "기프티콘 ${gifticons.size}개 로드 완료")
                } else {
                    // 에러 응답 읽기
                    val errorReader = BufferedReader(InputStreamReader(connection.errorStream))
                    val errorResponse = errorReader.readText()
                    errorReader.close()
                    Log.e("WidgetService", "API 호출 실패: $responseCode")
                    Log.e("WidgetService", "에러 응답: $errorResponse")
                    gifticons = emptyList()
                }
                
                connection.disconnect()
            } catch (e: Exception) {
                Log.e("WidgetService", "데이터 로드 오류", e)
                gifticons = emptyList()
            }
        }

        private fun buildApiUrl(baseUrl: String, type: String): String {
            val endpoint = "/v1/gifticons"
            val params = mutableListOf<String>()
            
            params.add("page=0")
            params.add("size=10")
            
            when (type) {
                "nearby" -> {
                    // 위치 정보 가져오기
                    val location = getCurrentLocation()
                    if (location != null) {
                        params.add("latitude=${location.latitude}")
                        params.add("longitude=${location.longitude}")
                        params.add("radius=2000") // 2km
                    }
                    params.add("sort=expiryDate,asc")
                }
                "expiring" -> {
                    params.add("expiringSoon=true")
                    params.add("sort=expiryDate,asc")
                }
            }
            
            return "$baseUrl$endpoint?${params.joinToString("&")}"
        }

        private fun getCurrentLocation(): Location? {
            try {
                val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
                val providers = locationManager.getProviders(true)
                
                for (provider in providers) {
                    val location = locationManager.getLastKnownLocation(provider)
                    if (location != null) {
                        return location
                    }
                }
            } catch (e: Exception) {
                Log.e("WidgetService", "위치 가져오기 실패", e)
            }
            return null
        }

        private fun parseGifticons(data: Any?): List<GifticonItem> {
            val items = mutableListOf<GifticonItem>()
            
            if (data == null) {
                Log.w("WidgetService", "데이터가 null입니다")
                return items
            }
            
            try {
                val content = when (data) {
                    is JSONObject -> {
                        // Spring Page 형식: { content: [...], totalElements: ... }
                        if (data.has("content")) {
                            val contentArray = data.optJSONArray("content")
                            Log.d("WidgetService", "content 배열 발견, 길이: ${contentArray?.length() ?: 0}")
                            contentArray ?: JSONArray()
                        } else {
                            Log.w("WidgetService", "JSONObject에 content가 없습니다. 키 목록: ${data.keys().asSequence().toList()}")
                            JSONArray()
                        }
                    }
                    is JSONArray -> {
                        Log.d("WidgetService", "직접 배열 형식, 길이: ${data.length()}")
                        data
                    }
                    else -> {
                        Log.w("WidgetService", "알 수 없는 데이터 타입: ${data.javaClass.name}")
                        JSONArray()
                    }
                }
                
                Log.d("WidgetService", "파싱할 content 배열 길이: ${content.length()}")
                
                for (i in 0 until content.length()) {
                    try {
                        val item = content.getJSONObject(i)
                        val gifticonId = item.optInt("gifticonId", -1)
                        val brandName = item.optString("brandName", "")
                        val productName = item.optString("productName", "")
                        val expiryDate = item.optString("expiryDate", "")
                        
                        Log.d("WidgetService", "기프티콘 $i: id=$gifticonId, brand=$brandName, product=$productName")
                        
                        if (gifticonId > 0) {
                            items.add(GifticonItem(gifticonId, brandName, productName, expiryDate))
                        } else {
                            Log.w("WidgetService", "유효하지 않은 gifticonId: $gifticonId")
                        }
                    } catch (e: Exception) {
                        Log.e("WidgetService", "아이템 $i 파싱 오류", e)
                    }
                }
            } catch (e: Exception) {
                Log.e("WidgetService", "데이터 파싱 오류", e)
                Log.e("WidgetService", "데이터 타입: ${data.javaClass.name}")
                Log.e("WidgetService", "데이터 내용: $data")
            }
            
            return items
        }

        override fun onDestroy() {
            // 정리
        }

        override fun getCount(): Int = gifticons.size

        override fun getViewAt(position: Int): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.widget_item)
            
            if (position >= gifticons.size) {
                Log.w("WidgetService", "위치 ${position}가 범위를 벗어남 (크기: ${gifticons.size})")
                return views
            }
            
            val item = gifticons[position]
            Log.d("WidgetService", "위치 $position 렌더링: ${item.brandName} - ${item.productName}")
            
            // 상품명(제목)과 브랜드명 표시 (순서 변경)
            views.setTextViewText(R.id.item_product, item.productName)
            views.setTextViewText(R.id.item_brand, item.brandName)
            
            // 유효기간 표시
            val expiryText = formatExpiryDate(item.expiryDate)
            views.setTextViewText(R.id.item_expiry, expiryText)
            
            // 클릭 시 상세 페이지로 이동
            val fillInIntent = Intent().apply {
                putExtra("gifticonId", item.gifticonId)
                putExtra("action", "open_coupon_detail")
            }
            // 리스트 아이템 전체를 클릭 가능하게 설정
            // RemoteViews에서는 각 뷰에 fillInIntent를 설정해야 하므로
            // 모든 클릭 가능한 뷰에 설정 (FrameLayout의 루트와 각 TextView)
            views.setOnClickFillInIntent(R.id.item_container, fillInIntent)
            views.setOnClickFillInIntent(R.id.item_product, fillInIntent)
            views.setOnClickFillInIntent(R.id.item_brand, fillInIntent)
            views.setOnClickFillInIntent(R.id.item_expiry, fillInIntent)
            
            return views
        }

        private fun formatExpiryDate(dateString: String): String {
            if (dateString.isEmpty()) return ""
            
            try {
                val inputFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
                val date = inputFormat.parse(dateString)
                if (date != null) {
                    val today = Calendar.getInstance()
                    val expiry = Calendar.getInstance().apply { time = date }
                    val diffInMillis = expiry.timeInMillis - today.timeInMillis
                    val diffInDays = diffInMillis / (1000 * 60 * 60 * 24)
                    
                    return when {
                        diffInDays < 0 -> "만료됨"
                        diffInDays == 0L -> "오늘까지"
                        diffInDays <= 7 -> "D-$diffInDays"
                        else -> {
                            val outputFormat = SimpleDateFormat("MM/dd", Locale.getDefault())
                            outputFormat.format(date)
                        }
                    }
                }
            } catch (e: Exception) {
                Log.e("WidgetService", "날짜 포맷 오류", e)
            }
            
            return dateString
        }

        override fun getLoadingView(): RemoteViews? = null

        override fun getViewTypeCount(): Int = 1

        override fun getItemId(position: Int): Long = position.toLong()

        override fun hasStableIds(): Boolean = true
    }

    data class GifticonItem(
        val gifticonId: Int,
        val brandName: String,
        val productName: String,
        val expiryDate: String
    )
}
