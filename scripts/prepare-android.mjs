import { existsSync } from 'node:fs';
import { readFile, writeFile, cp } from 'node:fs/promises';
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
xml=xml.replace(/<activity\b[^>]*>/g, tag=> /android:name="(?:\.MainActivity|[^" ]+\.MainActivity)"/.test(tag) ? tag.replace(/\sandroid:screenOrientation="[^"]*"/g,'').replace(/\sandroid:resizeableActivity="[^"]*"/g,'').replace(/>$/, ' android:screenOrientation="portrait" android:resizeableActivity="true">') : tag);
await writeFile(manifest,xml);
const styles=dir+'/res/values/styles.xml';
let style=await readFile(styles,'utf8');
if(!style.includes('windowSplashScreenAnimatedIcon')){
  style=style.replace('<item name="android:background">@drawable/splash</item>','<item name="windowSplashScreenBackground">#202F25</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/qm_icon</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
}
await writeFile(styles,style);
await cp('native/android/java',dir+'/java',{recursive:true});
await cp('native/android/res',dir+'/res',{recursive:true});
if(existsSync('native/tests'))await cp('native/tests','android/app/src/androidTest/java',{recursive:true});
xml=await readFile(manifest,'utf8');
if(!xml.includes('DispatchWidget'))xml=xml.replace('</application>',`<receiver android:name=".DispatchWidget" android:exported="false">
    <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter>
    <meta-data android:name="android.appwidget.provider" android:resource="@xml/dispatch_widget_info"/>
    </receiver></application>`);
if(!xml.includes('android.permission.REQUEST_INSTALL_PACKAGES'))xml=xml.replace('</manifest>','<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" /></manifest>');
await writeFile(manifest,xml);
const gradle='android/app/build.gradle';
const version=JSON.parse(await readFile('package.json','utf8')).version;
let buildGradle=(await readFile(gradle,'utf8')).replace(/versionName "[^"]+"/,`versionName "${version}"`).replace(/versionCode \d+/,`versionCode ${Number(version.match(/alpha\.(\d+)$/)[1])}`);
 // Keep the established alpha application ID for career and update continuity.
 if(/applicationIdSuffix "\.alpha\d+"/.test(buildGradle))buildGradle=buildGradle.replace(/applicationIdSuffix "\.alpha\d+"/,'applicationIdSuffix ".alpha4"');
 else buildGradle=buildGradle.replace('buildTypes {','buildTypes {\n        debug { applicationIdSuffix ".alpha4" }');
 if(!buildGradle.includes('QM_SIGNING_FILE'))buildGradle=buildGradle.replace('buildTypes {',`signingConfigs {
        qmAlpha {
            if (System.getenv("QM_SIGNING_FILE")) {
                storeFile file(System.getenv("QM_SIGNING_FILE"))
                storePassword System.getenv("QM_SIGNING_PASSWORD")
                keyAlias System.getenv("QM_SIGNING_ALIAS") ?: "androiddebugkey"
                keyPassword System.getenv("QM_SIGNING_KEY_PASSWORD") ?: System.getenv("QM_SIGNING_PASSWORD")
            }
        }
    }
    buildTypes {`).replace('debug { applicationIdSuffix ".alpha4" }',`debug {
            applicationIdSuffix ".alpha4"
            if (System.getenv("QM_SIGNING_FILE")) signingConfig signingConfigs.qmAlpha
        }`);
 await writeFile(gradle,buildGradle);
 const strings=dir+'/res/values/strings.xml';
 let stringXml=await readFile(strings,'utf8');
 stringXml=stringXml.replace(/(<string name="app_name">)[^<]*(<\/string>)/,'$1The Supply Corps$2').replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/,'$1The Supply Corps$2');
 await writeFile(strings,stringXml);
console.log('Quartermaster Android wrapper prepared, assets packaged offline.');
