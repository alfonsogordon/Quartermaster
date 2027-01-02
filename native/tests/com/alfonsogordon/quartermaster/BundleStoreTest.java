package com.alfonsogordon.quartermaster;
import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.*;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class BundleStoreTest {
    @Test public void interruptedCorruptOfflineTrialAndRollback()throws Exception{
        Context target=InstrumentationRegistry.getInstrumentation().getTargetContext();
        Context tests=InstrumentationRegistry.getInstrumentation().getContext();
        QMBundleStore b=new QMBundleStore(target);
        b.prefs.edit().clear().commit();b.cleanup();assertNull(b.boot());
        QMBundleStore.Source good=path->tests.getAssets().open("fixture/"+path.substring("updates/".length()));
        QMBundleStore.Progress progress=(done,total)->assertTrue(done<=total);
        int v=b.nativeVersion+2;
        try{b.checkAndStage(progress,path->{throw new IOException("offline");});fail("offline download");}catch(IOException expected){}
        assertNull(b.boot());
        try{b.checkAndStage(progress,path->path.endsWith("manifest.sig")?new ByteArrayInputStream(new byte[32]):good.open(path));fail("invalid signature");}catch(Exception expected){assertFalse(expected instanceof IOException);}
        try{b.checkAndStage(progress,path->path.endsWith("bundle.js")?new ByteArrayInputStream(new byte[]{1,2}):good.open(path));fail("interrupted download");}catch(IOException expected){}
        assertEquals(0,b.staged());assertFalse(b.slot(v).exists());
        try{b.checkAndStage(progress,path->{if(!path.endsWith("index.html"))return good.open(path);byte[] data=QMBundleStore.read(good.open(path),QMBundleStore.MAX_FILE);data[0]^=1;return new ByteArrayInputStream(data);});fail("corrupted content");}catch(IOException expected){}
        assertEquals(0,b.staged());assertNull(b.boot());
        b.checkAndStage(progress,good);assertEquals(v,b.staged());assertEquals(0,b.active());
        assertEquals(b.slot(v),b.boot());assertTrue(b.trial());
        assertNull(b.boot());assertEquals(v,b.rejected());assertFalse(b.trial());
        b.prefs.edit().remove("rejected").commit();
        b.checkAndStage(progress,good);assertEquals(b.slot(v),b.boot());b.healthy(v);assertFalse(b.trial());
        assertEquals(b.slot(v),b.boot()); // verified offline startup
        b.rollback();assertNull(b.boot());assertEquals(v,b.rejected());
        b.prefs.edit().remove("rejected").commit();b.checkAndStage(progress,good); // next real WebView launch exercises activation
    }
}
