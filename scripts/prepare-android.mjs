import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'});
if (!existsSync('android/gradlew')) cap('add','android');
cap('sync','android');
const dir='android/app/src/main';
await writeFile(dir+'/res/drawable/qm_icon.xml', `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="#202F25" android:pathData="M0,0h108v108h-108z"/>
    <path android:fillColor="#3B503B" android:pathData="M54,9L94,30V78L54,99L14,78V30Z"/>
    <path android:strokeColor="#D7C291" android:strokeWidth="2" android:fillColor="#00000000" android:pathData="M54,14L89,33V75L54,94L19,75V33Z"/>
    <path android:fillColor="#DCC99C" android:pathData="M31,35H77L81,41V73L75,79H33L27,73V41Z"/>
    <path android:strokeColor="#344332" android:strokeWidth="3" android:fillColor="#00000000" android:pathData="M29,43L54,61L79,43M29,73L45,57M79,73L63,57"/>
    <path android:fillColor="#A88E60" android:pathData="M51,24H57V33H51Z"/>
</vector>`);
const manifest=dir+'/AndroidManifest.xml';
let xml=await readFile(manifest,'utf8');
xml=xml.replace('@mipmap/ic_launcher_round','@drawable/qm_icon').replace('@mipmap/ic_launcher','@drawable/qm_icon');
await writeFile(manifest,xml);
const styles=dir+'/res/values/styles.xml';
let style=await readFile(styles,'utf8');
if(!style.includes('windowSplashScreenAnimatedIcon')){
  style=style.replace('<item name="android:background">@drawable/splash</item>','<item name="windowSplashScreenBackground">#202F25</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/qm_icon</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
}
await writeFile(styles,style);
await writeFile(dir+'/java/com/alfonsogordon/quartermaster/MainActivity.java',`package com.alfonsogordon.quartermaster;
import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) { super.onCreate(state); immersive(); }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused); if (focused) immersive();
    }
    private void immersive() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }
}
`);
const gradle='android/app/build.gradle';
const version=JSON.parse(await readFile('package.json','utf8')).version;
let buildGradle=(await readFile(gradle,'utf8')).replace(/versionName "[^"]+"/,`versionName "${version}"`).replace(/versionCode \d+/,'versionCode 4');
 // A separate alpha test APK can coexist with the original debug-signed APK; no career is overwritten.
 if(/applicationIdSuffix "\.alpha\d+"/.test(buildGradle))buildGradle=buildGradle.replace(/applicationIdSuffix "\.alpha\d+"/,'applicationIdSuffix ".alpha4"');
 else buildGradle=buildGradle.replace('buildTypes {','buildTypes {\n        debug { applicationIdSuffix ".alpha4" }');
 await writeFile(gradle,buildGradle);
 const strings=dir+'/res/values/strings.xml';
 let stringXml=await readFile(strings,'utf8');
 stringXml=stringXml.replace(/(<string name="app_name">)[^<]*(<\/string>)/,'$1Quartermaster V1 Alpha 4$2').replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/,'$1Quartermaster V1 Alpha 4$2');
 await writeFile(strings,stringXml);
console.log('Quartermaster Android wrapper prepared, assets packaged offline.');
