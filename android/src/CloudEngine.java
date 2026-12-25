package app.m4self.planner;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** Opt-in, user-owned token. Only one fixed HTTPS destination; no credential in WebView storage. */
final class CloudEngine {
    private static final String SLOT=LocalVault.CLOUD;
    private static final String MODEL="deepseek-v4.1-flash-1017";
    private final LocalVault vault;
    private String secret="",answer="",message="";
    private boolean busy=false;
    private long requestId=0;
    private HttpURLConnection connection;
    CloudEngine(LocalVault vault) {
        this.vault=vault;
        try { JSONObject r=new JSONObject(vault.read(SLOT)); if(r.optBoolean("ok")&&!r.isNull("value")){String k=r.optString("value");if(valid(k))secret=k;} }catch(Exception ignored){}
    }
    private static boolean valid(String k){return k!=null&&k.matches("tf_sk_[A-Za-z0-9_-]{8,240}");}
    synchronized boolean setKey(String k){
        if(!valid(k)||!vault.write(SLOT,k))return false;
        cancel();secret=k;return true;
    }
    synchronized boolean removeKey(){cancel();if(!vault.remove(SLOT))return false;secret="";return true;}
    synchronized String state(){
        try{return new JSONObject().put("ready",!secret.isEmpty()).put("busy",busy).put("requestId",requestId).put("answer",answer).put("message",message).toString();}
        catch(Exception e){return "{}";}
    }
    synchronized long ask(String messages){
        if(busy||secret.isEmpty()||messages==null||messages.length()>24000)return -1;
        final JSONArray input;
        try {
            input=new JSONArray(messages);
            if(input.length()<2||input.length()>10)return -1;
            for(int i=0;i<input.length();i++){
                JSONObject m=input.getJSONObject(i);
                String role=m.getString("role"),content=m.getString("content");
                if((i==0?!"system".equals(role):!("user".equals(role)||"assistant".equals(role)))||content.length()>12000||m.length()!=2)return -1;
            }
            if(!"user".equals(input.getJSONObject(input.length()-1).getString("role")))return -1;
        }catch(Exception e){return -1;}
        busy=true; answer="";message="Отправляю запрос…";
        final long id=++requestId; final String key=secret;
        new Thread(()->request(id,key,input),"m4self-cloud").start();
        return id;
    }
    private void request(long id,String key,JSONArray messages){
        HttpURLConnection c=null; String text="",error="";
        try{
            byte[] body=new JSONObject().put("model",MODEL).put("messages",messages).put("stream",false).put("max_tokens",900).toString().getBytes(StandardCharsets.UTF_8);
            c=(HttpURLConnection)new URL("https://ai.tryflama.com/v1/chat/completions").openConnection();
            synchronized(this){if(id!=requestId)return;connection=c;}
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(60000);
            c.setRequestMethod("POST");c.setDoOutput(true);c.setFixedLengthStreamingMode(body.length);
            c.setRequestProperty("Authorization","Bearer "+key);c.setRequestProperty("Content-Type","application/json");c.setRequestProperty("Accept","application/json");
            try(OutputStream out=c.getOutputStream()){out.write(body);}
            int code=c.getResponseCode();
            if(code==401||code==403)error="Ключ отклонён. Проверь подключение.";
            else if(code==429)error="Лимит облачного ИИ. Попробуй позже.";
            else if(code==402)error="Бесплатный доступ недоступен. Оплата не выполнена.";
            else if(code!=200)error="Сервис ИИ недоступен (HTTP "+code+").";
            else {
                try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                    byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(out.size()+n>262144)throw new java.io.IOException();out.write(b,0,n);}
                    JSONObject obj=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
                    text=obj.getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content","").trim();
                    if(text.isEmpty()||"null".equals(text))error="ИИ вернул пустой ответ. Попробуй ещё раз.";
                    else if(text.length()>16000)text=text.substring(0,16000);
                }
            }
        }catch(Exception ex){error="Не удалось связаться с облачным ИИ. Проверь интернет.";}
        finally{
            if(c!=null)c.disconnect();
            synchronized(this){if(id==requestId){connection=null;busy=false;answer=text;message=error;}}
        }
    }
    synchronized void cancel(){requestId++;busy=false;answer="";message="";if(connection!=null){connection.disconnect();connection=null;}}
}
