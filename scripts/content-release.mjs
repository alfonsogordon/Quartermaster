import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const version=Number(process.env.QM_CONTENT_VERSION||JSON.parse(await readFile('package.json','utf8')).version.split('.').at(-1));
const dest=process.env.QM_CONTENT_DEST||'dist/updates';
const nativeVersion=Number(process.env.QM_NATIVE_VERSION||version);
const minNative=Number(process.env.QM_MIN_NATIVE||nativeVersion);
if(!Number.isInteger(version)||version<26||minNative<26||minNative>nativeVersion||nativeVersion>version)throw Error('Invalid release version');
const files={};await mkdir(dest+'/'+version,{recursive:true});
for(const name of ['index.html','graphics-v1.bundle.js']){
 let bytes=await readFile('dist/'+name);
 if(process.env.QM_TEST_FIXTURE==='1'&&name==='index.html')bytes=Buffer.from(bytes.toString().replaceAll('1.0.0-alpha.26','1.0.0-alpha.'+version).replace('V1 Alpha 26','V1 Alpha '+version));if(bytes.length>12*1024*1024)throw Error('Content size limit');
 files[name]={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 await copyFile('dist/'+name,dest+'/'+version+'/'+name);
}
const notes=process.env.QM_RELEASE_NOTES||'Alpha 26: signed game updates, automatic downloads, offline play and rollback.';
await writeFile(dest+'/manifest.json',JSON.stringify({schema:1,version,minNative,nativeVersion,notes,files}));
execFileSync('java',['scripts/SignContent.java',dest+'/manifest.json',dest+'/manifest.sig'],{stdio:'inherit'});
