package cn.zjb.echo;

import com.google.zxing.*;
import com.google.zxing.common.*;
import com.google.zxing.qrcode.*;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.*;

/** Pure Java transport. Each symbol is self-contained, even for split sets. */
final class QrCodec {
 static final int MAX=32768, WIRE=1100;
 static String encode(String json) throws IOException {
  if(json.length()>MAX)return "";
  byte[] raw=json.getBytes(StandardCharsets.UTF_8);
  if(raw.length>MAX)return "";
  ByteArrayOutputStream out=new ByteArrayOutputStream();
  try(DeflaterOutputStream zip=new DeflaterOutputStream(out)){zip.write(raw);}
  String compressed="ECHO1Z:"+Base64.getUrlEncoder().withoutPadding().encodeToString(out.toByteArray());
  if(raw.length+6<=WIRE&&raw.length+6<=compressed.length())return "ECHO1:"+json;
  return compressed.length()<=WIRE?compressed:"";
 }
 static String unpack(String text) throws Exception {
  if(text==null||text.length()>4096)throw new IOException();
  if(text.startsWith("ECHO1:"))return text.substring(6);
  if(!text.startsWith("ECHO1Z:"))throw new IOException();
  byte[] data=Base64.getUrlDecoder().decode(text.substring(7));
  Inflater z=new Inflater();
  try{
   z.setInput(data);
   byte[] raw=new byte[MAX+1];
   int n=0;
   while(!z.finished()){
    int part=z.inflate(raw,n,raw.length-n);
    if(part==0||n+part>MAX)throw new IOException();
    n+=part;
   }
   if(z.getRemaining()!=0)throw new IOException();
   return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(raw,0,n)).toString();
  }finally{z.end();}
 }
 static String matrix(String wire)throws WriterException{
  if(wire.isEmpty()||wire.getBytes(StandardCharsets.UTF_8).length>WIRE)return "";
  Map<EncodeHintType,Object> hints=new EnumMap<>(EncodeHintType.class);
  hints.put(EncodeHintType.CHARACTER_SET,"UTF-8");
  hints.put(EncodeHintType.ERROR_CORRECTION,ErrorCorrectionLevel.M);
  hints.put(EncodeHintType.MARGIN,4);
  BitMatrix b=new QRCodeWriter().encode(wire,BarcodeFormat.QR_CODE,1,1,hints);
  StringBuilder bits=new StringBuilder();
  for(int y=0;y<b.getHeight();y++)for(int x=0;x<b.getWidth();x++)bits.append(b.get(x,y)?'1':'0');
  return bits.toString();
 }
 static String read(LuminanceSource image){
  Map<DecodeHintType,Object> hints=new EnumMap<>(DecodeHintType.class);
  hints.put(DecodeHintType.TRY_HARDER,true);
  hints.put(DecodeHintType.CHARACTER_SET,"UTF-8");
  for(int pass=0;pass<2;pass++)try{
   BinaryBitmap b=new BinaryBitmap(new HybridBinarizer(pass==0?image:image.invert()));
   return new QRCodeReader().decode(b,hints).getText();
  }catch(ReaderException|RuntimeException ignored){}
  return null;
 }
}

