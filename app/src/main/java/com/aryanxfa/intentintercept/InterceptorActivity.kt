package com.aryanxfa.intentintercept

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

private const val TAG = "IntentIntercept"

/**
 * Launcher activity that doubles as a upi:// intent handler.
 *
 * When another app fires an implicit ACTION_VIEW for a upi:// link, this
 * activity shows up in the chooser alongside real UPI apps. Picking it
 * dumps the intent's action, URI, query params, and extras instead of
 * acting on the payment, so you can see exactly what was sent.
 */
class InterceptorActivity : AppCompatActivity() {

    private lateinit var tvDump: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_interceptor)

        tvDump = findViewById(R.id.tvIntentDump)

        findViewById<android.widget.Button>(R.id.btnCopy).setOnClickListener {
            copyToClipboard(tvDump.text.toString())
        }
        findViewById<android.widget.Button>(R.id.btnClear).setOnClickListener {
            tvDump.text = placeholderText()
        }

        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIntent(intent)
    }

    private fun handleIntent(intent: Intent) {
        val isPlainLaunch = intent.action == Intent.ACTION_MAIN && intent.data == null
        val text = if (isPlainLaunch) placeholderText() else dumpIntent(intent)
        tvDump.text = text
        Log.d(TAG, text)
    }

    private fun dumpIntent(intent: Intent): String = buildString {
        appendLine("=== Intercepted Intent ===")
        appendLine("Action: ${intent.action}")
        appendLine("Data (URI): ${intent.dataString}")

        intent.data?.let { uri ->
            appendLine("  scheme: ${uri.scheme}")
            appendLine("  host: ${uri.host}")
            appendLine("  path: ${uri.path}")
            if (!uri.query.isNullOrEmpty()) {
                appendLine("  query params:")
                for (name in uri.queryParameterNames) {
                    appendLine("    $name = ${uri.getQueryParameter(name)}")
                }
            }
        }

        appendLine("Type: ${intent.type}")
        appendLine("Package: ${intent.`package`}")
        appendLine("Component: ${intent.component}")
        appendLine("Categories: ${intent.categories}")
        appendLine("Flags: 0x${Integer.toHexString(intent.flags)}")

        val extras = intent.extras
        if (extras != null && !extras.isEmpty) {
            appendLine("Extras:")
            for (key in extras.keySet()) {
                @Suppress("DEPRECATION")
                val value = extras.get(key)
                appendLine("  $key (${value?.javaClass?.simpleName}) = $value")
            }
        } else {
            appendLine("Extras: (none)")
        }
    }

    private fun placeholderText(): String = """
        No intent captured yet.

        This app registers itself as a handler for upi:// links. Trigger a
        UPI payment in the app you're debugging and pick "Intent
        Interceptor" from the chooser to see its exact intent contents here.

        You can also fire a test intent directly via adb:

        adb shell am start -a android.intent.action.VIEW \
          -d "upi://pay?pa=test@upi&pn=Test&am=1&cu=INR" \
          com.aryanxfa.intentintercept

        Everything shown here is also logged to Logcat under the tag
        "$TAG" (adb logcat -s $TAG).
    """.trimIndent()

    private fun copyToClipboard(text: String) {
        val clipboard = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("Intercepted intent", text))
        Toast.makeText(this, "Copied to clipboard", Toast.LENGTH_SHORT).show()
    }
}
