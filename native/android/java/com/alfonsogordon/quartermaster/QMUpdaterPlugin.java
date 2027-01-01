package com.alfonsogordon.quartermaster;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.URL;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name="QMUpdater")
public class QMUpdaterPlugin extends Plugin {
    private static final String APK="https://alfonsogordon.github.io/Quartermaster/alpha/TheSupplyCorps-alpha.apk";
    private final AtomicBoolean running=new AtomicBoolean(false);
    private static long version(PackageInfo p){
        return Build.VERSION.SDK_INT>=28?p.getLongVersionCode():p.versionCode;
    }
    @SuppressWarnings("deprecation")
    private static Signature[] certs(PackageInfo p){
        return Build.VERSION.SDK_INT>=28?(p.signingInfo==null?null:p.signingInfo.getApkContentsSigners()):p.signatures;
    }
    @PluginMethod public void install(PluginCall call){
        final int desired=call.getInt("version",0);
        if(desired<=0){call.reject("Invalid update version");return;}
        if(Build.VERSION.SDK_INT>=26&&!getContext().getPackageManager().canRequestPackageInstalls()){
            getActivity().runOnUiThread(()->{
                try{
                    getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getContext().getPackageName())));
                    JSObject r=new JSObject();r.put("permission",true);call.resolve(r);
                }catch(Exception e){call.reject("Unable to open install permission",e);}
            });return;
        }
        if(!running.compareAndSet(false,true)){call.reject("An update is already downloading");return;}
        new Thread(()->{
            File file=new File(getContext().getCacheDir(),"quartermaster-update.apk");
            HttpsURLConnection c=null;
            try{
                PackageManager pm=getContext().getPackageManager();
                int flags=Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;
                PackageInfo current=pm.getPackageInfo(getContext().getPackageName(),flags);
                if(desired<=version(current))throw new IOException("Update is not newer");
                c=(HttpsURLConnection)new URL(APK+"?version="+desired).openConnection();
                c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(30000);
                if(c.getResponseCode()!=200)throw new IOException("Download unavailable");
                long bytes=0;
                try(InputStream in=c.getInputStream();OutputStream out=new FileOutputStream(file)){
                    byte[] buf=new byte[32768];int count;
                    while((count=in.read(buf))!=-1){bytes+=count;if(bytes>100L*1024*1024)throw new IOException("APK exceeds download limit");out.write(buf,0,count);}
                }
                PackageInfo archive=pm.getPackageArchiveInfo(file.getAbsolutePath(),flags);
                if(archive==null||!current.packageName.equals(archive.packageName)||version(archive)!=desired||
                    certs(current)==null||certs(archive)==null||!Arrays.equals(certs(current),certs(archive)))
                    throw new IOException("APK package, version or signing certificate mismatch");
                Uri uri=FileProvider.getUriForFile(getContext(),getContext().getPackageName()+".fileprovider",file);
                Intent intent=new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().runOnUiThread(()->{
                    try{getActivity().startActivity(intent);call.resolve();}
                    catch(Exception e){call.reject("Android installer unavailable",e);}
                    finally{running.set(false);}
                });
            }catch(Exception e){file.delete();running.set(false);call.reject(e.getMessage(),e);}
            finally{if(c!=null)c.disconnect();}
        },"qm-apk-update").start();
    }
}
