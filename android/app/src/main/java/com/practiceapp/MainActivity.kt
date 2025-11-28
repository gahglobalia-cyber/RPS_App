package com.practiceapp

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import android.net.wifi.WifiManager
import android.content.Context
import android.net.wifi.WifiManager.MulticastLock

class MainActivity : ReactActivity() {

    private var multicastLock: MulticastLock? = null

    /**
     * Returns the name of the main component registered from JavaScript.
     * This is used to schedule rendering of the component.
     */
    override fun getMainComponentName(): String = "PracticeApp"

    /**
     * Acquire multicast lock when activity starts.
     */
    override fun onStart() {
        super.onStart()

        val wifiManager = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        multicastLock = wifiManager.createMulticastLock("practiceapp_multicast_lock")
        multicastLock?.setReferenceCounted(true)
        multicastLock?.acquire()
    }

    /**
     * Release multicast lock when activity stops to avoid leaks.
     */
    override fun onStop() {
        super.onStop()
        multicastLock?.release()
        multicastLock = null
    }

    /**
     * Returns the instance of the ReactActivityDelegate.
     * We use DefaultReactActivityDelegate which allows enabling
     * the New Architecture with a single boolean flag [fabricEnabled].
     */
    override fun createReactActivityDelegate(): ReactActivityDelegate =
        DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
