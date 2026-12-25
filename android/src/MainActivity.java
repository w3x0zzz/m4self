package app.m4self.planner;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import android.view.WindowManager;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "https://" + HOST + "/";
    private static final int PICK = 21, SAVE = 22, MODEL_PICK = 23, MIC_PERMISSION = 24;
    private static final Set<String> FILES = new HashSet<>(Arrays.asList(
        "index.html","styles.css","app.js","core.js","manifest.webmanifest","sw.js",
        "fonts/Manrope.ttf","icons/icon.svg","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"));
    private WebView web;
    private AiEngine ai;
    private LocalVault vault;
    private CloudEngine cloud;
    private VoiceInput voice;
    private ValueCallback<Uri[]> picker;
    private String pendingExport;
    private boolean saving;
    private volatile boolean ratesBusy;
    private volatile String ratesBody="", ratesError="";
    private long backgroundAt;
    private boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getUserInfo() == null &&
               (u.getPort() == -1 || u.getPort() == 443);
    }
    private WebResourceResponse error() {
        return new WebResourceResponse("text/plain","utf-8",404,"Not Found",
            java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse asset(Uri u) {
        if (!local(u)) return error();
        String path = u.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        String file = path.substring(1);
        if (!FILES.contains(file)) return error();
        String mime = file.endsWith(".js") ? "application/javascript" :
            file.endsWith(".css") ? "text/css" : file.endsWith(".html") ? "text/html" :
            file.endsWith(".ttf") ? "font/ttf" : file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".png") ? "image/png" :
            "application/manifest+json";
        try {
            InputStream in = getAssets().open(file);
            java.util.Map<String,String> headers = new java.util.HashMap<>();
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Cache-Control", "no-store");
            if (file.endsWith(".html")) headers.put("Content-Security-Policy",
                "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; manifest-src 'self'");
            return new WebResourceResponse(mime, (file.endsWith(".png")||file.endsWith(".ttf")) ? null : "utf-8", 200, "OK", headers, in);
        } catch (Exception e) { return error(); }
    }
    private void external(Uri uri) {
        if (!"https".equals(uri.getScheme()) && !"http".equals(uri.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
        catch (Exception e) { Toast.makeText(this,"Нет приложения для ссылки",Toast.LENGTH_SHORT).show(); }
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ai = new AiEngine(this);
        vault = new LocalVault(this);
        cloud = new CloudEngine(vault);
        voice = new VoiceInput(this);
        // Until the trusted local UI has loaded its privacy preference, hide window snapshots.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        WebView.setWebContentsDebuggingEnabled(false);
        getWindow().setStatusBarColor(Color.rgb(9,8,13));
        getWindow().setNavigationBarColor(Color.rgb(9,8,13));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(9,8,13));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(true);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return asset(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) return true;
                Uri u=r.getUrl();
                if (local(u)) {
                    String path=u.getPath();
                    return !(path==null || "/".equals(path) || "/index.html".equals(path));
                }
                if (r.hasGesture()) external(u);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsConfirm(WebView v,String url,String message,JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                    .setPositiveButton("Да",(d,w)->result.confirm())
                    .setNegativeButton("Отмена",(d,w)->result.cancel())
                    .setOnCancelListener(d->result.cancel()).show();
                return true;
            }
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(i,PICK); }
                catch(Exception e) { picker.onReceiveValue(null); picker=null; }
                return true;
            }
        });
        web.addJavascriptInterface(new NativeBridge(),"M4selfAndroid");
        setContentView(web);
        web.loadUrl(ROOT + "index.html");
    }
    private final class NativeBridge {
        @JavascriptInterface public String vaultRead(String slot) { return LocalVault.plannerSlot(slot)?vault.read(slot):"{\"ok\":false}"; }
        @JavascriptInterface public boolean vaultWrite(String slot,String value) { return LocalVault.plannerSlot(slot)&&vault.write(slot,value); }
        @JavascriptInterface public boolean vaultRemove(String slot) { return LocalVault.plannerSlot(slot)&&vault.remove(slot); }
        @JavascriptInterface public String voiceStatus() { return voice.status(); }
        @JavascriptInterface public void voiceStart() {
            runOnUiThread(() -> {
                if(!voice.available())return;
                if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED)voice.start();
                else {voice.message("Разреши микрофон для локального распознавания.");requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},MIC_PERMISSION);}
            });
        }
        @JavascriptInterface public void voiceCancel() {runOnUiThread(()->voice.cancel());}
        @JavascriptInterface public void privateScreen(boolean enabled) {
            runOnUiThread(() -> {
                if (enabled) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            });
        }

        @JavascriptInterface public void startRates() {
            synchronized (MainActivity.this) {
                if (ratesBusy) return;
                ratesBusy=true; ratesBody=""; ratesError="";
            }
            new Thread(() -> {
                java.net.HttpURLConnection c=null;
                try {
                    c=(java.net.HttpURLConnection)new java.net.URL("https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json").openConnection();
                    c.setInstanceFollowRedirects(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                    c.setRequestProperty("Accept","application/json");
                    if(c.getResponseCode()!=200) throw new java.io.IOException();
                    try(InputStream in=c.getInputStream(); java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()){
                        byte[] b=new byte[4096]; int n;
                        while((n=in.read(b))!=-1){if(out.size()+n>262144)throw new java.io.IOException();out.write(b,0,n);}
                        ratesBody=new String(out.toByteArray(),StandardCharsets.UTF_8);
                    }
                }catch(Exception e){ratesError="Не удалось обновить курсы НБУ";}
                finally{if(c!=null)c.disconnect();ratesBusy=false;}
            },"m4self-rates").start();
        }
        @JavascriptInterface public String ratesStatus() {
            try {return new org.json.JSONObject().put("busy",ratesBusy).put("body",ratesBody).put("error",ratesError).toString();}
            catch(Exception e){return "{}";}
        }
        @JavascriptInterface public String cloudStatus(){return cloud.state();}
        @JavascriptInterface public long cloudAsk(String messages){return cloud.ask(messages);}
        @JavascriptInterface public void cloudCancel(){cloud.cancel();}
        @JavascriptInterface public void cloudSettings(){
            runOnUiThread(() -> {
                android.widget.EditText field=new android.widget.EditText(MainActivity.this);
                field.setSingleLine(true);field.setHint("tf_sk_…");
                field.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
                field.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);
                final AlertDialog dialog=new AlertDialog.Builder(MainActivity.this)
                    .setTitle("Облачный ИИ")
                    .setMessage("TryFlama: бесплатный ключ с ai.tryflama.com/token. Вопросы отправляются в этот сервис. Не вводи банковские пароли, номера карт или личные записи. Разрешение родителя, если требуется.")
                    .setView(field)
                    .setNegativeButton("Отмена",null)
                    .setNeutralButton("Отключить",(d,w)->{if(!cloud.removeKey())Toast.makeText(MainActivity.this,"Не удалось удалить ключ",Toast.LENGTH_SHORT).show();})
                    .setPositiveButton("Подключить",null).create();
                dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                dialog.setOnShowListener(v->dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(x->{
                    if(cloud.setKey(field.getText().toString().trim())){field.setText("");dialog.dismiss();Toast.makeText(MainActivity.this,"Ключ сохранён",Toast.LENGTH_SHORT).show();}
                    else field.setError("Проверь ключ или хранилище");
                }));
                dialog.show();
            });
        }

        @JavascriptInterface public String aiStatus() { return ai.state(); }
        @JavascriptInterface public void aiDownload(String model) {
            if("small".equals(model)||"large".equals(model))ai.downloadModel("large".equals(model));
        }
        @JavascriptInterface public void aiImport() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(i,MODEL_PICK); }
                catch(Exception e) { Toast.makeText(MainActivity.this,"Не удалось открыть файлы",Toast.LENGTH_SHORT).show(); }
            });
        }
        @JavascriptInterface public long aiAsk(String prompt) { return ai.ask(prompt); }
        @JavascriptInterface public void aiStop() { ai.stop(); }
        @JavascriptInterface public void aiClear() { ai.clear(); }
        @JavascriptInterface public void aiRemove() { ai.remove(); }

        @JavascriptInterface public void updateWidget(String snapshot) {
            if (snapshot == null || snapshot.length() > 200000) return;
            runOnUiThread(() -> TodayWidget.saveSnapshot(MainActivity.this, snapshot));
        }

        @JavascriptInterface public void exportFile(String name,String mime,String contents) {
            if (name == null || contents == null || mime == null || contents.length()>16000000 ||
                !name.matches("[A-Za-z0-9._-]{1,120}") ||
                !(mime.startsWith("application/json") || mime.startsWith("text/plain") ||
                  mime.startsWith("text/calendar"))) return;
            runOnUiThread(()->{
                if(saving) return;
                pendingExport=contents; saving=true;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime.split(";")[0]); i.putExtra(Intent.EXTRA_TITLE,name);
                try { startActivityForResult(i,SAVE); }
                catch(Exception e){ saving=false;pendingExport=null; }
            });
        }
        @JavascriptInterface public void copyText(String contents) {
            if(contents==null || contents.length()>16000000) return;
            runOnUiThread(()->{
                ClipboardManager cm=(ClipboardManager)getSystemService(Context.CLIPBOARD_SERVICE);
                ClipData clip=ClipData.newPlainText("m4self",contents);
                if (android.os.Build.VERSION.SDK_INT >= 24) {
                    android.os.PersistableBundle flags=new android.os.PersistableBundle();
                    flags.putBoolean("android.content.extra.IS_SENSITIVE",true);
                    clip.getDescription().setExtras(flags);
                }
                cm.setPrimaryClip(clip);
                Toast.makeText(MainActivity.this,"Отчёт скопирован",Toast.LENGTH_SHORT).show();
            });
        }
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data) {
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==MODEL_PICK){
            if(resultCode==RESULT_OK && data!=null && data.getData()!=null)ai.importFile(data.getData());
        } else if(requestCode==PICK && picker!=null){
            Uri uri=resultCode==RESULT_OK && data!=null ? data.getData() : null;
            picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;
        } else if(requestCode==SAVE) {
            String content=pendingExport;pendingExport=null;saving=false;
            if(resultCode==RESULT_OK && data!=null && data.getData()!=null && content!=null) {
                try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"w")){
                    if(out==null) throw new Exception("No file");
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                    Toast.makeText(this,"Файл сохранён",Toast.LENGTH_SHORT).show();
                }catch(Exception e){Toast.makeText(this,"Не удалось сохранить файл",Toast.LENGTH_LONG).show();}
            }
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==MIC_PERMISSION){
            if(results.length>0&&results[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)voice.start();
            else voice.message("Микрофон не разрешён. Можно ввести текст вручную.");
        }
    }
    @Override protected void onStop(){if(voice!=null)voice.cancel();super.onStop();}
    @Override protected void onDestroy(){if(cloud!=null)cloud.cancel();if(voice!=null)voice.cancel();super.onDestroy();}
    @Override protected void onPause() {
        backgroundAt=android.os.SystemClock.elapsedRealtime();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (web!=null && backgroundAt>0 && android.os.SystemClock.elapsedRealtime()-backgroundAt>=60000L)
            web.evaluateJavascript("window.m4selfAutoLock && window.m4selfAutoLock()", null);
        backgroundAt=0;
    }
    @Override public void onBackPressed(){
        if(web!=null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
