package com.upitracker.app

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.clickable
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import android.annotation.SuppressLint
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.animation.Crossfade

// ── Colors ───────────────────────────────────────────
val DarkBg = Color(0xFF0A0E1A)
val CardBg = Color(0xFF1A2340)
val AccentBlue = Color(0xFF6387FF)
val AccentGreen = Color(0xFF00D4AA)
val AccentRed = Color(0xFFFF5A7E)
val TextSecondary = Color(0xFF8899CC)

class MainActivity : ComponentActivity() {

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        // Permissions result handled in composable
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                UpiTrackerApp()
            }
        }
    }

    @Composable
    fun UpiTrackerApp() {
        val scope = rememberCoroutineScope()
        var permissionsGranted by remember { mutableStateOf(checkPermissions()) }
        var backendConnected by remember { mutableStateOf<Boolean?>(null) }
        var recentTransactions by remember { mutableStateOf<List<UpiTransaction>>(emptyList()) }
        var statusMessage by remember { mutableStateOf("Initializing...") }
        var currentScreen by remember { mutableStateOf("home") }

        // Check backend on start
        LaunchedEffect(Unit) {
            withContext(Dispatchers.IO) {
                statusMessage = "Connecting to backend..."
                var ok = ApiService.testConnection()
                
                if (!ok) {
                    statusMessage = "Searching for backend on network..."
                    val discoveredUrl = ApiService.discoverBackend(this@MainActivity)
                    if (discoveredUrl != null) {
                        ok = true
                    }
                }
                
                backendConnected = ok
                statusMessage = if (ok) "✅ Connected to ${ApiService.BASE_URL}" else "❌ Backend not found"
            }
        }

        Crossfade(targetState = currentScreen, label = "screen_transition") { screen ->
            if (screen == "dashboard") {
                BackHandler { currentScreen = "home" }
                DashboardScreen(onBack = { currentScreen = "home" })
            } else {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(DarkBg)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(20.dp)
                    ) {
                // Header
                AppHeader()
                Spacer(Modifier.height(20.dp))

                // Status Cards
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    StatusCard(
                        modifier = Modifier.weight(1f),
                        title = "SMS Permission",
                        value = if (permissionsGranted) "Granted ✅" else "Denied ❌",
                        color = if (permissionsGranted) AccentGreen else AccentRed
                    )
                    StatusCard(
                        modifier = Modifier.weight(1f),
                        title = "Backend",
                        value = when (backendConnected) {
                            true -> "Online ✅"
                            false -> "Offline ❌"
                            null -> "Checking..."
                        },
                        color = when (backendConnected) {
                            true -> AccentGreen
                            false -> AccentRed
                            null -> TextSecondary
                        }
                    )
                }

                Spacer(Modifier.height(16.dp))

                // Permission button if not granted
                if (!permissionsGranted) {
                    Button(
                        onClick = {
                            requestPermissionLauncher.launch(arrayOf(
                                Manifest.permission.RECEIVE_SMS,
                                Manifest.permission.READ_SMS
                            ))
                            permissionsGranted = checkPermissions()
                        },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("📱 Grant SMS Permissions", fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(12.dp))
                }

                // Info Card
                InfoCard(backendConnected)

                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = { currentScreen = "dashboard" },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = AccentGreen),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("📊 Open Web Dashboard", color = Color.Black, fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(12.dp))

                Button(
                    onClick = {
                        val fakeSms = "Dear Customer, INR 450.00 debited from your a/c for UPI txn at Zomato. UPI Ref: TXN987654321. -ICICI Bank"
                        val parsed = UpiParser.parse(fakeSms, "15555215554")
                        if (parsed != null) {
                            statusMessage = "Sending..."
                            kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.Main).launch {
                                val result = ApiService.sendTransaction(parsed)
                                if (result == "OK") {
                                    statusMessage = "Test transaction sent! Check dashboard."
                                } else {
                                    statusMessage = "Error: $result"
                                }
                            }
                        } else {
                            statusMessage = "Parser failed on test SMS."
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("🧪 Send Test Transaction", color = Color.White, fontWeight = FontWeight.Bold)
                }

                Spacer(Modifier.height(16.dp))

                // Status message
                Text(
                    text = statusMessage,
                    color = TextSecondary,
                    fontSize = 13.sp
                )

                Spacer(Modifier.height(16.dp))

                // Recent transactions (if any captured this session)
                if (recentTransactions.isNotEmpty()) {
                    Text(
                        "Recent Captures",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                    Spacer(Modifier.height(8.dp))
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(recentTransactions) { txn ->
                            TransactionItem(txn)
                        }
                    }
                } else {
                    EmptyState()
                }
                }
            }
        }
    }
}

    @Composable
    fun AppHeader() {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.horizontalGradient(listOf(AccentBlue, AccentGreen)),
                    RoundedCornerShape(16.dp)
                )
                .padding(20.dp)
        ) {
            Column {
                Text("₹ UPI Expense Tracker", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("Auto SMS → Backend → Dashboard", color = Color.White.copy(0.75f), fontSize = 13.sp)
            }
        }
    }

    @Composable
    fun StatusCard(modifier: Modifier, title: String, value: String, color: Color) {
        Card(
            modifier = modifier,
            colors = CardDefaults.cardColors(containerColor = CardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(Modifier.padding(14.dp)) {
                Text(title, color = TextSecondary, fontSize = 11.sp)
                Spacer(Modifier.height(4.dp))
                Text(value, color = color, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }

    @Composable
    fun InfoCard(connected: Boolean?) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = CardBg),
            shape = RoundedCornerShape(12.dp)
        ) {
            Column(Modifier.padding(16.dp)) {
                Text("How It Works", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Spacer(Modifier.height(10.dp))
                listOf(
                    "📩" to "Receives UPI SMS automatically in background",
                    "🔍" to "Parses amount, merchant, bank from SMS",
                    "☁️" to "Sends data to your backend API",
                    "📊" to "View analytics on the web dashboard"
                ).forEach { (icon, text) ->
                    Row(Modifier.padding(vertical = 3.dp)) {
                        Text(icon, fontSize = 14.sp)
                        Spacer(Modifier.width(8.dp))
                        Text(text, color = TextSecondary, fontSize = 13.sp)
                    }
                }
                if (connected == false) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        "⚠️ Start backend: cd backend && node index.js",
                        color = AccentRed,
                        fontSize = 12.sp
                    )
                }
            }
        }
    }

    @Composable
    fun TransactionItem(txn: UpiTransaction) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = CardBg),
            shape = RoundedCornerShape(10.dp)
        ) {
            Row(
                modifier = Modifier.padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(txn.merchant ?: "Unknown", color = Color.White, fontWeight = FontWeight.SemiBold)
                    Text(txn.bank ?: "", color = TextSecondary, fontSize = 12.sp)
                }
                Column(horizontalAlignment = Alignment.End) {
                    val amtColor = if (txn.type == "debit") AccentRed else AccentGreen
                    val prefix = if (txn.type == "debit") "-" else "+"
                    Text("$prefix₹${txn.amount}", color = amtColor, fontWeight = FontWeight.Bold)
                    Text(txn.type.uppercase(), color = TextSecondary, fontSize = 11.sp)
                }
            }
        }
    }

    @Composable
    fun EmptyState() {
        Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("📩", fontSize = 48.sp)
                Spacer(Modifier.height(12.dp))
                Text("Waiting for UPI SMS", color = Color.White, fontWeight = FontWeight.Bold)
                Text("Make a UPI payment to see it here", color = TextSecondary, fontSize = 13.sp)
            }
        }
    }

    private fun checkPermissions(): Boolean {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECEIVE_SMS) ==
                PackageManager.PERMISSION_GRANTED &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS) ==
                PackageManager.PERMISSION_GRANTED
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Composable
    fun DashboardScreen(onBack: () -> Unit) {
        // Now uses the single shared URL from ApiService
        val dashboardUrl = ApiService.BASE_URL

        Column(Modifier.fillMaxSize().background(DarkBg)) {
            // A simple back bar
            Row(
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("⬅ Back", color = AccentBlue, fontWeight = FontWeight.Bold, modifier = Modifier.clickable { onBack() })
            }
            AndroidView(
                factory = { context ->
                    WebView(context).apply {
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        webViewClient = WebViewClient()
                        loadUrl(dashboardUrl)
                    }
                },
                modifier = Modifier.fillMaxSize()
            )
        }
    }
}
