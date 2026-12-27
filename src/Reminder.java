package cn.zjb.echo;

import android.app.*;
import android.content.*;
import android.os.Build;
import java.time.*;
import org.json.*;

public class Reminder extends BroadcastReceiver {
 private static final String ACTION="cn.zjb.echo.ALARM.";
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("echo",0);}
 static void channel(Context c){
  c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("daily","学习提醒",NotificationManager.IMPORTANCE_DEFAULT));
 }
 static void schedule(Context c,JSONObject d,int slot,ZonedDateTime now){
  AlarmManager a=c.getSystemService(AlarmManager.class);
  String key="alarm"+slot;
  long at=Agenda.next(d,slot,now).toInstant().toEpochMilli();
  Intent i=new Intent(c,Reminder.class).setAction(ACTION+slot).putExtra("at",at);
  PendingIntent p=PendingIntent.getBroadcast(c,11+slot,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  if(!Agenda.enabled(d,slot)){a.cancel(p);prefs(c).edit().remove(key).apply();return;}
  prefs(c).edit().putLong(key,at).apply();
  // API 31+ may disallow exact alarms. No special permission is required.
  if(Build.VERSION.SDK_INT<31||a.canScheduleExactAlarms()){
   try{a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,p);return;}catch(SecurityException ignored){}
  }
  a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,p);
 }
 static void set(Context c,boolean force){set(c,force,false);}
 static synchronized void set(Context c,boolean force,boolean renamed){
  try{
   SharedPreferences pref=prefs(c);
   String data=pref.getString("db",null);
   if(data==null)return;
   JSONObject d=new JSONObject(data);
   ZonedDateTime now=ZonedDateTime.now();
   AlarmManager a=c.getSystemService(AlarmManager.class);
   PendingIntent legacy=PendingIntent.getBroadcast(c,0,new Intent(c,Reminder.class).setAction("echo.daily"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_NO_CREATE);
   if(legacy!=null){a.cancel(legacy);legacy.cancel();}
   for(int slot=0;slot<2;slot++){
    long at=pref.getLong("alarm"+slot,0);
    boolean dueSoon=at>0&&at<=System.currentTimeMillis()&&System.currentTimeMillis()-at<3600000;
    if(force||!dueSoon||!Agenda.enabled(d,slot))schedule(c,d,slot,now);
   }
   Agenda state=new Agenda(d,now);
   NotificationManager n=c.getSystemService(NotificationManager.class);
   if(!state.shouldShow(false)||(!Agenda.enabled(d,0)&&!Agenda.enabled(d,1)))n.cancel(1);
   else if(renamed&&n.areNotificationsEnabled()){
    // Only update an outstanding reminder. Never alert again or revive a dismissed one.
    for(android.service.notification.StatusBarNotification active:n.getActiveNotifications()){
     if(active.getId()!=1||active.getTag()!=null)continue;
     String body=state.summary();
     n.notify(1,Notification.Builder.recoverBuilder(c,active.getNotification())
      .setOnlyAlertOnce(true).setContentTitle(state.title(d,now.getHour()))
      .setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).build());
    }
   }
  }catch(Exception e){android.util.Log.w("Echo","Cannot schedule reminders",e);}
 }
 private static synchronized void fire(Context c,int slot,Intent i){
  try{
   SharedPreferences pref=prefs(c);
   String data=pref.getString("db",null);if(data==null)return;
   JSONObject d=new JSONObject(data);
   long at=i.getLongExtra("at",0);
   ZonedDateTime now=ZonedDateTime.now();
   if(at<=0||at!=pref.getLong("alarm"+slot,0)||at>System.currentTimeMillis()+2000)return;
   schedule(c,d,slot,now);
   String today=now.toLocalDate().toString();
   String key="sent"+slot;
   if(!Agenda.enabled(d,slot)||!now.toLocalDate().equals(Instant.ofEpochMilli(at).atZone(now.getZone()).toLocalDate())||
      today.equals(pref.getString(key,""))||at==pref.getLong("lastDelivery",0))return;
   Agenda state=new Agenda(d,now);
   NotificationManager n=c.getSystemService(NotificationManager.class);
   if(!state.shouldShow(slot==0)){n.cancel(1);return;}
   if(!n.areNotificationsEnabled())return;
   channel(c);
   Intent open=new Intent(c,Main.class).setAction("cn.zjb.echo.TODAY").addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
   String title=state.title(d,now.getHour());
   String body=state.summary();
   n.notify(1,new Notification.Builder(c,"daily").setSmallIcon(R.drawable.done)
    .setContentTitle(title).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body))
    .setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c,1,open,PendingIntent.FLAG_IMMUTABLE)).build());
   pref.edit().putString(key,today).putLong("lastDelivery",at).commit();
  }catch(Exception e){android.util.Log.w("Echo","Cannot deliver reminder",e);}
 }
 public void onReceive(Context c,Intent i){
  String action=i.getAction();
  if((ACTION+0).equals(action))fire(c,0,i);
  else if((ACTION+1).equals(action))fire(c,1,i);
  else set(c,true);
 }
}
