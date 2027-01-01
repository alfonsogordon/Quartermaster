package com.alfonsogordon.quartermaster;
import android.os.Bundle;
import android.content.Intent;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    private String pendingStaff;
    @Override public void onCreate(Bundle state) {
        pendingStaff=getIntent().getStringExtra("qm_staff");
        registerPlugin(QMWidgetPlugin.class);
        registerPlugin(QMUpdaterPlugin.class);
        super.onCreate(state); immersive();
    }
    synchronized String consumeStaff(){String id=pendingStaff;pendingStaff=null;return id;}
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);
        pendingStaff=intent.getStringExtra("qm_staff");
        if(pendingStaff!=null&&pendingStaff.matches("[0-9]+")&&getBridge()!=null){
          final String id=pendingStaff;
          getBridge().getWebView().post(()->getBridge().getWebView().evaluateJavascript("if(window.QMOpenWidgetStaff) window.QMOpenWidgetStaff("+id+")",null));
        }
    }
    @Override public void onWindowFocusChanged(boolean focused) {super.onWindowFocusChanged(focused);if(focused)immersive();}
    private void immersive(){
        WindowInsetsControllerCompat controller=WindowCompat.getInsetsController(getWindow(),getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }
}
