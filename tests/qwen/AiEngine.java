package app.m4self.planner;

import java.nio.charset.StandardCharsets;
public final class AiEngine {
    private static native byte[] nativeGenerate(byte[] path, byte[] prompt);
    public static void main(String[] args) {
        System.load(args[0]);
        String prompt = "<|im_start|>system\nТы помощник. Ответь коротко на русском языке.<|im_end|>\n"+
                "<|im_start|>user\nВ тестовых данных есть 2 задачи. Сколько задач? /no_think<|im_end|>\n"+
                "<|im_start|>assistant\n<think>\n\n</think>\n\n";
        String output = new String(nativeGenerate(args[1].getBytes(StandardCharsets.UTF_8),
                prompt.getBytes(StandardCharsets.UTF_8)),StandardCharsets.UTF_8);
        System.out.println("Qwen output: " + output);
        if(output.isBlank() || output.startsWith("Ошибка") || output.startsWith("Не удалось") || output.startsWith("Модель не сформировала"))
            throw new AssertionError("Native inference did not produce output");
        if(!(output.contains("2") || output.toLowerCase(java.util.Locale.ROOT).contains("две") || output.toLowerCase(java.util.Locale.ROOT).contains("двух")))
            throw new AssertionError("Qwen did not answer the synthetic count question");
        System.out.println("Real Qwen JNI smoke: PASSED");
    }
}
