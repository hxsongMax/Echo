package cn.zjb.echo;
import android.graphics.*;
import java.io.*;
import java.util.zip.*;

// Stream strips so a long checklist never needs a single full-height bitmap.
final class ReportImage implements Closeable {
 private final DataOutputStream out;
 private final DeflaterOutputStream pixels;
 private int remaining;
 ReportImage(File file,int height)throws IOException{
  if(height<1)throw new IOException();
  remaining=height;
  out=new DataOutputStream(new BufferedOutputStream(new FileOutputStream(file)));
  out.writeLong(0x89504e470d0a1a0aL);
  ByteArrayOutputStream header=new ByteArrayOutputStream();
  DataOutputStream h=new DataOutputStream(header);
  h.writeInt(1080);h.writeInt(height);h.writeByte(8);h.writeByte(2);h.write(new byte[3]);
  chunk("IHDR",header.toByteArray(),0,13);
  pixels=new DeflaterOutputStream(new OutputStream(){
   public void write(int b)throws IOException{write(new byte[]{(byte)b},0,1);}
   public void write(byte[] b,int i,int n)throws IOException{chunk("IDAT",b,i,n);}
  });
 }
 private void chunk(String name,byte[] data,int off,int len)throws IOException{
  byte[] type=name.getBytes("US-ASCII");
  CRC32 crc=new CRC32();crc.update(type);crc.update(data,off,len);
  out.writeInt(len);out.write(type);out.write(data,off,len);out.writeInt((int)crc.getValue());
 }
 void append(String value)throws IOException{
  byte[] raw=android.util.Base64.decode(value,0);
  Bitmap b=BitmapFactory.decodeByteArray(raw,0,raw.length);
  if(b==null||b.getWidth()!=1080||b.getHeight()>remaining)throw new IOException();
  int[] row=new int[1080];byte[] rgb=new byte[3241];
  for(int y=0;y<b.getHeight();y++){
   b.getPixels(row,0,1080,0,y,1080,1);int i=1;
   for(int v:row){rgb[i++]=(byte)(v>>16);rgb[i++]=(byte)(v>>8);rgb[i++]=(byte)v;}
   pixels.write(rgb);
  }
  remaining-=b.getHeight();b.recycle();
 }
 public void close()throws IOException{
  try{pixels.close();if(remaining!=0)throw new IOException();chunk("IEND",new byte[0],0,0);}
  finally{out.close();}
 }
}
