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
    private static final int PICK = 21, SAVE = 22, MODEL_PICK = 23;
    private static final Set<String> FILES = new HashSet<>(Arrays.asList(
        "index.html","styles.css","app.js","core.js","manifest.webmanifest","sw.js",
        "icons/icon.svg","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"));
    private WebView web;
    private AiEngine ai;
    private ValueCallback<Uri[]> picker;
    private String pendingExport;
    private boolean saving;
    private boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) &&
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
            file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".png") ? "image/png" :
            "application/manifest+json";
        try {
            InputStream in = getAssets().open(file);
            return new WebResourceResponse(mime, file.endsWith(".png") ? null : "utf-8", in);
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
        getWindow().setStatusBarColor(Color.rgb(9,8,13));
        getWindow().setNavigationBarColor(Color.rgb(9,8,13));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(9,8,13));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return asset(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (local(r.getUrl())) return false;
                if (r.isForMainFrame() && r.hasGesture()) external(r.getUrl());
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
                i.setType("application/json");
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
        @JavascriptInterface public String aiStatus() { return ai.state(); }
        @JavascriptInterface public void aiDownload(String model) {
            String url = "large".equals(model)
                ? "https://huggingface.co/ggml-org/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf"
                : "https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/8e42d41f70cb6c571f58c3f31bd9287b372d97cc/Qwen3-0.6B-Q4_K_M.gguf";
            runOnUiThread(() -> external(Uri.parse(url)));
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
        @JavascriptInterface public void aiAsk(String prompt) { ai.ask(prompt); }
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
                cm.setPrimaryClip(ClipData.newPlainText("m4self",contents));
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
    @Override public void onBackPressed(){
        if(web!=null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
