package com.conyapp

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "ConyApp"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    // 위젯에서 전달된 Intent 처리
    handleWidgetIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleWidgetIntent(intent)
  }

  private fun handleWidgetIntent(intent: Intent?) {
    if (intent == null) return
    
    val action = intent.getStringExtra("action")
    if (action == "open_coupon_detail") {
      val gifticonId = intent.getIntExtra("gifticonId", -1)
      if (gifticonId > 0) {
        // React Native로 전달할 데이터 저장
        val prefs = getSharedPreferences("WidgetIntent", MODE_PRIVATE)
        prefs.edit().putInt("gifticonId", gifticonId).apply()
        
        // React Native에서 이 값을 읽어서 CouponDetail로 이동하도록 처리
        // (React Native 코드에서 처리 필요)
      }
    }
  }
}
