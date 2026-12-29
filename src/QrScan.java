package cn.zjb.echo;

import android.app.Activity;
import android.content.Intent;
import android.graphics.*;
import android.hardware.Camera;
import android.os.*;
import android.view.*;
import android.widget.*;
import com.google.zxing.PlanarYUVLuminanceSource;
import java.util.*;
import java.util.concurrent.*;

@SuppressWarnings("deprecation")
public final class QrScan extends Activity implements TextureView.SurfaceTextureListener {
 private final ExecutorService decoder=Executors.newSingleThreadExecutor();
 private TextureView video;
 private FrameLayout root;
 private Camera camera;
 private boolean resumed,leaving;
 private int generation;
 private int dp(float d){return Math.round(d*getResources().getDisplayMetrics().density);}
 public void onCreate(Bundle b){
  super.onCreate(b);
  root=new FrameLayout(this);root.setBackgroundColor(0xff071429);
  video=new TextureView(this);video.setSurfaceTextureListener(this);root.addView(video);
  root.addView(new View(this){
   final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
   protected void onDraw(Canvas c){
    float x=getWidth()/2f,y=getHeight()/2f,r=Math.min(x,y)*.77f;
    RectF box=new RectF(x-r,y-r,x+r,y+r);
    paint.setStyle(Paint.Style.FILL);paint.setColor(0x95041227);
    Path p=new Path();p.setFillType(Path.FillType.EVEN_ODD);
    p.addRect(0,0,getWidth(),getHeight(),Path.Direction.CW);
    p.addRoundRect(box,dp(23),dp(23),Path.Direction.CW);c.drawPath(p,paint);
    paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(dp(2));paint.setColor(0xffa1eaff);
    c.drawRoundRect(box,dp(23),dp(23),paint);
    paint.setTextAlign(Paint.Align.CENTER);paint.setStyle(Paint.Style.FILL);paint.setColor(Color.WHITE);
    paint.setTextSize(dp(17));c.drawText("将任务二维码放入框内",x,y-r-dp(32),paint);
    paint.setTextSize(dp(14));c.drawText("识别后可先核对，再导入",x,y+r+dp(42),paint);
   }
  });
  LinearLayout bar=new LinearLayout(this);
  for(String s:new String[]{"取消","从相册选择"}){
   TextView v=new TextView(this);v.setTextColor(Color.WHITE);v.setTextSize(16);v.setText(s);v.setGravity(Gravity.CENTER);
   v.setOnClickListener(t->{if(!s.equals("取消"))setResult(2);finish();});
   bar.addView(v,new LinearLayout.LayoutParams(0,dp(56),1));
  }
  FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM);lp.bottomMargin=dp(46);
  root.addView(bar,lp);setContentView(root);
 }
 public void onResume(){super.onResume();resumed=true;if(video.isAvailable())start();}
 public void onPause(){resumed=false;stop();super.onPause();}
 public void onDestroy(){decoder.shutdownNow();super.onDestroy();}
 public void onSurfaceTextureAvailable(SurfaceTexture t,int w,int h){start();}
 public void onSurfaceTextureSizeChanged(SurfaceTexture t,int w,int h){}
 public void onSurfaceTextureUpdated(SurfaceTexture t){}
 public boolean onSurfaceTextureDestroyed(SurfaceTexture t){stop();return true;}
 private void stop(){
  generation++;
  Camera old=camera;camera=null;
  if(old!=null){try{old.stopPreview();}catch(RuntimeException ignored){}old.release();}
 }
 private void start(){
  if(!resumed||camera!=null||leaving)return;
  try{
   Camera.CameraInfo info=new Camera.CameraInfo();
   int id=0;
   for(;id<Camera.getNumberOfCameras();id++){Camera.getCameraInfo(id,info);if(info.facing==Camera.CameraInfo.CAMERA_FACING_BACK)break;}
   if(id==Camera.getNumberOfCameras()){id=0;Camera.getCameraInfo(id,info);}
   camera=Camera.open(id);
   Camera.Parameters params=camera.getParameters();
   Camera.Size size=Collections.min(params.getSupportedPreviewSizes(),Comparator.comparingInt(a->Math.abs(a.width-1280)+Math.abs(a.height-720)));
   params.setPreviewSize(size.width,size.height);
   params.setPreviewFormat(ImageFormat.NV21);
   if(params.getSupportedFocusModes().contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE))params.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
   camera.setParameters(params);
   int rot=getWindowManager().getDefaultDisplay().getRotation()*90;
   int angle=info.facing==Camera.CameraInfo.CAMERA_FACING_FRONT?(720-info.orientation-rot)%360:(info.orientation+360-rot)%360;
   camera.setDisplayOrientation(angle);
   int w=angle%180==0?size.width:size.height,h=angle%180==0?size.height:size.width;
   float scale=Math.max((float)root.getWidth()/w,(float)root.getHeight()/h);
   video.setLayoutParams(new FrameLayout.LayoutParams(Math.round(w*scale),Math.round(h*scale),Gravity.CENTER));
   camera.setPreviewTexture(video.getSurfaceTexture());
   camera.startPreview();sample(++generation,size.width,size.height);
  }catch(Exception e){setResult(3);finish();}
 }
 private void sample(int token,int w,int h){
  if(camera==null||token!=generation||leaving)return;
  camera.setOneShotPreviewCallback((bytes,source)->{
   if(source!=camera||token!=generation)return;
   decoder.execute(()->{
    int n=Math.min(w,h);
    String result=bytes==null?null:QrCodec.read(new PlanarYUVLuminanceSource(bytes,w,h,(w-n)/2,(h-n)/2,n,n,false));
    runOnUiThread(()->{
     if(camera==null||token!=generation)return;
     if(result==null)video.postDelayed(()->sample(token,w,h),155);
     else{leaving=true;setResult(RESULT_OK,new Intent().putExtra("wire",result));finish();}
    });
   });
  });
 }
}

