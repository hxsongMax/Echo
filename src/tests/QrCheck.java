package cn.zjb.echo;

import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import javax.imageio.ImageIO;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.PlanarYUVLuminanceSource;

public final class QrCheck {
 static String decode(BufferedImage b){
  int w=b.getWidth(),h=b.getHeight();
  return QrCodec.read(new RGBLuminanceSource(w,h,b.getRGB(0,0,w,h,null,0,w)));
 }
 static void test(String json)throws Exception{
  String text=QrCodec.encode(json),bits=QrCodec.matrix(text);
  int n=(int)Math.sqrt(bits.length()),size=n*6;
  BufferedImage image=new BufferedImage(size,size,BufferedImage.TYPE_INT_RGB);
  byte[] frame=new byte[size*size];
  for(int y=0;y<size;y++)for(int x=0;x<size;x++){
   boolean black=bits.charAt(y/6*n+x/6)=='1';
   image.setRGB(x,y,black?0x07192d:0xffffff);
   frame[x*size+size-1-y]=(byte)(black?20:235);
  }
  if(!json.equals(QrCodec.unpack(decode(image)))||!json.equals(QrCodec.unpack(QrCodec.read(
   new PlanarYUVLuminanceSource(frame,size,size,0,0,size,size,false)))))throw new AssertionError();
  System.out.println("RGB and rotated Y OK "+text.substring(0,6)+" "+n+" modules");
 }
 public static void main(String[] args)throws Exception{
  if(args.length==1){
   System.out.println(QrCodec.unpack(decode(ImageIO.read(new File(args[0])))));return;
  }
  if(args.length==2){
   String text=QrCodec.encode(Files.readString(Paths.get(args[0])));
   Files.writeString(Paths.get(args[1]),text+"\n"+QrCodec.matrix(text));return;
  }
  String item="{\"s\":\"数学\",\"d\":\"2027-01-06\",\"t\":\"相似三角形\",\"p\":[1,2,5,7]}";
  String start="{\"v\":1,\"name\":\"本周重点\",\"items\":[";
  test(start+item+"]}");
  test(start+(item+",").repeat(55)+item+"]}");
  if(!QrCodec.encode("x".repeat(32769)).isEmpty())throw new AssertionError();
  for(String bad:new String[]{"https://example.invalid","ECHO1Z:invalid","ECHO1Z:"}){
   try{QrCodec.unpack(bad);throw new AssertionError();}catch(Exception expected){}
  }
  System.out.println("limits and invalid input OK");
 }
}
