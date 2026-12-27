package cn.zjb.echo;

import java.io.*;
import java.util.*;
import java.util.zip.*;
import org.json.*;

// No user-controlled ZIP entry is ever used as an extraction path.
final class Archive {
 interface Check {void check(File f)throws Exception;}
 static Set<String> photos(JSONObject data)throws Exception{
  Set<String> result=new LinkedHashSet<>();
  JSONArray rows=data.getJSONArray("rows");
  for(int i=0;i<rows.length();i++){
   JSONArray pics=rows.getJSONObject(i).getJSONArray("pics");
   for(int j=0;j<pics.length();j++){
    String id=pics.getJSONObject(j).getString("id");
    if(!id.matches("[a-f0-9-]{36}[.]jpg"))throw new IOException("Invalid picture id");
    result.add(id);
   }
  }
  return result;
 }
 static void copy(InputStream in,OutputStream out,long limit)throws Exception{
  byte[] buf=new byte[32768];int n;
  while((n=in.read(buf))!=-1){if((limit-=n)<0)throw new IOException("Entry too large");out.write(buf,0,n);}
 }
 static void write(String data,File dir,OutputStream out)throws Exception{
  try(ZipOutputStream z=new ZipOutputStream(out)){
   byte[] metadata=data.getBytes("UTF-8");
   if(metadata.length>32000000)throw new IOException("Metadata too large");
   z.putNextEntry(new ZipEntry("echo.json"));z.write(metadata);z.closeEntry();
   for(String id:photos(new JSONObject(data))){
    z.putNextEntry(new ZipEntry(id));
    try(InputStream in=new FileInputStream(new File(dir,id))){copy(in,z,32000000);}
    z.closeEntry();
   }
  }
 }
 static String read(InputStream in,File dir,Check check)throws Exception{
  Map<String,String> ids=new HashMap<>();
  boolean success=false;
  try{
   String data=null;
   try(ZipInputStream z=new ZipInputStream(in)){
    ZipEntry e;
    while((e=z.getNextEntry())!=null){
     String f=e.getName();
     if(f.equals("echo.json")&&data==null){
      ByteArrayOutputStream buf=new ByteArrayOutputStream();copy(z,buf,32000000);data=buf.toString("UTF-8");
     }else if(f.matches("[a-f0-9-]{36}[.]jpg")&&!ids.containsKey(f)){
      String id=UUID.randomUUID()+".jpg";File file=new File(dir,id);
      if(!file.createNewFile())throw new IOException("File collision");
      ids.put(f,id);
      try(OutputStream out=new FileOutputStream(file)){copy(z,out,32000000);}
      check.check(file);
     }else throw new IOException("Unexpected or duplicate entry");
    }
   }
   if(data==null)throw new IOException("Missing metadata");
   JSONObject d=new JSONObject(data);
   if(!ids.keySet().containsAll(photos(d)))throw new IOException("Missing image");
   JSONArray a=d.getJSONArray("rows");
   for(int i=0;i<a.length();i++){
    JSONArray pics=a.getJSONObject(i).getJSONArray("pics");
    for(int j=0;j<pics.length();j++){
     JSONObject p=pics.getJSONObject(j);p.put("id",ids.get(p.getString("id")));
    }
   }
   String result=d.toString();
   success=true;return result;
  }finally{if(!success)for(String id:ids.values())new File(dir,id).delete();}
 }
}
