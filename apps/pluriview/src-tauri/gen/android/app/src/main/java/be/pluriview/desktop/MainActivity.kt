// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

package be.pluriview.desktop

import android.os.Bundle
import android.view.View
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

// Fond VoidGlow #030304 derrière les barres système.
private const val VOID = 0xFF030304.toInt()

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Icônes claires sur fond sombre, quel que soit le thème du téléphone.
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(VOID),
      navigationBarStyle = SystemBarStyle.dark(VOID),
    )
    super.onCreate(savedInstanceState)
    window.decorView.setBackgroundColor(VOID)

    // La page s'arrête au bord des barres système, de l'encoche et du clavier.
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }
}
