package cn.zjb.echo;

import java.util.*;
import java.time.*;
import java.io.*;
import java.nio.file.*;
import java.util.zip.*;
import org.json.*;

public final class NativeCheck {
 static void check(boolean b){if(!b)throw new AssertionError();}
 static byte[] pack(JSONObject d,File dir)throws Exception{
  ByteArrayOutputStream o=new ByteArrayOutputStream();
  Archive.write(d.toString(),dir,o);return o.toByteArray();
 }
 static JSONObject row(long s,String date,int words)throws Exception{
  return new JSONObject().put("subject",s).put("date",date).put("count",words).put("done",0)
   .put("pics",new JSONArray()).put("log",new JSONArray()).put("plan",new JSONArray("[1,2,6,14,30]"));
 }
 public static void main(String[] args)throws Exception{
  ZonedDateTime now=ZonedDateTime.parse("2024-02-29T06:30:00+08:00[Asia/Shanghai]");
  JSONObject en=row(1,"2024-02-28",30),math=row(2,"2023-12-31",1);
  math.put("every",5).put("limit",0).put("plan",new JSONArray());
  JSONObject d=new JSONObject().put("daily",30).put("subjects",new JSONArray("[{\"id\":1,\"name\":\"英语\"},{\"id\":2,\"name\":\"数学\"}]"))
    .put("rows",new JSONArray().put(en).put(math)).put("templates",new JSONArray("[{\"every\":5}]"));
  Agenda a=new Agenda(d,now);
  check(Agenda.addressName(d).equals(""));
  d.put("displayName","林小安");
  check(a.title(d,7).startsWith("小安的今日学习"));
  d.put("nickname","小栗子");
  check(a.title(d,21).startsWith("小栗子的晚间提醒"));
  d.put("nickname","");
  for(String name:new String[]{"林安","欧阳小安","Amy",""})check(Agenda.addressName(d.put("displayName",name)).equals(name));
  check(a.total==2&&a.done==0&&a.summary().contains("数学 0/1")&&a.shouldShow(true));
  check(Agenda.next(d,0,now).toLocalDate().equals(LocalDate.parse("2024-03-01")));
  check(Agenda.next(d,1,now).getHour()==21);
  d.put("am","08:05").put("morning",false).put("notify",true);
  check(!Agenda.enabled(d,0)&&Agenda.enabled(d,1)&&Agenda.next(d,0,now).getMinute()==5);
  math.put("limit",1).put("done",1).put("pending",new JSONArray("[{\"k\":0,\"day\":\"2024-03-01\"}]"));
  check(!Agenda.due(math,now)&&Agenda.due(math,now.plusDays(1)));
  math.put("mastered",true);check(!Agenda.due(math,now.plusDays(40)));
  math.getJSONArray("log").put(new JSONObject().put("type","skip").put("day","2024-02-29"));
  en.put("done",1);en.getJSONArray("log").put(new JSONObject().put("day","2024-02-29"));
  d.getJSONArray("rows").put(row(1,"2024-02-29",30));
  a=new Agenda(d,now);
  check(a.total==2&&a.done==2&&!a.shouldShow(false));
  d.put("rows",new JSONArray()).put("dailyOn",false);
  a=new Agenda(d,now);check(!a.shouldShow(true)&&!a.shouldShow(false));
  en.put("plan",new JSONArray("[0,1]")).put("start",now.toInstant().toEpochMilli()).put("done",0);
  check(!Agenda.due(en,now.plusMinutes(59))&&Agenda.due(en,now.plusMinutes(60)));
  System.out.println("Agenda: OK");
  File from=Files.createTempDirectory("echo-from").toFile(),to=Files.createTempDirectory("echo-to").toFile();
  String id=UUID.randomUUID()+".jpg";
  byte[] picture=Files.readAllBytes(Paths.get(args[0]));
  Files.write(from.toPath().resolve(id),picture);
  JSONObject pic=new JSONObject().put("id",id).put("box",new JSONArray("[0,0,0.3,0.8]"));
  en.getJSONArray("pics").put(pic);math.getJSONArray("pics").put(pic);
  d.put("rows",new JSONArray().put(en).put(math));
  d.put("live",false).put("lastImport",new JSONObject().put("id",71).put("count",1));
  math.put("bundleId",71).put("qrDate","2024-02-29");
  byte[] zip=pack(d,from);
  String result=Archive.read(new ByteArrayInputStream(zip),to,f->check(f.length()==picture.length));
  JSONObject restored=new JSONObject(result);
  String renamed=restored.getJSONArray("rows").getJSONObject(0).getJSONArray("pics").getJSONObject(0).getString("id");
  check(!renamed.equals(id)&&to.list().length==1&&Arrays.equals(Files.readAllBytes(to.toPath().resolve(renamed)),picture));
  check(d.similar(new JSONObject(result.replace(renamed,id))));
  try{Archive.read(new ByteArrayInputStream(Arrays.copyOf(zip,zip.length/2)),to,f->{});throw new AssertionError();}catch(IOException expected){}
  check(to.list().length==1);
  try{Archive.read(new ByteArrayInputStream(zip),to,f->{throw new IOException();});throw new AssertionError();}catch(IOException expected){}
  check(to.list().length==1);
  Files.delete(to.toPath().resolve(renamed));Files.delete(to.toPath());Files.delete(from.toPath().resolve(id));Files.delete(from.toPath());
  System.out.println("ZIP: OK");
 }
}
