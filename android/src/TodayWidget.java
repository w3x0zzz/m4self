package app.m4self.planner;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Encrypted local snapshot; titles are only included by explicit opt-in, never with PIN. */
public final class TodayWidget extends AppWidgetProvider {
    private static final String BOUNDARY="app.m4self.planner.WIDGET_BOUNDARY";
    private static final String GATE="widget_privacy_gate";
    static void saveSnapshot(Context context,String input){
        LocalVault vault=new LocalVault(context);
        try{
            JSONObject parsed=new JSONObject(input),safe=new JSONObject();
            boolean privateMode=parsed.optBoolean("private",true);
            if(privateMode)context.getSharedPreferences(GATE,Context.MODE_PRIVATE).edit().putBoolean("visible",false).commit();
            safe.put("private",privateMode);
            safe.put("goals",privateMode?0:clamp(parsed.optInt("goals",0)));
            JSONObject days=new JSONObject();
            JSONArray schedule=new JSONArray();
            boolean details=!privateMode&&parsed.optBoolean("details",false);
            if(!privateMode){
                JSONObject given=parsed.optJSONObject("due");
                if(given!=null){
                    Iterator<String> keys=given.keys();
                    while(keys.hasNext()&&days.length()<3660){String day=keys.next();if(day.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))days.put(day,clamp(given.optInt(day,0)));}
                }
                if(details){
                    JSONArray entries=parsed.optJSONArray("schedule");
                    if(entries!=null)for(int i=0;i<entries.length()&&schedule.length()<100;i++){
                        JSONObject entry=entries.optJSONObject(i);if(entry==null)continue;
                        String title=entry.optString("title","");long start=entry.optLong("start",-1),end=entry.optLong("end",-1);
                        if(title.isEmpty()||start<0||end<=start||end-start>90000000L)continue;
                        schedule.put(new JSONObject().put("title",title.substring(0,Math.min(title.length(),100))).put("start",start).put("end",end).put("allDay",entry.optBoolean("allDay",false)));
                    }
                }
            }
            safe.put("due",days);safe.put("details",details);safe.put("schedule",schedule);
            String accent=parsed.optString("accent","#B99AF9");
            safe.put("accent",accent.matches("#[0-9a-fA-F]{6}")?accent:"#B99AF9");
            String next=safe.toString(),previous=read(vault);
            boolean saved=next.equals(previous)||vault.write(LocalVault.WIDGET,next);
            if(!saved)vault.remove(LocalVault.WIDGET);
            context.getSharedPreferences(GATE,Context.MODE_PRIVATE).edit().putBoolean("visible",saved&&!privateMode).commit();
            // Old releases stored only aggregate counts; stop retaining that old snapshot.
            context.getSharedPreferences("widget_counts",Context.MODE_PRIVATE).edit().clear().apply();
        }catch(Exception ignored){context.getSharedPreferences(GATE,Context.MODE_PRIVATE).edit().putBoolean("visible",false).commit();vault.remove(LocalVault.WIDGET);}
        refresh(context);
    }
    private static String read(LocalVault vault){
        try{JSONObject result=new JSONObject(vault.read(LocalVault.WIDGET));return result.optBoolean("ok")&&!result.isNull("value")?result.optString("value",""):"";}
        catch(Exception ignored){return "";}
    }
    private static int clamp(int n){return Math.min(99999,Math.max(0,n));}
    private static String count(long n){return n>999?"999+":String.valueOf(n);}
    private static String formatTime(long ms){return new SimpleDateFormat("HH:mm",Locale.US).format(new Date(ms));}
    private static String formatRange(long start,long end){return formatTime(start)+" – "+formatTime(end);}
    private static PendingIntent boundaryIntent(Context context){
        Intent i=new Intent(context,TodayWidget.class).setAction(BOUNDARY);
        return PendingIntent.getBroadcast(context,76,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void refresh(Context context){
        AppWidgetManager manager=AppWidgetManager.getInstance(context);
        int[] ids=manager.getAppWidgetIds(new ComponentName(context,TodayWidget.class));
        String raw=context.getSharedPreferences(GATE,Context.MODE_PRIVATE).getBoolean("visible",false)?read(new LocalVault(context)):"{\"private\":true}";long now=System.currentTimeMillis(),boundary=Long.MAX_VALUE;
        JSONObject snapshot=null;try{snapshot=new JSONObject(raw);}catch(Exception ignored){}
        if(snapshot!=null&&!snapshot.optBoolean("private",true)&&snapshot.optBoolean("details")){
            JSONArray schedule=snapshot.optJSONArray("schedule");
            if(schedule!=null)for(int i=0;i<schedule.length();i++){
                JSONObject e=schedule.optJSONObject(i);if(e==null)continue;
                long start=e.optLong("start"),end=e.optLong("end");
                if(start>now)boundary=Math.min(boundary,start);if(end>now)boundary=Math.min(boundary,end);
            }
        }
        for(int id:ids)update(context,manager,id,snapshot,now);
        AlarmManager alarm=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);
        if(alarm!=null){PendingIntent p=boundaryIntent(context);alarm.cancel(p);if(ids.length>0&&boundary!=Long.MAX_VALUE)alarm.set(AlarmManager.RTC,boundary,p);}
    }
    @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(BOUNDARY.equals(i.getAction()))refresh(c);}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,android.os.Bundle options){refresh(c);}
    @Override public void onDisabled(Context c){refresh(c);}
    private static void update(Context context,AppWidgetManager manager,int id,JSONObject snapshot,long now){
        RemoteViews v=new RemoteViews(context.getPackageName(),R.layout.widget_today);
        String tasks="—",goals="Цели —",status="Расписание",main="Открой m4self",time=" ",next="Далее —";
        int accent=Color.parseColor("#C5AEFF");
        try{
            if(snapshot!=null){
                if(snapshot.optBoolean("private",true)){status="Приватный режим";main="Записи скрыты";time="Открой приложение";}
                else{
                    String today=new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date(now));long sum=0;
                    JSONObject due=snapshot.optJSONObject("due");
                    if(due!=null){Iterator<String> keys=due.keys();while(keys.hasNext()){String day=keys.next();if(day.compareTo(today)<=0)sum+=clamp(due.optInt(day,0));}}
                    tasks=count(sum);goals="Цели "+count(clamp(snapshot.optInt("goals",0)));
                    if(!snapshot.optBoolean("details",false)){status="Сегодня";main="Расписание скрыто";time="Настрой виджет в m4self";}
                    else{
                        JSONObject current=null,upcoming=null;JSONArray schedule=snapshot.optJSONArray("schedule");
                        if(schedule!=null)for(int i=0;i<schedule.length();i++){
                            JSONObject e=schedule.optJSONObject(i);if(e==null)continue;
                            long start=e.optLong("start"),end=e.optLong("end");
                            if(start<=now&&now<end&&(current==null||(!e.optBoolean("allDay")&&current.optBoolean("allDay"))||(e.optBoolean("allDay")==current.optBoolean("allDay")&&start>current.optLong("start"))))current=e;
                            else if(start>now&&(upcoming==null||start<upcoming.optLong("start")))upcoming=e;
                        }
                        if(current!=null){status="Сейчас";main=current.optString("title");time=current.optBoolean("allDay")?"Весь день":formatRange(current.optLong("start"),current.optLong("end"));}
                        else if(upcoming!=null){status="Ближайшее";main=upcoming.optString("title");time=new SimpleDateFormat("d MMM · HH:mm",new Locale("ru")).format(new Date(upcoming.optLong("start")));upcoming=null;}
                        else{status="Расписание";main="Свободно";time="Нет ближайших событий";}
                        if(upcoming!=null)next="Далее "+(upcoming.optBoolean("allDay")?"весь день":formatTime(upcoming.optLong("start")))+" · "+upcoming.optString("title");
                        String raw=snapshot.optString("accent","#B99AF9");int c=Color.parseColor(raw);
                        // Lighten extremely dark custom accents for legibility.
                        accent=Color.rgb(Math.max(125,Color.red(c)),Math.max(125,Color.green(c)),Math.max(125,Color.blue(c)));
                    }
                }
            }
        }catch(Exception ignored){}
        v.setTextViewText(R.id.widget_tasks,tasks);v.setTextViewText(R.id.widget_goals,goals);
        v.setTextViewText(R.id.widget_status,status);v.setTextViewText(R.id.widget_main,main);v.setTextViewText(R.id.widget_time,time);v.setTextViewText(R.id.widget_next,next);
        v.setTextColor(R.id.widget_status,accent);v.setTextColor(R.id.widget_brand,accent);v.setTextColor(R.id.widget_goals,accent);
        Intent open=new Intent(context,MainActivity.class);open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.widget_root,PendingIntent.getActivity(context,id,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(id,v);
    }
}
