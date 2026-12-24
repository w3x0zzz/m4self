package app.m4self.planner;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import org.json.JSONObject;
import java.util.ArrayList;

/** Explicit on-device speech recognition only. No audio persistence or remote fallback. */
final class VoiceInput {
    private final Context context;
    private final boolean available;
    private SpeechRecognizer recognizer;
    private volatile long id;
    private volatile boolean busy;
    private volatile String text="",message="";
    VoiceInput(Context context) {
        this.context=context;
        boolean supported=false;
        if(Build.VERSION.SDK_INT>=31) {
            try { supported=SpeechRecognizer.isOnDeviceRecognitionAvailable(context); }
            catch(Exception ignored) {}
        }
        available=supported;
        if(!available) message="Локальное распознавание речи недоступно на устройстве.";
    }
    boolean available(){return available;}
    void message(String value){message=value;}
    String status(){
        try{return new JSONObject().put("available",available).put("id",id).put("busy",busy).put("text",text).put("message",message).toString();}
        catch(Exception ex){return "{}";}
    }
    void start(){
        if(!available||Build.VERSION.SDK_INT<31||busy)return;
        dispose();
        final long request=++id;
        text="";busy=true;message="Слушаю…";
        try{
            recognizer=SpeechRecognizer.createOnDeviceSpeechRecognizer(context);
            recognizer.setRecognitionListener(new RecognitionListener(){
                public void onReadyForSpeech(Bundle p){if(request==id)message="Говори…";}
                public void onBeginningOfSpeech(){}
                public void onRmsChanged(float rms){}
                public void onBufferReceived(byte[] bytes){}
                public void onEndOfSpeech(){if(request==id)message="Распознаю речь на устройстве…";}
                public void onError(int error){
                    if(request!=id)return;
                    String msg;
                    if(error==SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED||error==SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE)
                        msg="Русская офлайн-модель речи недоступна. Установи языковой пакет в настройках Android или введи текст.";
                    else if(error==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS)msg="Нет разрешения на микрофон.";
                    else if(error==SpeechRecognizer.ERROR_NO_MATCH||error==SpeechRecognizer.ERROR_SPEECH_TIMEOUT)msg="Не удалось разобрать речь. Попробуй ещё раз.";
                    else msg="Локальное распознавание не удалось. Введи сообщение вручную.";
                    finish(request,"",msg);
                }
                public void onResults(Bundle result){
                    if(request!=id)return;
                    ArrayList<String> values=result.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String value=values==null||values.isEmpty()?"":values.get(0);
                    if(value.length()>600)value=value.substring(0,600);
                    finish(request,value,value.isEmpty()?"Не удалось разобрать речь.":"Проверь распознанный текст перед отправкой.");
                }
                public void onPartialResults(Bundle partial){}
                public void onEvent(int type,Bundle params){}
            });
            Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"ru-RU");
            intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
            recognizer.startListening(intent);
        }catch(Exception ex){finish(request,"","Не удалось запустить локальное распознавание.");}
    }
    private void finish(long request,String result,String msg){
        if(request!=id||!busy)return;
        text=result;message=msg;busy=false;
        // Release the microphone and recognizer after the result callback.
        dispose();
    }
    void cancel(){
        ++id;busy=false;text="";
        message=available?"Запись остановлена.":"Локальное распознавание недоступно.";
        if(recognizer!=null){try{recognizer.cancel();}catch(Exception ignored){}}
        dispose();
    }
    private void dispose(){if(recognizer!=null){SpeechRecognizer old=recognizer;recognizer=null;try{old.destroy();}catch(Exception ignored){}}}
}
