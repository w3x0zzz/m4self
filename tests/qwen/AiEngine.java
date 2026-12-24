package app.m4self.planner;

import java.nio.charset.StandardCharsets;
public final class AiEngine {
    private static int partials=0;
    private static void nativeProgress(byte[] partial){if(partial.length>0)partials++;}
    private static native void nativeResetCancel();
    private static native void nativeCancel();
    private static native byte[] nativeGenerate(byte[] path, byte[] prompt);
    public static void main(String[] args) {
        System.load(args[0]);
        String prompt = "<|im_start|>system\nТы помощник. Ответь коротко на русском языке.<|im_end|>\n"+
                "<|im_start|>user\nВ тестовых данных есть 2 задачи. Сколько задач? /no_think<|im_end|>\n"+
                "<|im_start|>assistant\n<think>\n\n</think>\n\n";
        nativeResetCancel();
        String output = new String(nativeGenerate(args[1].getBytes(StandardCharsets.UTF_8),
                prompt.getBytes(StandardCharsets.UTF_8)),StandardCharsets.UTF_8);
        System.out.println("Qwen output: " + output);
        if(output.isBlank() || output.startsWith("Ошибка") || output.startsWith("Не удалось") || output.startsWith("Модель не сформировала"))
            throw new AssertionError("Native inference did not produce output");
        if(!(output.contains("2") || output.toLowerCase(java.util.Locale.ROOT).contains("две") || output.toLowerCase(java.util.Locale.ROOT).contains("двух")))
            System.err.println("MODEL QUALITY WARNING: incorrect synthetic count answer; use deterministic app calculations.");
        if(partials==0)throw new AssertionError("Native streaming did not emit output");
        if(args.length>2){
            try {
                String actual=java.nio.file.Files.readString(java.nio.file.Path.of(args[2]));
                nativeResetCancel();
                String dialog=new String(nativeGenerate(args[1].getBytes(StandardCharsets.UTF_8),actual.getBytes(StandardCharsets.UTF_8)),StandardCharsets.UTF_8);
                System.out.println("Application dialogue: "+dialog);
                if(dialog.strip().length()<35 || dialog.matches("(?is)^\\s*(Привет|Здравствуйте)[!,. ]*(\\d{4}-\\d{2}-\\d{2}[.! ]*)?$") || dialog.startsWith("Ошибка") || dialog.startsWith("Не удалось"))
                    throw new AssertionError("Application dialogue failed to give a substantive answer");
            }catch(java.io.IOException e){throw new RuntimeException(e);}
        }
        nativeCancel();
        String cancelled=new String(nativeGenerate(args[1].getBytes(StandardCharsets.UTF_8),prompt.getBytes(StandardCharsets.UTF_8)),StandardCharsets.UTF_8);
        if(!cancelled.equals("Остановлено."))throw new AssertionError("Native cancellation did not stop");
        System.out.println("Real Qwen JNI smoke and streaming/cancel: PASSED");
    }
}
