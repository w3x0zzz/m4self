package app.m4self.planner;

import java.net.HttpURLConnection;
import java.net.URL;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/** Device authorization, encrypted user token, zero-budget official free text models only. */
final class CloudEngine {
    private static final String SLOT=LocalVault.CLOUD;
    private static final String AUTH="https://enter.pollinations.ai/api/device/";
    private static final String API="https://gen.pollinations.ai";
    private final LocalVault vault;
    private String secret="",answer="",message="",authMessage="";
    private boolean busy=false,authorizing=false;
    private long requestId=0,authId=0;
    private HttpURLConnection connection;
    CloudEngine(LocalVault vault) {
        this.vault=vault;
        try { JSONObject r=new JSONObject(vault.read(SLOT)); if(r.optBoolean("ok")&&!r.isNull("value")){String k=r.optString("value");if(k.startsWith("pollinations:")&&valid(k.substring(12)))secret=k.substring(12);} }catch(Exception ignored){}
    }
    private static boolean valid(String k){return k!=null&&k.matches("sk_[A-Za-z0-9_-]{8,500}");}
    synchronized boolean removeKey(){cancel();if(!vault.remove(SLOT))return false;secret="";return true;}
    synchronized String state(){
        try{return new JSONObject().put("ready",!secret.isEmpty()).put("busy",busy).put("authorizing",authorizing).put("authMessage",authMessage).put("requestId",requestId).put("answer",answer).put("message",message).toString();}
        catch(Exception e){return "{}";}
    }
    private static final class Reply { final int code; final JSONObject json; Reply(int code,JSONObject json){this.code=code;this.json=json;} }
    private Reply call(String url,String key,JSONObject body,int timeout,long id)throws Exception{
        HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
        if(id>=0){synchronized(this){if(id!=requestId){c.disconnect();throw new java.io.IOException();}connection=c;}}
        try{
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(timeout);
            c.setRequestProperty("Accept","application/json");
            c.setRequestProperty("User-Agent","m4self/alpha-0.08 (Android)");
            c.setUseCaches(false);
            if(key!=null)c.setRequestProperty("Authorization","Bearer "+key);
            if(body!=null){byte[] data=body.toString().getBytes(StandardCharsets.UTF_8);c.setRequestMethod("POST");c.setDoOutput(true);c.setFixedLengthStreamingMode(data.length);c.setRequestProperty("Content-Type","application/json");try(OutputStream out=c.getOutputStream()){out.write(data);}}
            int code=c.getResponseCode();
            InputStream stream=code>=200&&code<300?c.getInputStream():c.getErrorStream();
            if(stream==null)return new Reply(code,new JSONObject());
            try(InputStream in=stream;ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(out.size()+n>524288)throw new java.io.IOException();out.write(b,0,n);}
                try{return new Reply(code,new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8)));}catch(Exception e){return new Reply(code,new JSONObject());}
            }
        }finally{c.disconnect();synchronized(this){if(connection==c)connection=null;}}
    }
    synchronized boolean connect(java.util.function.Consumer<String> open){
        if(authorizing||busy)return false;
        if(!secret.isEmpty())return true;
        authorizing=true;authMessage="Подключаю…";final long id=++authId;
        new Thread(()->{
            String err="Не удалось начать вход. Проверь интернет.";
            try{
                Reply initial=call(AUTH+"code",null,new JSONObject().put("scope","usage").put("models","text").put("budget",0).put("expiry",30),15000,-1);
                if(initial.code<200||initial.code>=300)throw new java.io.IOException();
                String code=initial.json.getString("device_code"),userCode=initial.json.getString("user_code");
                if(code.length()>500||!userCode.matches("[A-Za-z0-9-]{4,32}"))throw new java.io.IOException();
                int interval=Math.max(5,Math.min(60,initial.json.optInt("interval",10)));
                long until=android.os.SystemClock.elapsedRealtime()+Math.min(1800,Math.max(30,initial.json.optInt("expires_in",1800)))*1000L;
                synchronized(this){if(id!=authId)return;authMessage="Жду разрешение в браузере…";}
                open.accept("https://enter.pollinations.ai/device?user_code="+userCode);
                err="Время входа истекло. Отправь сообщение ещё раз.";
                int failures=0;
                while(android.os.SystemClock.elapsedRealtime()<until){
                    Thread.sleep(interval*1000L);synchronized(this){if(id!=authId)return;}
                    Reply token;
                    try{
                        token=call(AUTH+"token",null,new JSONObject().put("device_code",code),20000,-1);
                    }catch(java.io.IOException e){
                        failures++;interval=Math.min(60,interval+5);
                        synchronized(this){if(id!=authId)return;authMessage="Восстанавливаю соединение…";}
                        if(failures>=6){err="Сервис входа не отвечает. Попробуй чуть позже.";break;}
                        continue;
                    }
                    String why=token.json.optString("error");
                    // Always inspect the OAuth error, even if a gateway returns 200.
                    if("slow_down".equals(why)){interval=Math.min(60,interval+5);continue;}
                    if("authorization_pending".equals(why)){
                        failures=0;synchronized(this){if(id!=authId)return;authMessage="Жду подтверждение входа…";}continue;
                    }
                    if("access_denied".equals(why)){err="Вход отменён.";break;}
                    if("expired_token".equals(why)){err="Время входа истекло. Отправь сообщение ещё раз.";break;}
                    if("invalid_grant".equals(why)){err="Код входа уже использован или истёк. Отправь сообщение ещё раз.";break;}
                    if(token.code>=200&&token.code<300&&valid(token.json.optString("access_token"))){
                        String k=token.json.getString("access_token");
                        // The device token is single-use. Persist it immediately; each
                        // inference independently checks zero budget and account balance.
                        // A failed status request must not destroy a newly issued token.
                        synchronized(this){if(id!=authId)return;if(!vault.write(SLOT,"pollinations:"+k)){err="Не удалось сохранить разрешение.";break;}secret=k;authMessage="";authorizing=false;}
                        return;
                    }
                    if(token.code==429||token.code>=500||token.code==408||token.json.length()==0){
                        failures++;interval=Math.min(60,interval+5);
                        synchronized(this){if(id!=authId)return;authMessage="Сервис входа не отвечает, повторяю…";}
                        if(failures>=6){err="Сервис входа не отвечает. Попробуй чуть позже.";break;}
                        continue;
                    }
                    err="Сервис отклонил вход (HTTP "+token.code+"). Отправь сообщение ещё раз.";break;
                }
            }catch(Exception ignored){}
            synchronized(this){if(id==authId){authorizing=false;authMessage=err;}}
        },"m4self-cloud-auth").start();return true;
    }
    synchronized long ask(String messages){
        if(busy||authorizing||secret.isEmpty()||messages==null||messages.length()>24000)return -1;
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
        busy=true;answer="";message="";final long id=++requestId;final String key=secret;
        new Thread(()->request(id,key,input),"m4self-cloud").start();return id;
    }
    private void request(long id,String key,JSONArray messages){
        String text="",error="";
        try{
            Reply status=call(API+"/account/key",key,null,12000,id);
            if(status.code==401||status.code==403){synchronized(this){if(id==requestId){secret="";vault.remove(SLOT);}}error="Войди в ИИ ещё раз.";}
            else if(status.code!=200)error="Не удалось проверить разрешение (HTTP "+status.code+"). Попробуй позже.";
            else if(!status.json.optBoolean("valid")||!(status.json.opt("pollenBudget") instanceof Number)||status.json.getDouble("pollenBudget")!=0.0){
                synchronized(this){if(id==requestId){secret="";vault.remove(SLOT);}}
                error="Войди снова с лимитом расходов 0.";
            }
            else{
                Reply balance=call(API+"/account/balance",key,null,12000,id);
                JSONObject account=balance.json.optJSONObject("accountBalance");
                if(balance.code!=200||account==null||!(account.opt("paid") instanceof Number)||account.getDouble("paid")!=0||!(account.opt("tier") instanceof Number)||account.getDouble("tier")<=0){
                    synchronized(this){if(id==requestId){busy=false;answer="";message="Бесплатный доступ недоступен. Оплата отключена.";}}return;
                }
                Reply catalog=call(API+"/v1/models?source=official&category=text&free=true&agent=false",key,null,15000,id);
                JSONArray models=catalog.json.optJSONArray("data");
                String model="";
                if(catalog.code==200&&models!=null){
                    for(int i=0;i<models.length();i++){JSONObject m=models.optJSONObject(i);if(m==null)continue;String candidate=m.optString("id");if(candidate.matches("[A-Za-z0-9._:/-]{1,160}")){if(model.isEmpty())model=candidate;if(candidate.toLowerCase(java.util.Locale.ROOT).contains("qwen")||candidate.toLowerCase(java.util.Locale.ROOT).contains("deepseek")){model=candidate;break;}}}
                }
                if(model.isEmpty())error="Бесплатная модель сейчас недоступна.";
                else{
                    Reply r=call(API+"/v1/chat/completions",key,new JSONObject().put("model",model).put("messages",messages).put("stream",false).put("max_tokens",900),60000,id);
                    if(r.code==401||r.code==403){synchronized(this){if(id==requestId){secret="";vault.remove(SLOT);}}error="Требуется повторный вход.";}
                    else if(r.code==429)error="Лимит ИИ. Попробуй позже.";
                    else if(r.code==402)error="Бесплатный доступ закончился. Оплата отключена.";
                    else if(r.code!=200)error="ИИ временно недоступен.";
                    else {text=r.json.getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content","").trim();if(text.isEmpty()||"null".equals(text))error="Попробуй ещё раз.";else if(text.length()>16000)text=text.substring(0,16000);}
                }
            }
        }catch(Exception ex){error="Не удалось связаться с ИИ. Проверь интернет.";}
        synchronized(this){if(id==requestId){busy=false;answer=text;message=error;}}
    }
    synchronized void cancel(){requestId++;authId++;authorizing=false;authMessage="";busy=false;answer="";message="";if(connection!=null){connection.disconnect();connection=null;}}
}
