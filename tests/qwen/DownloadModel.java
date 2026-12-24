package app.m4self.planner;
import java.net.URL;
import java.io.*;
import java.security.MessageDigest;
public class DownloadModel {
 public static void main(String[] args) throws Exception {
  if(ModelDownload.permitted(new URL("http://huggingface.co/x"))||ModelDownload.permitted(new URL("https://huggingface.co.evil.example/x"))||ModelDownload.permitted(new URL("https://user@huggingface.co/x"))||!ModelDownload.permitted(new URL("https://cas-bridge.xethub.hf.co/x")))throw new AssertionError("URL allowlist");
  boolean large=args[0].equals("large");
  var c=ModelDownload.open(large);
  try(var in=c.getInputStream();var out=new FileOutputStream(args[1])){
   byte[] buf=new byte[1048576];long total=0;int n;while((n=in.read(buf))!=-1){total+=n;if(total>1500000000L)throw new IOException("Size");out.write(buf,0,n);}
  }finally{c.disconnect();}
 }
}
