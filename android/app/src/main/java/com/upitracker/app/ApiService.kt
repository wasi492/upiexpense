package com.upitracker.app

import android.content.Context
import android.util.Log
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object ApiService {

    // Default IP (will be updated if auto-discovery finds the backend)
    var BASE_URL = "http://192.168.55.9:3000"
    private const val API_KEY = "upi-tracker-secret-key-2024"

    /** 
     * Scans the local network for the backend server.
     * Tries all IPs in the current subnet (e.g., 192.168.1.1 to 192.168.1.254)
     */
    suspend fun discoverBackend(context: android.content.Context): String? {
        return withContext(Dispatchers.IO) {
            val localIp = getLocalIpAddress() ?: return@withContext null
            val subnet = localIp.substringBeforeLast(".")
            
            Log.d("ApiService", "Scanning subnet: $subnet.x")
            
            // Try all 254 possible IPs in the subnet in parallel
            val jobs = (1..254).map { i ->
                async {
                    val testIp = "$subnet.$i"
                    val testUrl = "http://$testIp:3000/api/health"
                    try {
                        val conn = URL(testUrl).openConnection() as HttpURLConnection
                        conn.setRequestProperty("x-api-key", API_KEY)
                        conn.connectTimeout = 300 // Short timeout for fast scanning
                        val code = conn.responseCode
                        if (code == 200) testIp else null
                    } catch (e: Exception) {
                        null
                    }
                }
            }
            
            // Wait for the first one that succeeds
            val foundIp = jobs.awaitAll().firstOrNull { it != null }
            if (foundIp != null) {
                BASE_URL = "http://$foundIp:3000"
                Log.i("ApiService", "✨ Backend discovered at: $BASE_URL")
                BASE_URL
            } else {
                Log.w("ApiService", "❌ Auto-discovery failed. Backend not found in subnet.")
                null
            }
        }
    }

    private fun getLocalIpAddress(): String? {
        try {
            val interfaces = java.net.NetworkInterface.getNetworkInterfaces()
            while (interfaces.hasMoreElements()) {
                val iface = interfaces.nextElement()
                val addresses = iface.inetAddresses
                while (addresses.hasMoreElements()) {
                    val addr = addresses.nextElement()
                    if (!addr.isLoopbackAddress && addr is java.net.Inet4Address) {
                        return addr.hostAddress
                    }
                }
            }
        } catch (e: Exception) {
            Log.e("ApiService", "Error getting local IP", e)
        }
        return null
    }

    suspend fun sendTransaction(txn: UpiTransaction): String {
        return withContext(Dispatchers.IO) {
            try {
                val json = JSONObject().apply {
                    put("amount", txn.amount)
                    put("type", txn.type)
                    put("merchant", txn.merchant ?: "")
                    put("upi_id", txn.upiId ?: "")
                    put("bank", txn.bank ?: "")
                    put("txn_id", txn.txnId ?: "")
                    put("raw_sms", txn.rawSms)
                    put("timestamp", txn.timestamp)
                }

                val url = URL("$BASE_URL/api/transactions")
                val conn = url.openConnection() as HttpURLConnection
                conn.apply {
                    requestMethod = "POST"
                    setRequestProperty("Content-Type", "application/json; charset=UTF-8")
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("x-api-key", API_KEY)
                    connectTimeout = 10000
                    readTimeout = 10000
                    doOutput = true
                }

                conn.outputStream.use { it.write(json.toString().toByteArray(Charsets.UTF_8)) }

                val responseCode = conn.responseCode
                if (responseCode == 201) {
                    "OK"
                } else {
                    val errorStream = conn.errorStream?.bufferedReader()?.readText() ?: "No error body"
                    "Server error $responseCode: $errorStream"
                }
            } catch (e: Exception) {
                "Network Error: ${e.message}"
            }
        }
    }

    /** Test connection to backend — used in MainActivity */
    suspend fun testConnection(): Boolean {
        return try {
            val url = URL("$BASE_URL/api/health")
            val conn = url.openConnection() as HttpURLConnection
            conn.setRequestProperty("x-api-key", API_KEY)
            conn.connectTimeout = 5000
            val code = conn.responseCode
            conn.disconnect()
            code == 200
        } catch (e: Exception) {
            false
        }
    }
}
