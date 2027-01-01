package com.alfonsogordon.quartermaster;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.content.Context;
@CapacitorPlugin(name="QMWidget")
public class QMWidgetPlugin extends Plugin {
    @PluginMethod public void sync(PluginCall call){
        JSArray jobs=call.getArray("jobs",new JSArray());
        getContext().getSharedPreferences("qm_widget",Context.MODE_PRIVATE).edit().putString("jobs",jobs.toString()).apply();
        DispatchWidget.refresh(getContext());
        call.resolve();
    }
    @PluginMethod public void consume(PluginCall call){
        JSObject result=new JSObject();
        String id=((MainActivity)getActivity()).consumeStaff();
        if(id!=null)result.put("id",id);
        call.resolve(result);
    }
}
