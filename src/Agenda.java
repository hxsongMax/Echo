package cn.zjb.echo;

import java.time.*;
import java.util.*;
import org.json.*;

// No Android dependencies: the same calculations are exercised on the host JVM.
final class Agenda {
 static final class Group {
  String name;
  boolean archived;
  int done,total,words;
  Group(String n,boolean a){name=n;archived=a;}
 }
 final LinkedHashMap<Long,Group> bySubject=new LinkedHashMap<>();
 int done,total,newWords;
 static boolean due(JSONObject r,ZonedDateTime now)throws JSONException{
  if(r.optBoolean("mastered"))return false;
  LocalDate today=now.toLocalDate();
  JSONArray pending=r.optJSONArray("pending");
  for(int i=0;pending!=null&&i<pending.length();i++)
   if(!LocalDate.parse(pending.getJSONObject(i).getString("day")).isAfter(today))return true;
  int k=r.getInt("done"),every=r.optInt("every"),limit=r.optInt("limit");
  LocalDate base=LocalDate.parse(r.getString("date"));
  if(every>0)return (limit==0||k<limit)&&!base.plusDays((k+1L)*every).isAfter(today);
  JSONArray plan=r.getJSONArray("plan");
  if(k>=plan.length())return false;
  int offset=plan.getInt(k);
  return offset==0?now.toInstant().toEpochMilli()>=r.getLong("start")+3600000L:!base.plusDays(offset).isAfter(today);
 }
 Agenda(JSONObject d,ZonedDateTime now)throws JSONException{
  String day=now.toLocalDate().toString();
  JSONArray subjects=d.optJSONArray("subjects");
  if(subjects==null)bySubject.put(1L,new Group("英语",false));
  else for(int i=0;i<subjects.length();i++){
   JSONObject s=subjects.getJSONObject(i);
   bySubject.put(s.getLong("id"),new Group(s.getString("name"),s.optBoolean("archived")));
  }
  Group en=bySubject.get(1L);
  JSONArray rows=d.getJSONArray("rows");
  for(int i=0;i<rows.length();i++){
   JSONObject r=rows.getJSONObject(i);
   Group g=bySubject.get(r.optLong("subject",1L));
   if(g==null)continue;
   int words=g==en&&!r.optBoolean("topic")?r.getInt("count"):0;
   if(day.equals(r.getString("date"))){
    if(words>0)newWords+=words;else{g.done++;g.total++;}
   }
   JSONArray log=r.getJSONArray("log");
   for(int j=0;j<log.length();j++){
    JSONObject h=log.getJSONObject(j);
    if(day.equals(h.getString("day"))&&"done".equals(h.optString("type","done"))){
     g.done++;g.total++;g.words+=words;
    }
   }
   if(!g.archived&&due(r,now)){g.total++;g.words+=words;}
  }
  if(newWords>0){
   en.total++;en.done++;en.words+=newWords;
  }
  for(Group g:bySubject.values()){total+=g.total;done+=g.done;}
 }
 boolean shouldShow(boolean morning){return total>0&&(morning||done<total);}
 static String addressName(JSONObject data){
  Object nick=data.opt("nickname"),full=data.opt("displayName");
  String nickname=nick instanceof String?((String)nick).trim():"";
  if(!nickname.isEmpty())return nickname;
  String name=full instanceof String?((String)full).trim():"";
  if(name.codePointCount(0,name.length())==3&&name.codePoints().allMatch(cp->Character.UnicodeScript.of(cp)==Character.UnicodeScript.HAN))
   return name.substring(name.offsetByCodePoints(0,1));
  return name;
 }
 String title(JSONObject data,int hour){
  String name=addressName(data);
  return (name.isEmpty()?"":name+"的")+(hour>=18?"晚间提醒":"今日学习")+" · 已完成 "+done+"/"+total+" 项";
 }
 String summary(){
  StringBuilder b=new StringBuilder();
  for(Group g:bySubject.values())if(g.total>0){
   if(b.length()>0)b.append("　");
   b.append(g.name).append(" ").append(g.done).append("/").append(g.total).append(" 项");
   if(g.words>0)b.append("（").append(g.words).append(" 词）");
  }
  return b.toString();
 }
 static boolean enabled(JSONObject d,int slot){
  return slot==0?d.optBoolean("morning",d.optBoolean("notify",true)):d.optBoolean("notify",true);
 }
 static ZonedDateTime next(JSONObject d,int slot,ZonedDateTime now){
  LocalTime t=LocalTime.parse(slot==0?d.optString("am","06:30"):d.optString("time","21:00"));
  ZonedDateTime candidate=now.toLocalDate().atTime(t).atZone(now.getZone());
  return candidate.isAfter(now)?candidate:now.toLocalDate().plusDays(1).atTime(t).atZone(now.getZone());
 }
}
