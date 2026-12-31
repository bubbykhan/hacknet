package com.zubairkhan.hacknet

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.net.wifi.WifiManager
import android.os.Build
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * Native Android bridge exposing real OS permission checks and read-only Wi-Fi
 * scan results to the HACKNET WebView via window.HacknetAndroid.
 *
 * Wire inside MainActivity.onCreate() after super.onCreate(savedInstanceState):
 *   val bridge = HacknetBridge(this, this.bridge.webView)
 *   this.bridge.webView.addJavascriptInterface(bridge, "HacknetAndroidNative")
 *   bridge.injectJsShim()
 */
class HacknetBridge(
    private val activity: Activity,
    private val webView: WebView
) {
    companion object {
        const val REQ_CODE_WIFI_PERMS = 4021
    }

    private val wifiManager: WifiManager
        get() = activity.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager

    fun requiredPermissions(): Array<String> {
        val list = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            list.add(Manifest.permission.NEARBY_WIFI_DEVICES)
            list.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        return list.toTypedArray()
    }

    private fun isGranted(permission: String): Boolean {
        return ContextCompat.checkSelfPermission(activity, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    @JavascriptInterface
    fun checkWifiPermissionsJson(): String {
        val nearbyOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            isGranted(Manifest.permission.NEARBY_WIFI_DEVICES)
        } else {
            isGranted(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        val stateOk = isGranted(Manifest.permission.ACCESS_WIFI_STATE)
        val locationOk = isGranted(Manifest.permission.ACCESS_FINE_LOCATION)

        return JSONObject()
            .put("nearbyWifiDevices", nearbyOk)
            .put("accessWifiState", stateOk)
            .put("fineLocation", locationOk)
            .toString()
    }

    @JavascriptInterface
    fun triggerPermissionPrompt() {
        activity.runOnUiThread {
            ActivityCompat.requestPermissions(activity, requiredPermissions(), REQ_CODE_WIFI_PERMS)
        }
    }

    /**
     * Call from MainActivity.onRequestPermissionsResult(...) when
     * requestCode == HacknetBridge.REQ_CODE_WIFI_PERMS.
     */
    fun notifyPermissionResult() {
        val json = checkWifiPermissionsJson()
        activity.runOnUiThread {
            webView.evaluateJavascript(
                "window.__hacknetResolveWifiPerms && window.__hacknetResolveWifiPerms($json);",
                null
            )
        }
    }

    /**
     * Read-only list of cached/live Android Wi-Fi scan results.
     * Requires NEARBY_WIFI_DEVICES (API 33+) or ACCESS_FINE_LOCATION.
     */
    @SuppressLint("MissingPermission")
    @JavascriptInterface
    fun getWifiScanResultsJson(): String {
        val hasPerm = isGranted(Manifest.permission.ACCESS_FINE_LOCATION) ||
            (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                isGranted(Manifest.permission.NEARBY_WIFI_DEVICES))

        if (!hasPerm) return "[]"

        val arr = JSONArray()
        val results = wifiManager.scanResults ?: emptyList()
        for (sr in results) {
            val caps = sr.capabilities ?: ""
            val security = when {
                caps.contains("WPA3") || caps.contains("SAE") -> "WPA3"
                caps.contains("WPA2") -> "WPA2"
                caps.contains("WEP") -> "UNKNOWN"
                else -> "OPEN"
            }
            val channel = freqToChannel(sr.frequency)
            arr.put(
                JSONObject()
                    .put("bssid", sr.BSSID ?: "")
                    .put("ssid", sr.SSID ?: "")
                    .put("security", security)
                    .put("channel", channel)
                    .put("rssi", sr.level)
            )
        }
        return arr.toString()
    }

    private fun freqToChannel(freq: Int): Int = when {
        freq in 2412..2472 -> (freq - 2407) / 5
        freq == 2484 -> 14
        freq in 5170..5825 -> (freq - 5000) / 5
        freq in 5955..7115 -> (freq - 5950) / 5
        else -> 0
    }

    /**
     * Injects window.HacknetAndroid matching src/utils/androidBridge.ts.
     * Call inside WebViewClient.onPageFinished or Capacitor's load hook.
     */
    fun injectJsShim() {
        val js = """
            window.HacknetAndroid = {
              checkWifiPermissions: function() {
                try {
                  return JSON.parse(window.HacknetAndroidNative.checkWifiPermissionsJson());
                } catch (e) {
                  return { nearbyWifiDevices: false, accessWifiState: false, fineLocation: false };
                }
              },
              requestWifiPermissions: function() {
                return new Promise(function(resolve) {
                  window.__hacknetResolveWifiPerms = function(res) {
                    resolve(res);
                    delete window.__hacknetResolveWifiPerms;
                  };
                  window.HacknetAndroidNative.triggerPermissionPrompt();
                });
              },
              getScanResults: function() {
                try {
                  return JSON.parse(window.HacknetAndroidNative.getWifiScanResultsJson());
                } catch (e) {
                  return [];
                }
              }
            };
        """.trimIndent()
        activity.runOnUiThread {
            webView.evaluateJavascript(js, null)
        }
    }
}
