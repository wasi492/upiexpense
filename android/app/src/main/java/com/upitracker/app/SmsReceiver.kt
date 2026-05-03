package com.upitracker.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class SmsReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        messages?.forEach { smsMessage ->
            val sender = smsMessage.originatingAddress ?: ""
            val body = smsMessage.messageBody ?: ""

            Log.d("SmsReceiver", "SMS from: $sender")

            // Only process bank/UPI SMS
            if (UpiParser.isUpiSms(sender, body)) {
                val transaction = UpiParser.parse(body, sender)
                if (transaction != null) {
                    Log.d("SmsReceiver", "Parsed: $transaction")
                    // Send to backend via background service
                    kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.Dispatchers.IO).launch {
                        ApiService.sendTransaction(transaction)
                    }
                }
            }
        }
    }
}
