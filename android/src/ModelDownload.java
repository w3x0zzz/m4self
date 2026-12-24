package app.m4self.planner;

import java.io.IOException;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.util.Locale;

/** Only immutable/verified model files, never planner data, leave the WebView blocked. */
final class ModelDownload {
    static String url(boolean large){
        return large
            ?"https://huggingface.co/ggml-org/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf"
            :"https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/8e42d41f70cb6c571f58c3f31bd9287b372d97cc/Qwen3-0.6B-Q4_K_M.gguf";
    }
    static boolean permitted(URL u){
        String h=u.getHost().toLowerCase(Locale.ROOT);
        return "https".equals(u.getProtocol()) && u.getUserInfo()==null &&
            (u.getPort()==-1||u.getPort()==443) &&
            (h.equals("huggingface.co")||h.endsWith(".huggingface.co")||h.equals("hf.co")||h.endsWith(".hf.co"));
    }
    static HttpsURLConnection open(boolean large) throws IOException {
        URL next=new URL(url(large));
        for(int i=0;i<8;i++){
            if(!permitted(next))throw new IOException("Недоверенный адрес скачивания");
            HttpsURLConnection c=(HttpsURLConnection)next.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(20000);c.setReadTimeout(30000);
            c.setRequestMethod("GET");c.setRequestProperty("Accept-Encoding","identity");
            c.setRequestProperty("User-Agent","m4self-model-installer/1");
            int status;
            try{status=c.getResponseCode();}catch(IOException e){c.disconnect();throw e;}
            if(status>=300&&status<400){
                String location=c.getHeaderField("Location");c.disconnect();
                if(location==null)throw new IOException("Нет адреса перенаправления");
                next=new URL(next,location);continue;
            }
            if(status!=200){c.disconnect();throw new IOException("Сервер модели: HTTP "+status);}
            return c;
        }
        throw new IOException("Слишком много перенаправлений");
    }
}
