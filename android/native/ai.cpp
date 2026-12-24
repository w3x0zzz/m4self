#include <jni.h>
#include "llama.h"
#include <atomic>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <vector>
#include <algorithm>

static std::atomic<bool> cancelled{false};
static std::once_flag backend_once;
static std::string utf8(JNIEnv *env, jbyteArray arr) {
    if (!arr) return {};
    std::string out(env->GetArrayLength(arr), '\0');
    if (!out.empty()) env->GetByteArrayRegion(arr,0,out.size(),reinterpret_cast<jbyte*>(out.data()));
    return out;
}
static jbyteArray result(JNIEnv *env, const std::string &text) {
    jbyteArray out=env->NewByteArray(text.size());
    if(out && !text.empty())env->SetByteArrayRegion(out,0,text.size(),reinterpret_cast<const jbyte*>(text.data()));
    return out;
}
extern "C" JNIEXPORT void JNICALL
Java_app_m4self_planner_AiEngine_nativeCancel(JNIEnv*,jclass) {cancelled.store(true);}
extern "C" JNIEXPORT void JNICALL
Java_app_m4self_planner_AiEngine_nativeResetCancel(JNIEnv*,jclass) {cancelled.store(false);}
extern "C" JNIEXPORT jbyteArray JNICALL
Java_app_m4self_planner_AiEngine_nativeGenerate(JNIEnv *env,jclass owner,jbyteArray path,jbyteArray input) {
    try {
        if(cancelled.load())return result(env,"Остановлено.");
        auto progress=env->GetStaticMethodID(owner,"nativeProgress","([B)V");
        if(env->ExceptionCheck()){env->ExceptionClear();progress=nullptr;}
        std::call_once(backend_once,[]{llama_backend_init();});
        auto modelParams=llama_model_default_params();
        modelParams.n_gpu_layers=0;modelParams.use_mmap=true;
        using M=std::unique_ptr<llama_model,decltype(&llama_model_free)>;
        M model(llama_model_load_from_file(utf8(env,path).c_str(),modelParams),llama_model_free);
        if(!model)throw std::runtime_error("Не удалось загрузить модель. Проверьте свободную память.");
        if(cancelled.load()) return result(env,"Остановлено.");
        const llama_vocab *vocab=llama_model_get_vocab(model.get());
        auto p=utf8(env,input);
        const int n=-llama_tokenize(vocab,p.c_str(),p.size(),nullptr,0,true,true);
        if(n<=0 || n>1600) throw std::runtime_error("Запрос слишком длинный. Сократи вопрос или сводку.");
        std::vector<llama_token> ids(n);
        if(llama_tokenize(vocab,p.c_str(),p.size(),ids.data(),ids.size(),true,true)<0)
            throw std::runtime_error("Не удалось обработать запрос.");
        auto cp=llama_context_default_params();
        cp.n_ctx=2048;cp.n_batch=1600;cp.n_ubatch=256;cp.n_threads=4;cp.n_threads_batch=4;
        using C=std::unique_ptr<llama_context,decltype(&llama_free)>;
        C ctx(llama_init_from_model(model.get(),cp),llama_free);
        if(!ctx)throw std::runtime_error("Не хватает памяти для запуска Qwen.");
        using S=std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)>;
        S sampler(llama_sampler_chain_init(llama_sampler_chain_default_params()),llama_sampler_free);
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_top_k(20));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_top_p(0.9f,1));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_temp(0.65f));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
        if(cancelled.load())return result(env,"Остановлено.");
        if(llama_decode(ctx.get(),llama_batch_get_one(ids.data(),ids.size())) != 0)
            throw std::runtime_error("Не удалось обработать контекст.");
        std::string answer;
        for(int i=0;i<320 && !cancelled.load();i++){
            auto token=llama_sampler_sample(sampler.get(),ctx.get(),-1);
            if(llama_vocab_is_eog(vocab,token))break;
            char piece[256];int count=llama_token_to_piece(vocab,token,piece,sizeof(piece),0,false);
            if(count>0)answer.append(piece,count);
            else if(count<0){std::vector<char> big(-count);int c=llama_token_to_piece(vocab,token,big.data(),big.size(),0,false);if(c>0)answer.append(big.data(),c);}
            if(progress && i%10==0 && !answer.empty()){
                auto partial=result(env,answer);
                if(partial){env->CallStaticVoidMethod(owner,progress,partial);env->DeleteLocalRef(partial);}
                if(env->ExceptionCheck())env->ExceptionClear();
            }
            if(llama_decode(ctx.get(),llama_batch_get_one(&token,1))!=0)break;
        }
        if(answer.empty())answer=cancelled.load()?"Остановлено.":"Модель не сформировала ответ. Попробуй короткий вопрос.";
        return result(env,answer);
    } catch(const std::exception &e) {
        // Java strings from UTF-8 bytes avoid JNI modified-UTF-8 conversion of generated text.
        return result(env,std::string("Ошибка Qwen: ")+e.what());
    } catch(...) {return result(env,"Ошибка запуска Qwen.");}
}
