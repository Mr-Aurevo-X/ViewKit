package be.cryptoview.desktop

import android.graphics.Color
import android.os.Bundle
import android.view.View
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Barres système sombres, comme le thème « void » de l'app.
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(Color.parseColor("#07080c")),
      navigationBarStyle = SystemBarStyle.dark(Color.parseColor("#07080c")),
    )
    super.onCreate(savedInstanceState)
    // L'app ne passe ni sous la barre d'état, ni sous la barre de navigation, ni sous le clavier.
    val root = findViewById<View>(android.R.id.content)
    root.setBackgroundColor(Color.parseColor("#07080c"))
    ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }
}
