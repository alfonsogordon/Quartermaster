package com.alfonsogordon.quartermaster;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.os.SystemClock;
import android.widget.RemoteViews;
import org.json.*;
import java.util.*;

public class DispatchWidget extends AppWidgetProvider {
    static final String NEXT="qm.widget.NEXT", PREV="qm.widget.PREV", REFRESH="qm.widget.REFRESH";
    static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences("qm_widget",Context.MODE_PRIVATE);}
    static int[] ids(Context c){return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c,DispatchWidget.class));}
    static List<JSONObject> jobs(Context c){
        List<JSONObject> out=new ArrayList<>();
        try{JSONArray arr=new JSONArray(prefs(c).getString("jobs","[]"));for(int i=0;i<arr.length();i++){JSONObject j=arr.getJSONObject(i);if(j.optLong("end")>System.currentTimeMillis())out.add(j);}}catch(JSONException ignored){}
        return out;
    }
    static void refresh(Context c){int[] ids=ids(c);if(ids.length==0)return;for(int id:ids)render(c,id,0);schedule(c);}
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){refresh(c);}
    @Override public void onDeleted(Context c,int[] ids){for(int id:ids)prefs(c).edit().remove("selected_"+id).apply();}
    @Override public void onDisabled(Context c){((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).cancel(alarm(c));}
    @Override public void onReceive(Context c,Intent i){
        super.onReceive(c,i);String a=i.getAction();
        if(NEXT.equals(a)||PREV.equals(a)){int id=i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,-1);for(int valid:ids(c))if(valid==id)render(c,id,NEXT.equals(a)?1:-1);}
        else if(REFRESH.equals(a))refresh(c);
    }
    static PendingIntent alarm(Context c){return PendingIntent.getBroadcast(c,0,new Intent(c,DispatchWidget.class).setAction(REFRESH),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static void schedule(Context c){
        long now=System.currentTimeMillis(),time=now+15*60*1000;for(JSONObject j:jobs(c))time=Math.min(time,j.optLong("end")+2000);
        ((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).set(AlarmManager.RTC,time,alarm(c));
    }
    static PendingIntent cycle(Context c,int id,String action){Intent i=new Intent(c,DispatchWidget.class).setAction(action).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);return PendingIntent.getBroadcast(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static PendingIntent open(Context c,int id,String staff){Intent i=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);if(staff!=null)i.putExtra("qm_staff",staff);return PendingIntent.getActivity(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    static void render(Context c,int id,int delta){
        List<JSONObject> active=jobs(c);int index=0;String selected=prefs(c).getString("selected_"+id,"");
        for(int k=0;k<active.size();k++)if(active.get(k).optString("id").equals(selected))index=k;
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.dispatch_widget);
        v.setOnClickPendingIntent(R.id.prev,cycle(c,id,PREV));v.setOnClickPendingIntent(R.id.next,cycle(c,id,NEXT));
        JSONObject j=null;
        if(!active.isEmpty()){index=Math.floorMod(index+delta,active.size());j=active.get(index);prefs(c).edit().putString("selected_"+id,j.optString("id")).apply();}
        v.setOnClickPendingIntent(R.id.scene,open(c,id,j==null?null:j.optString("id")));
        v.setOnClickPendingIntent(R.id.staff_name,open(c,id,j==null?null:j.optString("id")));
        v.setTextViewText(R.id.staff_name,j==null?"No active dispatches":j.optString("name")+"  ·  "+(index+1)+"/"+active.size());
        v.setTextViewText(R.id.job_name,j==null?"Open The Supply Corps":j.optString("job")+" · "+j.optString("weather"));
        long now=System.currentTimeMillis(),end=j==null?now:j.optLong("end"),start=j==null?now:j.optLong("start");
        int progress=(int)Math.max(0,Math.min(100,(now-start)*100.0/Math.max(1,end-start)));
        v.setProgressBar(R.id.job_progress,100,progress,false);
        v.setTextViewText(R.id.progress_label,j==null?"Ready":progress+"% complete");
        v.setChronometer(R.id.eta,SystemClock.elapsedRealtime()+Math.max(0,end-now),null,j!=null);
        if(android.os.Build.VERSION.SDK_INT>=24)v.setChronometerCountDown(R.id.eta,true);
        v.setViewVisibility(R.id.eta,j==null||android.os.Build.VERSION.SDK_INT<24?android.view.View.GONE:android.view.View.VISIBLE);
        int[] frames={R.id.frame0,R.id.frame1,R.id.frame2,R.id.frame3};
        for(int k=0;k<frames.length;k++)v.setImageViewBitmap(frames[k],picture(j,k));
        AppWidgetManager.getInstance(c).updateAppWidget(id,v);
    }
    // Native lightweight four-frame illustration, not a background WebGL session.
    static Bitmap picture(JSONObject j,int phase){
        Bitmap b=Bitmap.createBitmap(192,112,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        float damage=j==null?0:(float)j.optDouble("damage"),rain=j==null?0:(float)j.optDouble("rain"),light=j==null?1:(float)j.optDouble("light",1);
        p.setShader(new LinearGradient(0,0,0,72,0xff526269,0xff9d9f8f,Shader.TileMode.CLAMP));c.drawRect(0,0,192,112,p);p.setShader(null);
        rect(c,p,0,45,192,112,damage>.5?0xff665645:0xff62674e);
        p.setColor(0xff51483b);Path road=new Path();road.moveTo(85,45);road.lineTo(107,45);road.lineTo(181,112);road.lineTo(11,112);road.close();c.drawPath(road,p);
        Random r=new Random(1915);for(int k=0;k<18;k++){float x=r.nextInt(192),y=49+r.nextInt(62);if(Math.abs(x-96)<(y-43)*.7)continue;p.setColor(0xff474538);c.drawOval(x-4,y-2,x+4,y+2,p);if(damage>.35){p.setColor(rain>.1?0xff838f8b:0xff3d342c);c.drawOval(x-2,y-1,x+3,y+1,p);}}
        for(int k=0;k<8;k++){float x=k<4?12+k*17:128+(k-4)*16,y=58+(k%4)*7;
            rect(c,p,x-2,y-24,x+2,y,0xff493e32);
            if(damage<.55){p.setColor(0xff46513c);c.drawOval(x-10,y-38,x+10,y-17,p);}else{p.setColor(0xff493e32);p.setStrokeWidth(2);c.drawLine(x,y-17,x-7,y-27,p);}}
        if(j!=null){
            String transport=j.optString("transport");
            p.setColor(0xff33372d);c.drawOval(75,99,117,106,p);
            float swing=(float)Math.sin(phase*Math.PI/2)*6;
            if(transport.equals("road")&&j.optInt("type")>=4||j.optInt("type")>=4&&!transport.equals("horse")&&!transport.equals("mule")){
                block(c,p,73,74,119,99,0xff777353);block(c,p,83,62,109,80,0xff99977a);p.setColor(0xff242823);c.drawCircle(79,99,7,p);c.drawCircle(113,99,7,p);p.setColor(0xff8a8975);c.drawLine(79-swing,99,79+swing,99,p);c.drawLine(113-swing,99,113+swing,99,p);
            }else{
                if(j.optInt("type")==2||j.optInt("type")==3){p.setColor(0xff242823);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(2);c.drawCircle(83,95,9,p);c.drawCircle(109,95,9,p);c.drawLine(83,95,96,82,p);c.drawLine(96,82,109,95,p);p.setStyle(Paint.Style.FILL);}
                block(c,p,87,83+swing/2,94,100+swing/2,0xff655e46);block(c,p,98,83-swing/2,105,100-swing/2,0xff655e46);
                block(c,p,84,63,108,85,0xff817859);block(c,p,79,66-swing/2,85,84-swing/2,0xff6c644a);block(c,p,108,66+swing/2,114,84+swing/2,0xff6c644a);
                block(c,p,89,48,103,63,0xffb48f6b);block(c,p,86,46,106,52,0xff777052);block(c,p,90,66,102,81,0xff9e8861);
            }
        }
        p.setColor(Color.argb((int)(100*rain),213,226,229));p.setStrokeWidth(.7f);for(int k=0;k<45*rain;k++){float x=(k*43+phase*5)%192,y=(k*29+phase*13)%112;c.drawLine(x,y,x-3,y+8,p);}
        if(light<.8)rect(c,p,0,0,192,112,Color.argb((int)((1-light)*95),17,25,40));
        return b;
    }
    static void rect(Canvas c,Paint p,float x,float y,float x2,float y2,int col){p.setColor(col);c.drawRect(x,y,x2,y2,p);}
    static void block(Canvas c,Paint p,float x,float y,float x2,float y2,int col){rect(c,p,x,y,x2,y2,col);rect(c,p,x2-3,y,x2,y2,0x44222222);}
}
