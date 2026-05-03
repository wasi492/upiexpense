package com.upitracker.app

import java.text.SimpleDateFormat
import java.util.*

data class UpiTransaction(
    val amount: Double,
    val type: String,           // "debit" or "credit"
    val merchant: String?,
    val upiId: String?,
    val bank: String?,
    val txnId: String?,
    val rawSms: String,
    val timestamp: String       // ISO 8601
)

object UpiParser {

    // Known bank/UPI sender IDs
    private val BANK_SENDERS = setOf(
        "HDFCBK", "SBIINB", "ICICIB", "AXISBK", "KOTAKB",
        "PAYTMB", "PHONEPE", "GPAY", "BHIMUPI", "YESBNK",
        "INDBNK", "PNBSMS", "BOIIND", "CANBNK", "CENTBK",
        "IDBIBK", "RBLBNK", "SCBNK", "HDFCBANK", "SBIPSG",
        "ATMMSG", "CBSSBI", "UNIONB", "SYNBNK", "FEDERAL"
    )

    private val UPI_KEYWORDS = listOf(
        "upi", "imps", "neft", "debited", "credited",
        "transaction", "payment", "transferred", "sent",
        "received", "a/c", "acct", "ref no"
    )

    fun isUpiSms(sender: String, body: String): Boolean {
        val s = sender.uppercase()
        val b = body.lowercase()
        val isBankSender = BANK_SENDERS.any { s.contains(it) }
        val hasUpiKeyword = UPI_KEYWORDS.any { b.contains(it) }
        return isBankSender || hasUpiKeyword
    }

    fun parse(body: String, sender: String): UpiTransaction? {
        return try {
            val amount = extractAmount(body) ?: return null
            val type = extractType(body)
            val merchant = extractMerchant(body)
            val upiId = extractUpiId(body)
            val bank = extractBank(sender, body)
            val txnId = extractTxnId(body)
            val timestamp = ISO_FORMAT.format(Date())

            UpiTransaction(
                amount = amount,
                type = type,
                merchant = merchant,
                upiId = upiId,
                bank = bank,
                txnId = txnId,
                rawSms = body,
                timestamp = timestamp
            )
        } catch (e: Exception) {
            null
        }
    }

    /** Extract amount — handles formats: Rs.500, INR 1,234.56, ₹500.00 */
    private fun extractAmount(body: String): Double? {
        val patterns = listOf(
            Regex("""(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)""", RegexOption.IGNORE_CASE),
            Regex("""([\d,]+(?:\.\d{1,2})?)\s*(?:INR|Rs\.?|₹)""", RegexOption.IGNORE_CASE),
            Regex("""amount\s*(?:of|:)?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)""", RegexOption.IGNORE_CASE)
        )
        for (pattern in patterns) {
            val match = pattern.find(body)
            if (match != null) {
                return match.groupValues[1].replace(",", "").toDoubleOrNull()
            }
        }
        return null
    }

    /** Determine debit or credit */
    private fun extractType(body: String): String {
        val b = body.lowercase()
        val creditWords = listOf("credited", "received", "credit", "deposited", "added")
        val debitWords = listOf("debited", "deducted", "debit", "paid", "sent", "transferred")
        return when {
            creditWords.any { b.contains(it) } -> "credit"
            debitWords.any { b.contains(it) } -> "debit"
            else -> "debit"
        }
    }

    /** Extract merchant name */
    private fun extractMerchant(body: String): String? {
        val patterns = listOf(
            Regex("""(?:to|at|for)\s+([A-Za-z0-9][A-Za-z0-9\s\.\-&']{2,30})(?:\s+(?:on|via|upi|ref|txn|\.|,|$))""", RegexOption.IGNORE_CASE),
            Regex("""VPA\s+\S+@\S+\s+\(([^)]+)\)""", RegexOption.IGNORE_CASE),
            Regex("""merchant\s*:?\s*([A-Za-z0-9][A-Za-z0-9\s]{2,25})""", RegexOption.IGNORE_CASE)
        )
        for (pattern in patterns) {
            val match = pattern.find(body)
            if (match != null) {
                val name = match.groupValues[1].trim()
                if (name.isNotBlank() && name.length > 2) return name
            }
        }
        return null
    }

    /** Extract UPI ID (format: xxx@yyy) */
    private fun extractUpiId(body: String): String? {
        val pattern = Regex("""[\w.\-+]+@[\w\-]+""")
        return pattern.find(body)?.value
    }

    /** Extract bank name from sender */
    private fun extractBank(sender: String, body: String): String {
        val s = sender.uppercase()
        return when {
            s.contains("HDFC") -> "HDFC Bank"
            s.contains("SBI") || s.contains("SBIPSG") -> "SBI"
            s.contains("ICICI") -> "ICICI Bank"
            s.contains("AXIS") -> "Axis Bank"
            s.contains("KOTAK") -> "Kotak Bank"
            s.contains("PAYTM") -> "Paytm"
            s.contains("PHONE") -> "PhonePe"
            s.contains("YES") -> "Yes Bank"
            s.contains("PNB") -> "PNB"
            s.contains("UNION") -> "Union Bank"
            s.contains("FEDERAL") -> "Federal Bank"
            s.contains("INDUS") -> "IndusInd Bank"
            else -> "Bank"
        }
    }

    /** Extract transaction reference ID */
    private fun extractTxnId(body: String): String? {
        val patterns = listOf(
            Regex("""(?:UPI\s*Ref|Ref\s*No|Txn\s*ID|Ref\s*ID|Transaction\s*ID)\s*:?\s*([A-Z0-9]{8,22})""", RegexOption.IGNORE_CASE),
            Regex("""(?:UPI Ref No|UPI ref)[:\s]+(\d{12,18})""", RegexOption.IGNORE_CASE),
            Regex("""Ref\s*#\s*([A-Z0-9]{8,20})""", RegexOption.IGNORE_CASE)
        )
        for (pattern in patterns) {
            val match = pattern.find(body)
            if (match != null) return match.groupValues[1]
        }
        return null
    }

    private val ISO_FORMAT = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply {
        timeZone = TimeZone.getTimeZone("UTC")
    }
}
