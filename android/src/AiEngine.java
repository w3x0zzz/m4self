package app.m4self.planner;

import android.content.Context;
import android.net.Uri;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Runs only locally. No network permissions, no account, no diary access. */
public final class AiEngine {
    private static final String HASH_SMALL="b0638f08417a2d3c8652760462eb5407c6e30173cf9608ad0820757a281eea0e";
    private static final String HASH_LARGE="d2387ca2dbfee2ffabce7120d3770dadca0b293052bc2f0e138fdc940d9bc7b5";
    private static final long MAX_MODEL=1500000000L;
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private static final boolean available;
    static {boolean ok;try{System.loadLibrary("m4selfai");ok=true;}catch(Throwable e){ok=false;}available=ok;}
    private final Context context;
    private final File model,labelFile;
    private volatile boolean busy=false,cancelRequested=false,discard=false;
    private volatile String operation="";
    private volatile long requestId=0;
    private static volatile AiEngine active;
    private volatile String message="",answer="";
    public AiEngine(Context c) {
        context=c.getApplicationContext();
        model=new File(context.getFilesDir(),"qwen.gguf");
        labelFile=new File(context.getFilesDir(),"qwen-label.txt");
    }
    private static native byte[] nativeGenerate(byte[] path,byte[] prompt);
    private static native void nativeCancel();
    private static native void nativeResetCancel();
    private static void nativeProgress(byte[] partial) {
        AiEngine engine=active;
        if(engine!=null&&!engine.discard){engine.answer=new String(partial,StandardCharsets.UTF_8);if(!engine.cancelRequested)engine.message="ИИ отвечает…";}
    }
    private String label() {
        try{return new String(Files.readAllBytes(labelFile.toPath()),StandardCharsets.UTF_8);}
        catch(Exception e){return "Qwen GGUF";}
    }
    public synchronized String state() {
        try {JSONObject j=new JSONObject();j.put("available",available);j.put("ready",model.isFile());j.put("busy",busy);j.put("operation",operation);j.put("requestId",requestId);j.put("label",model.isFile()?label():"");j.put("message",message);j.put("answer",answer);return j.toString();}
        catch(Exception e){return "{}";}
    }
    private boolean begin(String msg,String op) {
        synchronized(this){if(busy||!available)return false;busy=true;cancelRequested=false;discard=false;operation=op;message=msg;answer="";return true;}
    }
    public void importFile(Uri uri) {
        if(!begin("Копирование и проверка модели…","import"))return;
        worker.execute(()->{
            File tmp=new File(context.getFilesDir(),"qwen-import.tmp");
            try(InputStream in=context.getContentResolver().openInputStream(uri);OutputStream out=new FileOutputStream(tmp)){
                if(in==null)throw new IOException("Файл недоступен");
                MessageDigest digest=MessageDigest.getInstance("SHA-256");byte[] buf=new byte[1048576];long total=0;int len;
                while((len=in.read(buf))!=-1){if(cancelRequested)throw new IOException("Отменено");total+=len;if(total>MAX_MODEL)throw new IOException("Модель слишком большая");digest.update(buf,0,len);out.write(buf,0,len);message="Копирование: "+(total/1000000)+" МБ";}
                out.flush();
                if(cancelRequested)throw new IOException("Отменено");
                StringBuilder hex=new StringBuilder();for(byte b:digest.digest())hex.append(String.format(java.util.Locale.US,"%02x",b&0xff));
                String hash=hex.toString();
                String name=hash.equals(HASH_SMALL)?"Qwen3 0.6B · Q4":hash.equals(HASH_LARGE)?"Qwen3 1.7B · Q4":null;
                if(name==null)throw new IOException("Файл не совпадает с проверенной моделью. Скачай модель по ссылке из приложения.");
                Files.move(tmp.toPath(),model.toPath(),StandardCopyOption.REPLACE_EXISTING);
                Files.write(labelFile.toPath(),name.getBytes(StandardCharsets.UTF_8));
                message="ИИ готов к работе.";
            }catch(Exception e){message="Не удалось импортировать: "+e.getMessage();}
            finally{tmp.delete();operation="";busy=false;}
        });
    }
    public void downloadModel(boolean large) {
        if(!begin("Подключаюсь к серверу модели…","download"))return;
        worker.execute(()->{
            File tmp=new File(context.getFilesDir(),"qwen-download.tmp");
            javax.net.ssl.HttpsURLConnection connection=null;
            try {
                long expectedSpace=large?1400000000L:450000000L;
                if(context.getFilesDir().getUsableSpace()<expectedSpace)throw new IOException("Недостаточно свободного места");
                connection=ModelDownload.open(large);
                long length=connection.getContentLengthLong(),total=0;
                if(length>MAX_MODEL)throw new IOException("Модель слишком большая");
                MessageDigest digest=MessageDigest.getInstance("SHA-256");
                byte[] buf=new byte[1048576];
                try(InputStream in=connection.getInputStream();FileOutputStream out=new FileOutputStream(tmp)){
                    int n;while((n=in.read(buf))!=-1){
                        if(cancelRequested)throw new IOException("Отменено");
                        total+=n;if(total>MAX_MODEL)throw new IOException("Модель слишком большая");
                        digest.update(buf,0,n);out.write(buf,0,n);
                        message="Установка ИИ: "+(total/1000000)+" МБ"+(length>0?" / "+(length/1000000)+" МБ":"");
                    }
                    out.flush();
                }
                if(cancelRequested)throw new IOException("Отменено");
                message="Проверяю целостность…";
                StringBuilder hex=new StringBuilder();for(byte b:digest.digest())hex.append(String.format(java.util.Locale.US,"%02x",b&0xff));
                if(!hex.toString().equals(large?HASH_LARGE:HASH_SMALL))throw new IOException("Контрольная сумма не совпала. Модель не установлена.");
                if(cancelRequested)throw new IOException("Отменено");
                Files.move(tmp.toPath(),model.toPath(),StandardCopyOption.REPLACE_EXISTING);
                Files.write(labelFile.toPath(),(large?"Qwen3 1.7B · Q4":"Qwen3 0.6B · Q4").getBytes(StandardCharsets.UTF_8));
                message="ИИ готов к работе.";
            }catch(Exception e){message="Не удалось установить ИИ: "+(cancelRequested?"отменено":e instanceof IOException?e.getMessage():"ошибка загрузки");}
            finally{if(connection!=null)connection.disconnect();tmp.delete();operation="";busy=false;}
        });
    }
    public synchronized long ask(String prompt) {
        if(prompt==null||prompt.length()>8000||!model.isFile()||!begin("ИИ загружается…","generate"))return -1;
        long id=++requestId;
        nativeResetCancel();
        worker.execute(()->{
            try{
                active=this;
                byte[] bytes=nativeGenerate(model.getAbsolutePath().getBytes(StandardCharsets.UTF_8),prompt.getBytes(StandardCharsets.UTF_8));
                if(!discard){answer=new String(bytes,StandardCharsets.UTF_8);message=cancelRequested?"Остановлено.":"";}
            }catch(Throwable e){if(!discard)message="Не удалось запустить ИИ. Возможно, не хватает памяти: "+e.getClass().getSimpleName();}
            finally{active=null;operation="";busy=false;if(discard){answer="";message="";}}
        });
        return id;
    }
    public void stop(){if(available&&busy){cancelRequested=true;nativeCancel();message="Остановка…";}}
    public synchronized void clear(){discard=true;answer="";message="";if(busy)stop();}
    public synchronized void remove(){if(!busy){model.delete();labelFile.delete();answer="";message="Модель удалена.";}}
}
