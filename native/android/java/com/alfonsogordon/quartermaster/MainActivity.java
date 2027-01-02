package com.alfonsogordon.quartermaster;
import android.os.Bundle;
import android.content.Intent;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    private String pendingStaff;
    QMBundleStore bundles;
    @Override public void onCreate(Bundle state) {
        pendingStaff=getIntent().getStringExtra("qm_staff");
        registerPlugin(QMWidgetPlugin.class);
        registerPlugin(QMUpdaterPlugin.class);
        try {
            bundles=new QMBundleStore(this);
            java.io.File content=bundles.boot();
            if(content!=null)bridgeBuilder.setServerPath(new com.getcapacitor.ServerPath(com.getcapacitor.ServerPath.PathType.BASE_PATH,content.getAbsolutePath()));
        } catch(Exception e){android.util.Log.w("QMUpdates","Using bundled game",e);bundles=null;}
        super.onCreate(state); immersive();
        if(bundles!=null&&bundles.trial())new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(()->{
            if(!isFinishing()&&!isDestroyed()&&bundles.trial())try{bundles.rollback();recreate();}catch(Exception e){android.util.Log.w("QMUpdates","Rollback failed",e);}
        },45000);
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
