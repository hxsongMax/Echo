package cn.zjb.echo;
import android.app.*;
import android.os.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.*;
import android.view.*;
import android.media.ExifInterface;
import org.json.*;
import java.io.*;
import java.util.*;

import java.util.concurrent.*;
public class Main extends Activity{
 WebView w;
 ExecutorService worker=Executors.newSingleThreadExecutor();
 File dir,shot;
 SharedPreferences pref;
 volatile String pending,scan;
 void receiveCode(String wire){
  try{
   scan=QrCodec.unpack(wire);
   js("receivePack(Echo.scanData())");
  }catch(Exception e){js("scanError()");}
 }
 void readPoster(Uri uri)throws Exception{
  if(uri==null)throw new IOException();
  BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;
  try(InputStream in=stream(uri)){BitmapFactory.decodeStream(in,null,o);}
  o.inJustDecodeBounds=false;o.inSampleSize=1;
  while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>2304)o.inSampleSize*=2;
  Bitmap b;
  try(InputStream in=stream(uri)){b=BitmapFactory.decodeStream(in,null,o);}
  if(b==null)throw new IOException();
  int w=b.getWidth(),h=b.getHeight();
  int[] pixels=new int[w*h];b.getPixels(pixels,0,w,0,0,w,h);b.recycle();
  String value=QrCodec.read(new com.google.zxing.RGBLuminanceSource(w,h,pixels));
  if(value==null)js("scanError('没有找到清晰的二维码')");
  else receiveCode(value);
 }
 File staged;
 File picture(String id){
  File file=new File(dir,id);
  return file.exists()?file:new File(staged,id);
 }
 protected void onNewIntent(Intent i){
  super.onNewIntent(i);
  if("cn.zjb.echo.TODAY".equals(i.getAction()))js("window.go&&go(0)");
 }
 void js(String code){runOnUiThread(()->w.evaluateJavascript(code,null));}
 public void onCreate(Bundle b){
 super.onCreate(b);
 dir=getFilesDir();staged=new File(getCacheDir(),"drafts");staged.mkdirs();
 Reminder.channel(this); shot=new File(getCacheDir(),"shot.jpg");pref=Reminder.prefs(this);
 w=new WebView(this);w.setBackgroundColor(Color.TRANSPARENT);
 android.widget.FrameLayout root=new android.widget.FrameLayout(this);root.addView(w);
 // Keep the mark visible during a cold WebView start, including on slow devices.
 root.setForeground(getDrawable(R.drawable.launch));
 root.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i.consumeSystemWindowInsets();});
 setContentView(root);
 w.getSettings().setJavaScriptEnabled(true);
 w.getSettings().setAllowFileAccess(false);
 w.getSettings().setAllowContentAccess(false);
 w.addJavascriptInterface(new Bridge(),"Echo");
 w.setWebViewClient(new WebViewClient(){
 @Override public void onPageFinished(WebView v,String url){
  if(root.getForeground()==null)return;
  v.postVisualStateCallback(1,new WebView.VisualStateCallback(){
   @Override public void onComplete(long requestId){root.setForeground(null);}
  });
 }
 public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){return !"https://echo.local/index.html".equals(q.getUrl().toString());}
 public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){
 String f=q.getUrl().getLastPathSegment();
 try{
 if("echo.local".equals(q.getUrl().getHost())&&f!=null){
 if(f.matches("[a-f0-9-]+[.]jpg"))return new WebResourceResponse("image/jpeg",null,new FileInputStream(picture(f)));
 if(f.matches("[a-z]+[.](html|css|js)"))return new WebResourceResponse(f.endsWith("js")?"application/javascript":f.endsWith("css")?"text/css":"text/html","UTF-8",getAssets().open(f));
 }
 }catch(Exception ignored){}
 return new WebResourceResponse("text/plain","UTF-8",null);
 }});
 w.loadUrl("https://echo.local/index.html");
 Reminder.set(this,false);
 }
 public void onConfigurationChanged(android.content.res.Configuration config){
 super.onConfigurationChanged(config);
 js("window.theme&&theme()");
 }
 public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
 super.onRequestPermissionsResult(code,permissions,results);
 if(code==11||code==15){
  if(results.length>0&&results[0]==0)new Bridge().pick(code-10);
  else if(code==15)js("scanError('相机未授权，可从相册选择')");
  else js("toast('相机未授权，请在系统设置中开启')");
 }
 if(code==8){if(results.length>0&&results[0]==0&&image!=null)album();else js("toast('未授权保存图片')");}
 if(code==7&&(results.length==0||results[0]!=0))js("toast('通知未授权，请在系统设置中开启')");
 }
 public void onBackPressed(){js("back()");}
 public void onPause(){if(w!=null){js("window.sceneryPause&&sceneryPause(true)");w.onPause();}super.onPause();}
 public void onResume(){super.onResume();if(w!=null){w.onResume();js("window.sceneryPause&&sceneryPause(false);window.tick&&tick()");}}
 public void onDestroy(){worker.shutdown();super.onDestroy();}
 void permission(){if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},7);}
 String name(){return UUID.randomUUID()+".jpg";}
 String jpeg(Bitmap b)throws Exception{
 String id=name();
 try(OutputStream out=new FileOutputStream(new File(staged,id))){if(!b.compress(Bitmap.CompressFormat.JPEG,93,out))throw new IOException();}
 return id;
 }
 ReportImage report;
 File image;
 void album(){
  if(Build.VERSION.SDK_INT<29&&checkSelfPermission("android.permission.WRITE_EXTERNAL_STORAGE")!=0){
   requestPermissions(new String[]{"android.permission.WRITE_EXTERNAL_STORAGE"},8);return;
  }
  File file=image;
  worker.execute(()->{
   Uri uri=null;
   try{
    ContentValues cv=new ContentValues();
    cv.put("_display_name",file.getName());cv.put("mime_type","image/png");
    if(Build.VERSION.SDK_INT>=29){cv.put("relative_path","Pictures/Echo");cv.put("is_pending",1);}
    uri=getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,cv);
    if(uri==null)throw new IOException();
    try(InputStream in=new FileInputStream(file);OutputStream out=getContentResolver().openOutputStream(uri)){Archive.copy(in,out,Long.MAX_VALUE);}
    if(Build.VERSION.SDK_INT>=29){cv.clear();cv.put("is_pending",0);getContentResolver().update(uri,cv,null,null);}
    js("toast('已保存到相册')");
   }catch(Exception e){
    if(uri!=null)try{getContentResolver().delete(uri,null,null);}catch(Exception ignored){}
    js("toast('保存失败，请检查相册权限和空间')");
   }
  });
 }
 class Bridge{
 @JavascriptInterface public String scanData(){String s=scan;scan=null;return s;}
 @JavascriptInterface public String wire(String json){try{return QrCodec.encode(json);}catch(Exception e){return "";}}
 @JavascriptInterface public String matrix(String text){try{return QrCodec.matrix(text);}catch(Exception e){return "";}}
 @JavascriptInterface public boolean savePoster(){
  try{report.close();report=null;album();return true;}catch(Exception e){return false;}
 }
 @JavascriptInterface public boolean beginImage(int height){
  if(report!=null)try{report.close();}catch(Exception ignored){}
  try{
   File[] old=getCacheDir().listFiles();
   if(old!=null)for(File f:old)if(f.getName().matches("Echo-[0-9]+[.]png")&&f.lastModified()<System.currentTimeMillis()-86400000L)f.delete();
   image=new File(getCacheDir(),"Echo-"+System.currentTimeMillis()+".png");
   report=new ReportImage(image,height);return true;
  }catch(Exception e){return false;}
 }
 @JavascriptInterface public boolean appendImage(String data){
  try{report.append(data);return true;}catch(Exception e){return false;}
 }
 @JavascriptInterface public boolean sendImage(){
  try{
   report.close();report=null;
   Uri uri=Uri.parse("content://cn.zjb.echo.camera/"+image.getName());
   Intent share=new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM,uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
   share.setClipData(ClipData.newRawUri("Echo",uri));
   runOnUiThread(()->{try{startActivity(Intent.createChooser(share,"分享 Echo"));}catch(Exception e){js("toast('请保存后分享')");}});
   return true;
  }catch(Exception e){return false;}
 }
 @JavascriptInterface public void album(){runOnUiThread(()->Main.this.album());}

 @JavascriptInterface public boolean night(){return (getResources().getConfiguration().uiMode&48)==32;}
 @JavascriptInterface public void haptic(boolean success){
  runOnUiThread(()->w.performHapticFeedback(success?
   (Build.VERSION.SDK_INT>=30?HapticFeedbackConstants.CONFIRM:HapticFeedbackConstants.VIRTUAL_KEY)
   :HapticFeedbackConstants.CLOCK_TICK));
 }
 @JavascriptInterface public String read(){return pref.getString("db","");}
 @JavascriptInterface public boolean save(String data){synchronized(Main.this){
 String previous=pref.getString("db","");
 boolean ok,renamed;
 try{
  JSONObject next=new JSONObject(data);
  Set<String> refs=Archive.photos(next);
  JSONObject old=previous.isEmpty()?null:new JSONObject(previous);
  renamed=old!=null&&!Agenda.addressName(old).equals(Agenda.addressName(next));
  Set<String> existing=old==null?Collections.emptySet():Archive.photos(old);
  for(String id:refs){
   File dest=new File(dir,id);
   if(dest.exists()||existing.contains(id))continue;
   File source=new File(staged,id);
   if(!source.isFile()||!source.renameTo(dest))throw new IOException();
  }
  SharedPreferences.Editor editor=pref.edit();
  if(old!=null&&!pref.contains("beforeV2")&&old.optInt("version")==1&&next.optInt("version")==2)editor.putString("beforeV2",previous);
  ok=editor.putString("db",data).commit();
  if(!ok){
   SharedPreferences.Editor rollback=pref.edit();
   if(previous.isEmpty())rollback.remove("db");else rollback.putString("db",previous);
   rollback.commit();
  }
 }catch(Exception e){return false;}
 if(ok){Reminder.set(Main.this,false,renamed);worker.execute(()->clean());}return ok;
 }}
 @JavascriptInterface public String crop(String data){
 try{byte[] bytes=android.util.Base64.decode(data,0);String id=name();try(OutputStream o=new FileOutputStream(new File(staged,id))){o.write(bytes);}return id;}catch(Exception e){return "";}
 }
 @JavascriptInterface public void bars(boolean night){runOnUiThread(()->{
 int color=Color.parseColor(night?"#0e1a31":"#eaf4ff");
 getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);w.setBackgroundColor(color);((View)w.getParent()).setBackgroundColor(color);
 getWindow().getDecorView().setSystemUiVisibility(night?0:8208);
 });}
 @JavascriptInterface public void exit(){runOnUiThread(()->moveTaskToBack(true));}
 @JavascriptInterface public String pendingData(){return pending;}
 @JavascriptInterface public void notifications(){runOnUiThread(()->{
  try{startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));}
  catch(Exception e){js("toast('请从系统设置打开 Echo 通知')");}
 });}
 @JavascriptInterface public void ask(){runOnUiThread(()->permission());}
 @JavascriptInterface public void accept(){if(pending!=null&&save(pending)){pending=null;runOnUiThread(()->w.loadUrl("https://echo.local/index.html"));}else js("toast('恢复失败')");}
 @JavascriptInterface public void pick(int mode){runOnUiThread(()->{
 try{
 if((mode==1||mode==5)&&checkSelfPermission("android.permission.CAMERA")!=0){
  requestPermissions(new String[]{"android.permission.CAMERA"},mode+10);return;
 }
 if(mode==5){startActivityForResult(new Intent(Main.this,QrScan.class),5);return;}
 Intent i;
 if(mode==1){
 Uri u=Uri.parse("content://cn.zjb.echo.camera/shot");
 shot.delete();
 i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,u).addFlags(3);
 i.setClipData(ClipData.newRawUri("shot",u));
 }else if(mode==3)i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/zip").putExtra(Intent.EXTRA_TITLE,"Echo-"+java.time.LocalDate.now()+".zip");
 else i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mode==2||mode==6?"image/*":"application/zip").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,mode==2);
 startActivityForResult(i,mode);
 }catch(Exception e){js("toast('设备无法打开此功能')");}
 });}
 }
 synchronized void clean(){
  try{
   String data=pref.getString("db",null);
   if(data==null)return;
   Set<String> ids=Archive.photos(new JSONObject(data));
   File[] files=dir.listFiles();
   if(files!=null)for(File f:files)if(f.getName().matches("[a-f0-9-]{36}[.]jpg")&&!ids.contains(f.getName()))f.delete();
   File[] temps=staged.listFiles();
   if(temps!=null)for(File f:temps)if(f.lastModified()<System.currentTimeMillis()-86400000L)f.delete();
  }catch(Exception ignored){}
 }
 InputStream stream(Uri u)throws Exception{return u==null?new FileInputStream(shot):getContentResolver().openInputStream(u);}
 void photo(Uri u)throws Exception{
 BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;
 try(InputStream in=stream(u)){BitmapFactory.decodeStream(in,null,o);}
 o.inJustDecodeBounds=false;o.inSampleSize=1;
 while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>3200)o.inSampleSize*=2;
 Bitmap b;
 try(InputStream in=stream(u)){b=BitmapFactory.decodeStream(in,null,o);}
 if(b==null)throw new IOException();
 int rot=1;
 try(InputStream in=stream(u)){rot=new ExifInterface(in).getAttributeInt("Orientation",1);}catch(Exception ignored){}
 Matrix m=new Matrix();float s=Math.min(1f,2800f/Math.max(b.getWidth(),b.getHeight()));
 m.setScale(s,s);
 m.postRotate(new int[]{0,0,0,180,180,90,90,-90,-90}[Math.max(0,Math.min(rot,8))]);
 if(rot==2||rot==4||rot==5||rot==7)m.postScale(-1,1);
 Bitmap out=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);
 String id=jpeg(out);b.recycle();out.recycle();
 js("imported('"+id+"')");
 }
 void backup(Uri u)throws Exception{
  String data=pref.getString("db","{}");
  Archive.write(data,dir,getContentResolver().openOutputStream(u,"wt"));
  js("toast('备份已保存')");
 }
 void restore(Uri u)throws Exception{
  pending=Archive.read(stream(u),staged,file->{
   BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;
   BitmapFactory.decodeFile(file.getPath(),o);
   if(o.outWidth<=0||o.outHeight<=0||Math.max(o.outHeight,o.outWidth)>3200||!"image/jpeg".equals(o.outMimeType))throw new IOException();
   o.inJustDecodeBounds=false;o.inSampleSize=4;
   Bitmap test=BitmapFactory.decodeFile(file.getPath(),o);
   if(test==null)throw new IOException();
   test.recycle();
  });
  js("validate(Echo.pendingData())");
 }
 protected void onActivityResult(int m,int result,Intent i){
 super.onActivityResult(m,result,i);
 if(m==5){
  if(result==2)new Bridge().pick(6);
  else if(result==3)js("scanError('相机暂时无法使用')");
  else if(result==RESULT_OK&&i!=null)worker.execute(()->receiveCode(i.getStringExtra("wire")));
  return;
 }
 if(result!=RESULT_OK){if(m==1)shot.delete();return;}
 js("busy(true)");
 worker.execute(()->{
 try{
 if(m==6)readPoster(i.getData());else if(m==1)photo(null);
 else if(m==2){ClipData c=i.getClipData();if(c==null)photo(i.getData());else for(int j=0;j<c.getItemCount();j++)photo(c.getItemAt(j).getUri());}
 else if(m==3)backup(i.getData());else if(m==4)restore(i.getData());
 }catch(Exception e){js("toast('操作失败，请检查文件和剩余空间')");}
 finally{if(m==1)shot.delete();js("busy(false)");}
 });
 }
}
