package cn.zjb.echo;
import android.content.*;
import android.net.Uri;
import android.database.Cursor;
import android.os.ParcelFileDescriptor;
import java.io.*;
public class CameraFile extends ContentProvider {
 public boolean onCreate(){return true;}
 private boolean png(Uri u){return u.getPath()!=null&&u.getPath().matches("/Echo-[0-9]+[.]png");}
 public String getType(Uri u){return png(u)?"image/png":"image/jpeg";}
 public Cursor query(Uri u,String[] p,String s,String[] a,String o){
 if(!png(u))return null;
 File f=new File(getContext().getCacheDir(),u.getLastPathSegment());
 if(p==null)p=new String[]{"_display_name","_size"};
 android.database.MatrixCursor c=new android.database.MatrixCursor(p);
 android.database.MatrixCursor.RowBuilder row=c.newRow();
 for(String col:p)if("_display_name".equals(col))row.add(f.getName());else if("_size".equals(col))row.add(f.length());else row.add(null);
 return c;
 }
 public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
 public int delete(Uri u,String s,String[] a){return 0;}
 public Uri insert(Uri u,ContentValues v){return null;}
 public ParcelFileDescriptor openFile(Uri u,String m)throws FileNotFoundException{
 if(png(u))return ParcelFileDescriptor.open(new File(getContext().getCacheDir(),u.getLastPathSegment()),ParcelFileDescriptor.MODE_READ_ONLY);
 if(!"/shot".equals(u.getPath()))throw new FileNotFoundException();
 return ParcelFileDescriptor.open(new File(getContext().getCacheDir(),"shot.jpg"),ParcelFileDescriptor.parseMode(m));}
}
