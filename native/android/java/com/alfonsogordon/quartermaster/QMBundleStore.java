package com.alfonsogordon.quartermaster;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONObject;
import java.io.*;
import java.net.URL;
import java.security.*;
import java.security.cert.CertificateFactory;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;

/** Private, versioned content slots; never changes the WebView origin or career storage. */
final class QMBundleStore {
    static final String BASE="https://alfonsogordon.github.io/Quartermaster/alpha/";
    static final String[] FILES={"index.html","graphics-v1.bundle.js"};
    static final int MAX_FILE=12*1024*1024;
    final Context context;
    final SharedPreferences prefs;
    final File root;
    final int nativeVersion;
    private final PublicKey key;
    interface Source { InputStream open(String path) throws IOException; }
    interface Progress { void update(long done,long total); }
    @SuppressWarnings("deprecation")
    QMBundleStore(Context c) throws Exception {
        context=c; prefs=c.getSharedPreferences("qm-content-v1",Context.MODE_PRIVATE);
        root=new File(c.getFilesDir(),"qm-content"); if(!root.isDirectory()&&!root.mkdirs())throw new IOException("Cannot create update storage");
        PackageInfo p=c.getPackageManager().getPackageInfo(c.getPackageName(),Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES);
        nativeVersion=p.versionCode;
        android.content.pm.Signature[] certs=Build.VERSION.SDK_INT>=28?p.signingInfo.getApkContentsSigners():p.signatures;
        if(certs.length!=1)throw new GeneralSecurityException("Unexpected APK signing identity");
        key=CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(certs[0].toByteArray())).getPublicKey();
    }
    static byte[] read(InputStream in,int max) throws IOException {
        try(InputStream source=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[8192];int n;while((n=source.read(buf))!=-1){if(out.size()+n>max)throw new IOException("Update metadata too large");out.write(buf,0,n);}return out.toByteArray();
        }
    }
    static HttpsURLConnection connect(String path) throws IOException {
        HttpsURLConnection c=(HttpsURLConnection)new URL(BASE+path).openConnection();
        c.setInstanceFollowRedirects(false);c.setUseCaches(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);
        if(c.getResponseCode()!=200){c.disconnect();throw new IOException("Update unavailable");}return c;
    }
    static byte[] fetch(String path,int max) throws IOException {
        HttpsURLConnection c=connect(path);try{return read(c.getInputStream(),max);}finally{c.disconnect();}
    }
    JSONObject verify(byte[] raw,byte[] sig) throws Exception {
        String algo=key.getAlgorithm().equals("EC")?"SHA256withECDSA":"SHA256withRSA";
        java.security.Signature verifier=java.security.Signature.getInstance(algo);verifier.initVerify(key);verifier.update(raw);
        if(!verifier.verify(sig))throw new GeneralSecurityException("Content signature invalid");
        JSONObject m=new JSONObject(new String(raw,java.nio.charset.StandardCharsets.UTF_8));
        int v=m.getInt("version"),min=m.getInt("minNative"),apk=m.getInt("nativeVersion");
        if(m.getInt("schema")!=1||v<26||min<26||min>apk||apk>v||v>1000000||m.getString("notes").length()>2000)throw new IOException("Invalid content metadata");
        JSONObject files=m.getJSONObject("files");if(files.length()!=FILES.length)throw new IOException("Invalid file list");
        for(String f:FILES){JSONObject entry=files.getJSONObject(f);long n=entry.getLong("size");if(n<1||n>MAX_FILE||!entry.getString("sha256").matches("[0-9a-f]{64}"))throw new IOException("Invalid file specification");}
        return m;
    }
    static String hex(byte[] bytes){StringBuilder b=new StringBuilder();for(byte x:bytes)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();}
    static void write(File f,byte[] bytes)throws IOException{try(FileOutputStream out=new FileOutputStream(f)){out.write(bytes);out.getFD().sync();}}
    static void checkFile(File file,JSONObject spec)throws Exception{
        if(file.length()!=spec.getLong("size"))throw new IOException("Content size mismatch");
        MessageDigest digest=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1)digest.update(b,0,n);}
        if(!hex(digest.digest()).equals(spec.getString("sha256")))throw new IOException("Content checksum mismatch");
    }
    File slot(int v){return new File(root,"v"+v);}
    int active(){return prefs.getInt("active",0);}
    int staged(){return prefs.getInt("staged",0);}
    int rejected(){return prefs.getInt("rejected",0);}
    boolean trial(){return prefs.getBoolean("trial",false);}
    JSONObject installed(int v)throws Exception{
        File d=slot(v);JSONObject m=verify(read(new FileInputStream(new File(d,"manifest.json")),16384),read(new FileInputStream(new File(d,"manifest.sig")),4096));
        if(m.getInt("version")!=v||m.getInt("minNative")>nativeVersion||v<=nativeVersion)throw new IOException("Incompatible local content");
        for(String f:FILES)checkFile(new File(d,f),m.getJSONObject("files").getJSONObject(f));return m;
    }
    boolean valid(int v){if(v<=nativeVersion)return false;try{installed(v);return true;}catch(Exception e){return false;}}
    static void remove(File f){File[] children=f.listFiles();if(children!=null)for(File child:children)remove(child);f.delete();}
    void commit(SharedPreferences.Editor edit)throws IOException{if(!edit.commit())throw new IOException("Could not commit update state");}
    synchronized JSONObject checkAndStage(Progress progress)throws Exception{
        return checkAndStage(progress,path->{
            HttpsURLConnection c=connect(path);
            try{return new FilterInputStream(c.getInputStream()){@Override public void close()throws IOException{try{super.close();}finally{c.disconnect();}}};}
            catch(IOException e){c.disconnect();throw e;}
        });
    }
    synchronized JSONObject checkAndStage(Progress progress,Source source)throws Exception{
        byte[] raw=read(source.open("updates/manifest.json"),16384),sig=read(source.open("updates/manifest.sig"),4096);
        JSONObject m=verify(raw,sig);int v=m.getInt("version"),min=m.getInt("minNative");
        JSONObject result=new JSONObject();result.put("version",v);result.put("nativeVersion",nativeVersion);result.put("requiredNative",min);result.put("apkVersion",m.getInt("nativeVersion"));result.put("notes",m.getString("notes"));
        result.put("activeVersion",Math.max(active(),nativeVersion));result.put("stagedVersion",staged());result.put("rejected",v==rejected());
        if(min>nativeVersion||v<=Math.max(active(),nativeVersion)||v==rejected()||trial())return result;
        if(staged()>=v&&valid(staged()))return result;
        File temp=new File(root,"incoming");remove(temp);if(!temp.mkdir())throw new IOException("Cannot stage update");
        try{
            JSONObject files=m.getJSONObject("files");long total=0,done=0;for(String f:FILES)total+=files.getJSONObject(f).getLong("size");
            for(String f:FILES){
                JSONObject spec=files.getJSONObject(f);long expected=spec.getLong("size"),count=0;
                try(InputStream in=source.open("updates/"+v+"/"+f);FileOutputStream out=new FileOutputStream(new File(temp,f))){
                    byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1){count+=n;if(count>expected)throw new IOException("Content exceeds signed size");out.write(b,0,n);progress.update(done+count,total);}out.getFD().sync();
                }
                checkFile(new File(temp,f),spec);done+=count;
            }
            write(new File(temp,"manifest.json"),raw);write(new File(temp,"manifest.sig"),sig);
            File destination=slot(v);if(destination.exists())remove(destination);
            if(!temp.renameTo(destination))throw new IOException("Cannot activate staged directory");
            commit(prefs.edit().putInt("staged",v));result.put("stagedVersion",v);cleanup();return result;
        }finally{remove(temp);}
    }
    synchronized File boot()throws IOException{
        if(prefs.getInt("binary",0)!=nativeVersion){commit(prefs.edit().clear().putInt("binary",nativeVersion));cleanup();return null;}
        if(trial())rollback();
        int next=staged(),current=active();
        if(next>Math.max(current,nativeVersion)&&next!=rejected()&&valid(next)){
            commit(prefs.edit().putInt("previous",current).putInt("active",next).putInt("staged",0).putBoolean("trial",true));current=next;
        }else if(next!=0){commit(prefs.edit().putInt("staged",0).putInt("rejected",next));}
        if(current!=0&&!valid(current)){rollback();current=active();}
        cleanup();return current==0?null:slot(current);
    }
    synchronized void healthy(int v)throws IOException{
        if(trial()&&active()==v){commit(prefs.edit().putBoolean("trial",false));cleanup();}
    }
    synchronized void rollback()throws IOException{
        int old=active(),previous=prefs.getInt("previous",0);
        commit(prefs.edit().putInt("active",valid(previous)?previous:0).putInt("previous",0).putInt("staged",0).putInt("rejected",old).putBoolean("trial",false));cleanup();
    }
    void cleanup(){File[] all=root.listFiles();if(all==null)return;for(File f:all){String n=f.getName();if(n.matches("v[0-9]+")&&!n.equals("v"+active())&&!n.equals("v"+staged())&&!n.equals("v"+prefs.getInt("previous",0)))remove(f);}}
}
